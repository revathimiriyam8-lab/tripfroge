/** Local IndexedDB media storage adapter for TripForge. */
const DB_NAME = 'TripForgeLocalMediaDB';
const DB_VERSION = 1;
const STORE_NAME = 'files';

export interface StoredFileRecord {
  id: string;
  name: string;
  type: string;
  size: number;
  dataUrl: string;
  createdAt: string;
}

function openMediaDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !('indexedDB' in window)) {
      reject(new Error('IndexedDB is unavailable in this browser.'));
      return;
    }
    const request = window.indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Failed to open IndexedDB.'));
  });
}

export function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Unable to read local file.'));
      }
    };
    reader.onerror = () => reject(reader.error ?? new Error('Failed reading file.'));
    reader.readAsDataURL(file);
  });
}

/** Persists a local File object into IndexedDB and returns its storage key. */
export async function saveLocalFile(file: File): Promise<StoredFileRecord> {
  const id = `file_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const dataUrl = await fileToDataUrl(file);
  const record: StoredFileRecord = {
    id,
    name: file.name,
    type: file.type || 'application/octet-stream',
    size: file.size,
    dataUrl,
    createdAt: new Date().toISOString(),
  };

  try {
    const db = await openMediaDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(record);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('IndexedDB write failed.'));
    });
    db.close();
  } catch {
    // Graceful fallback to memory cache if IndexedDB is restricted in private mode
    memoryFallback.set(id, record);
  }
  return record;
}

const memoryFallback = new Map<string, StoredFileRecord>();

export async function getLocalFile(id: string): Promise<StoredFileRecord | null> {
  if (memoryFallback.has(id)) {
    return memoryFallback.get(id) ?? null;
  }
  try {
    const db = await openMediaDb();
    const record = await new Promise<StoredFileRecord | null>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(id);
      req.onsuccess = () => resolve((req.result as StoredFileRecord | undefined) ?? null);
      req.onerror = () => reject(req.error ?? new Error('IndexedDB read failed.'));
    });
    db.close();
    return record;
  } catch {
    return null;
  }
}

export async function deleteLocalFile(id: string): Promise<void> {
  memoryFallback.delete(id);
  try {
    const db = await openMediaDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('IndexedDB delete failed.'));
    });
    db.close();
  } catch {
    // Ignore cleanup errors
  }
}

/** Lists all locally stored media records from IndexedDB. */
export async function listAllLocalFiles(): Promise<StoredFileRecord[]> {
  try {
    const db = await openMediaDb();
    const records = await new Promise<StoredFileRecord[]>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).getAll();
      req.onsuccess = () => resolve((req.result as StoredFileRecord[]) ?? []);
      req.onerror = () => reject(req.error ?? new Error('IndexedDB list failed.'));
    });
    db.close();
    return records;
  } catch {
    return Array.from(memoryFallback.values());
  }
}

export async function clearAllLocalFiles(): Promise<void> {
  memoryFallback.clear();
  try {
    const db = await openMediaDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('IndexedDB clear failed.'));
    });
    db.close();
  } catch {
    // Ignore
  }
}

export function formatFileSize(bytes?: number): string {
  if (!bytes || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
