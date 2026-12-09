/** Image component supporting bundled assets and IndexedDB media URIs. */
import { useEffect, useState } from 'react';
import { Compass } from 'lucide-react';
import { getLocalFile } from '../storage/indexedDb';

interface LocalMediaImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}

export function LocalMediaImage({
  src,
  alt,
  className = 'w-full h-full object-cover',
  fallbackLabel,
}: LocalMediaImageProps) {
  const [resolvedSrc, setResolvedSrc] = useState<string>(
    src && !src.startsWith('idb://') ? src : ''
  );
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    setFailed(false);

    if (!src) {
      setResolvedSrc('');
      return;
    }

    if (src.startsWith('idb://')) {
      const id = src.replace('idb://', '');
      getLocalFile(id)
        .then((record) => {
          if (!active) return;
          if (record?.dataUrl) {
            setResolvedSrc(record.dataUrl);
          } else {
            setFailed(true);
          }
        })
        .catch(() => {
          if (active) setFailed(true);
        });
    } else {
      setResolvedSrc(src);
    }

    return () => {
      active = false;
    };
  }, [src]);

  if (!resolvedSrc || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#EAE2D6] via-[#F2EBE0] to-[#E6E0EC] text-[#4D5953] p-4 ${className}`}
        role="img"
        aria-label={alt}
      >
        <Compass className="w-6 h-6 text-[#1F4E3D]/70 mb-2" strokeWidth={1.5} />
        <span className="text-xs font-medium text-center text-[#4D5953] max-w-[180px] truncate">
          {fallbackLabel || alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={resolvedSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
