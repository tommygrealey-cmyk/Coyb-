import React, { useState } from 'react';
import { Film, Tv } from 'lucide-react';

interface MediaArtworkProps {
  src?: string;
  alt: string;
  variant: 'logo' | 'poster';
  className?: string;
}

export const MediaArtwork: React.FC<MediaArtworkProps> = ({
  src,
  alt,
  variant,
  className = '',
}) => {
  const [failed, setFailed] = useState(false);

  const initials = alt
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || '')
    .join('');

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#162036] to-[#0E1424] text-slate-300 select-none ${className}`}
        aria-label={alt}
      >
        {variant === 'logo' ? (
          initials ? (
            <span className="font-display text-xs font-semibold tracking-wider text-blue-300">
              {initials}
            </span>
          ) : (
            <Tv className="h-4 w-4 text-slate-500" />
          )
        ) : (
          <div className="flex flex-col items-center gap-2 px-3 text-center">
            <Film className="h-7 w-7 text-slate-500" />
            <span className="line-clamp-2 text-xs font-medium text-slate-400">
              {alt}
            </span>
          </div>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      loading="lazy"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};
