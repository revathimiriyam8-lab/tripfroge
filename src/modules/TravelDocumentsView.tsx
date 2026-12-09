/** Travel documents vault with local IndexedDB file attachments. */
import React, { useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Eye,
  FileText,
  Paperclip,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  deleteLocalFile,
  formatFileSize,
  getLocalFile,
  saveLocalFile,
  StoredFileRecord,
} from '../storage/indexedDb';
import { createId } from '../storage/workspaceStorage';
import {
  DOCUMENT_TYPES,
  DocumentType,
  TravelDocument,
  Trip,
} from '../types/travel';

interface TravelDocumentsViewProps {
  trip: Trip | null;
  documents: TravelDocument[];
  onAddDocument: (doc: TravelDocument) => void;
  onDeleteDocument: (docId: string) => void;
}

export function TravelDocumentsView({
  trip,
  documents,
  onAddDocument,
  onDeleteDocument,
}: TravelDocumentsViewProps) {
  const [typeFilter, setTypeFilter] = useState<string>('All');
  const [showForm, setShowForm] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [previewFile, setPreviewFile] = useState<StoredFileRecord | null>(null);

  const [title, setTitle] = useState('');
  const [docType, setDocType] = useState<DocumentType>('Boarding Pass');
  const [bookingReference, setBookingReference] = useState('');
  const [provider, setProvider] = useState('');
  const [travelDate, setTravelDate] = useState(trip?.startDate || '');
  const [description, setDescription] = useState('');
  const [pendingAttachment, setPendingAttachment] = useState<StoredFileRecord | null>(null);
  const [uploading, setUploading] = useState(false);

  if (!trip) {
    return (
      <div className="bg-white border border-[#E3DACB] rounded-xl p-10 text-center text-sm text-[#4D5953]">
        Select or create a trip to organize confirmations, tickets, and local file attachments.
      </div>
    );
  }

  const filtered =
    typeFilter === 'All' ? documents : documents.filter((d) => d.docType === typeFilter);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const saved = await saveLocalFile(file);
      setPendingAttachment(saved);
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onAddDocument({
      id: createId('doc'),
      tripId: trip.id,
      title: title.trim(),
      docType,
      bookingReference: bookingReference.trim(),
      provider: provider.trim(),
      travelDate,
      description: description.trim(),
      attachmentId: pendingAttachment?.id,
      attachmentName: pendingAttachment?.name,
      attachmentType: pendingAttachment?.type,
      attachmentSize: pendingAttachment?.size,
    });
    setTitle('');
    setBookingReference('');
    setProvider('');
    setDescription('');
    setPendingAttachment(null);
    setShowForm(false);
  };

  const handleDownloadAttachment = async (doc: TravelDocument) => {
    if (!doc.attachmentId) return;
    const record = await getLocalFile(doc.attachmentId);
    if (!record) return;
    const a = document.createElement('a');
    a.href = record.dataUrl;
    a.download = record.name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handlePreviewAttachment = async (doc: TravelDocument) => {
    if (!doc.attachmentId) return;
    const record = await getLocalFile(doc.attachmentId);
    if (record) setPreviewFile(record);
  };

  const handleDelete = async (doc: TravelDocument) => {
    if (doc.attachmentId) {
      await deleteLocalFile(doc.attachmentId);
    }
    onDeleteDocument(doc.id);
  };

  const handleCopyRef = (id: string, ref: string) => {
    navigator.clipboard?.writeText(ref).catch(() => {});
    setCopiedId(id);
    setTimeout(() => setCopiedId((c) => (c === id ? null : c)), 1800);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs text-[#74807A]">{trip.title}</p>
          <h1 className="text-2xl font-semibold text-[#1C2420] mt-0.5">Travel Documents</h1>
          <p className="text-xs text-[#74807A] mt-1">
            Store booking references, tickets, confirmations, and local file attachments saved in
            IndexedDB.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#1F4E3D] hover:bg-[#15382B] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          Add Document
        </button>
      </div>

      {/* Category Tabs */}
      <div className="bg-white border border-[#E3DACB] rounded-xl p-2 flex items-center gap-1 overflow-x-auto">
        <button
          type="button"
          onClick={() => setTypeFilter('All')}
          className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap cursor-pointer ${
            typeFilter === 'All'
              ? 'bg-[#1F4E3D] text-white'
              : 'text-[#4D5953] hover:bg-[#FAF6F0]'
          }`}
        >
          All ({documents.length})
        </button>
        {DOCUMENT_TYPES.map((type) => {
          const count = documents.filter((d) => d.docType === type).length;
          return (
            <button
              key={type}
              type="button"
              onClick={() => setTypeFilter(type)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap cursor-pointer ${
                typeFilter === type
                  ? 'bg-[#1F4E3D] text-white'
                  : 'text-[#4D5953] hover:bg-[#FAF6F0]'
              }`}
            >
              {type} ({count})
            </button>
          );
        })}
      </div>

      {/* Add Document Form */}
      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-white border border-[#1F4E3D]/40 rounded-xl p-6 space-y-4"
        >
          <div className="flex items-center justify-between pb-3 border-b border-[#EFE8DC]">
            <h2 className="text-lg font-semibold text-[#1C2420]">Store Travel Document</h2>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="p-1 text-[#74807A] hover:text-[#1C2420] cursor-pointer"
              aria-label="Close form"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-[#4D5953] mb-1">
                Document Title *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Shinkansen Reserved Seat Confirmation"
                className="w-full px-3 py-2 text-sm border border-[#DFD5C5] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4D5953] mb-1">Document Type</label>
              <select
                value={docType}
                onChange={(e) => setDocType(e.target.value as DocumentType)}
                className="w-full px-3 py-2 text-sm border border-[#DFD5C5] rounded-lg"
              >
                {DOCUMENT_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4D5953] mb-1">
                Booking Reference / Code
              </label>
              <input
                type="text"
                value={bookingReference}
                onChange={(e) => setBookingReference(e.target.value)}
                placeholder="e.g., PNR-8K4M2P"
                className="w-full px-3 py-2 text-sm font-mono border border-[#DFD5C5] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4D5953] mb-1">
                Carrier / Issuer
              </label>
              <input
                type="text"
                value={provider}
                onChange={(e) => setProvider(e.target.value)}
                placeholder="e.g., JR West / Trenitalia"
                className="w-full px-3 py-2 text-sm border border-[#DFD5C5] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4D5953] mb-1">
                Travel / Valid Date
              </label>
              <input
                type="date"
                value={travelDate}
                onChange={(e) => setTravelDate(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-[#DFD5C5] rounded-lg"
              />
            </div>
            <div className="md:col-span-3">
              <label className="block text-xs font-medium text-[#4D5953] mb-1">
                Details & Instructions
              </label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Seat numbers, baggage allowance, pickup desk, or entry conditions..."
                className="w-full px-3 py-2 text-sm border border-[#DFD5C5] rounded-lg"
              />
            </div>
          </div>

          {/* Local File Attachment via IndexedDB */}
          <div className="pt-2 border-t border-[#EFE8DC] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <label className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#1F4E3D] bg-[#E9F1ED] hover:bg-[#DCE9E3] rounded-lg cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                {uploading ? 'Saving locally...' : 'Attach Local File (PDF / Image / Text)'}
                <input
                  type="file"
                  accept=".pdf,image/*,.txt,.json"
                  onChange={handleFileChange}
                  className="sr-only"
                />
              </label>
              {pendingAttachment && (
                <span className="text-xs text-[#4D5953] inline-flex items-center gap-1.5">
                  <Paperclip className="w-3.5 h-3.5 text-[#1F4E3D]" />
                  {pendingAttachment.name} ({formatFileSize(pendingAttachment.size)})
                </span>
              )}
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="px-4 py-2 text-xs font-medium text-[#4D5953] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 text-xs font-medium text-white bg-[#1F4E3D] hover:bg-[#15382B] rounded-lg cursor-pointer"
              >
                Save Document
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Documents List */}
      {filtered.length === 0 ? (
        <div className="bg-white border border-[#E3DACB] rounded-xl p-10 text-center space-y-2">
          <FileText className="w-7 h-7 text-[#74807A] mx-auto" strokeWidth={1.5} />
          <p className="text-sm text-[#4D5953]">No documents recorded in this category yet.</p>
        </div>
      ) : (
        <div className="bg-white border border-[#E3DACB] rounded-xl divide-y divide-[#EFE8DC]">
          {filtered.map((doc) => (
            <article
              key={doc.id}
              className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-[#FAF6F0]/50 transition-colors"
            >
              <div className="space-y-1.5 min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#74807A]">
                  <span className="font-medium text-[#1F4E3D]">{doc.docType}</span>
                  {doc.provider && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>{doc.provider}</span>
                    </>
                  )}
                  {doc.travelDate && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{doc.travelDate}</span>
                    </>
                  )}
                </div>

                <h2 className="text-base font-semibold text-[#1C2420]">{doc.title}</h2>
                {doc.description && (
                  <p className="text-xs text-[#4D5953] leading-relaxed max-w-3xl">
                    {doc.description}
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1 text-xs">
                  {doc.bookingReference && (
                    <span className="inline-flex items-center gap-1.5 text-[#1C2420]">
                      <span className="text-[#74807A]">Ref:</span>
                      <strong className="font-mono">{doc.bookingReference}</strong>
                      <button
                        type="button"
                        onClick={() => handleCopyRef(doc.id, doc.bookingReference)}
                        className="text-[#1F4E3D] hover:underline inline-flex items-center gap-0.5 cursor-pointer"
                      >
                        {copiedId === doc.id ? (
                          <Check className="w-3 h-3" />
                        ) : (
                          <Copy className="w-3 h-3" />
                        )}
                      </button>
                    </span>
                  )}

                  {doc.attachmentId && doc.attachmentName && (
                    <span className="inline-flex items-center gap-1.5 text-[#7D6D8F]">
                      <Paperclip className="w-3 h-3" />
                      <span>
                        {doc.attachmentName} ({formatFileSize(doc.attachmentSize)})
                      </span>
                    </span>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {doc.attachmentId && (
                  <>
                    <button
                      type="button"
                      onClick={() => handlePreviewAttachment(doc)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium bg-[#F2EBE0] hover:bg-[#E7DEC9] text-[#1C2420] rounded-lg cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      View
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDownloadAttachment(doc)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium bg-[#E9F1ED] hover:bg-[#DCE9E3] text-[#1F4E3D] rounded-lg cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Download
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => handleDelete(doc)}
                  className="p-2 text-[#74807A] hover:text-[#A24A2E] cursor-pointer"
                  aria-label={`Delete ${doc.title}`}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Local Attachment Preview Drawer/Modal */}
      {previewFile && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white border border-[#E3DACB] rounded-xl max-w-3xl w-full max-h-[85vh] flex flex-col overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#EFE8DC] flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-[#1C2420]">{previewFile.name}</h3>
                <p className="text-xs text-[#74807A]">
                  Local IndexedDB Attachment · {formatFileSize(previewFile.size)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewFile(null)}
                className="p-1.5 text-[#74807A] hover:text-[#1C2420] cursor-pointer"
                aria-label="Close preview"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 overflow-auto flex-1 bg-[#FAF6F0] flex items-center justify-center">
              {previewFile.type.startsWith('image/') ? (
                <img
                  src={previewFile.dataUrl}
                  alt={previewFile.name}
                  className="max-w-full max-h-[65vh] rounded-lg border border-[#E3DACB]"
                />
              ) : previewFile.type === 'application/pdf' ? (
                <iframe
                  src={previewFile.dataUrl}
                  title={previewFile.name}
                  className="w-full h-[65vh] rounded-lg border border-[#E3DACB] bg-white"
                />
              ) : (
                <div className="text-center space-y-3 py-8">
                  <FileText className="w-10 h-10 text-[#1F4E3D] mx-auto" />
                  <p className="text-sm text-[#4D5953]">
                    Inline preview is not supported for this file format ({previewFile.type}).
                  </p>
                  <a
                    href={previewFile.dataUrl}
                    download={previewFile.name}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#1F4E3D] rounded-lg"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Download File
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
// TravelDocumentsView: primary logic & state handlers [part 2/4]
// TravelDocumentsView: edge cases, helpers & integration [part 3/4]
// TravelDocumentsView: UI bindings & interactions [part 4/4]
