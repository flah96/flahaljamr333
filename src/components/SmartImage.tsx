import { useEffect, useState } from 'react';
import { FALLBACK_PHONE_IMAGE } from '../lib/constants';

interface SmartImageProps {
  src?: string;
  alt: string;
  fallbackSrc?: string;
  className?: string;
  loading?: 'lazy' | 'eager';
  objectFit?: 'cover' | 'contain';
}

export function SmartImage({
  src,
  alt,
  fallbackSrc = FALLBACK_PHONE_IMAGE,
  className = '',
  loading = 'lazy',
  objectFit = 'cover',
}: SmartImageProps) {
  const safeInitial = src && src.trim().startsWith('https://') ? src.trim() : fallbackSrc;
  const [currentSrc, setCurrentSrc] = useState(safeInitial);
  const [failedFallback, setFailedFallback] = useState(false);

  useEffect(() => {
    const next = src && src.trim().startsWith('https://') ? src.trim() : fallbackSrc;
    setCurrentSrc(next);
    setFailedFallback(false);
  }, [src, fallbackSrc]);

  if (failedFallback) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex items-center justify-center bg-[#F4F6F9] text-[#5B6B7F] text-xs p-3 text-center ${className}`}
      >
        <span>{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={currentSrc}
      alt={alt}
      loading={loading}
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => {
        if (currentSrc !== fallbackSrc) {
          setCurrentSrc(fallbackSrc);
        } else {
          setFailedFallback(true);
        }
      }}
      className={`${objectFit === 'contain' ? 'object-contain' : 'object-cover'} ${className}`}
    />
  );
}
