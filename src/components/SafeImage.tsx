import { useEffect, useState } from 'react';
import { isSafeImageSrc } from '../utils/security';

interface SafeImageProps {
  src?: string | null;
  alt: string;
  className?: string;
  fallbackLabel?: string;
  hideFallbackText?: boolean;
  eager?: boolean;
  width?: number;
  height?: number;
  fetchPriority?: 'high' | 'low' | 'auto';
  decoding?: 'async' | 'sync' | 'auto';
}

const LOCAL_WEBP_CANDIDATE_RE =
  /^(\/src\/assets\/images\/|\/assets\/aistudio\/lamsat_oumi_logo_)[^?]+\.jpg$/i;

export function SafeImage({
  src,
  alt,
  className = '',
  fallbackLabel,
  hideFallbackText = false,
  eager = false,
  width,
  height,
  fetchPriority,
  decoding = 'async',
}: SafeImageProps) {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [src]);

  const safeSrc = isSafeImageSrc(src) ? src!.trim() : null;

  if (!safeSrc || hasError) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#F3E9D8] via-[#E9D9BF] to-[#DFCAA8] text-[#70452F] p-4 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <svg
          className={`${hideFallbackText ? 'w-12 h-12 opacity-55' : 'w-8 h-8 mb-2 opacity-65'} text-[#B88A3D]`}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          aria-hidden="true"
        >
          <path d="M12 3L14.5 8.5L20 11L14.5 13.5L12 19L9.5 13.5L4 11L9.5 8.5L12 3Z" />
        </svg>
        {!hideFallbackText && (
          <span className="font-display text-sm font-semibold tracking-wide text-[#70452F] line-clamp-2">
            {fallbackLabel || alt}
          </span>
        )}
      </div>
    );
  }

  const webpSrc = LOCAL_WEBP_CANDIDATE_RE.test(safeSrc)
    ? safeSrc.replace(/\.jpg$/i, '.webp')
    : null;

  const imgElement = (
    <img
      src={safeSrc}
      alt={alt}
      width={width}
      height={height}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={className}
      loading={eager ? 'eager' : 'lazy'}
      decoding={decoding}
      fetchPriority={fetchPriority}
    />
  );

  if (webpSrc) {
    return (
      <picture className="contents">
        <source srcSet={webpSrc} type="image/webp" />
        {imgElement}
      </picture>
    );
  }

  return imgElement;
}
