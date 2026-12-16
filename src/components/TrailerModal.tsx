import React, { useEffect, useState } from 'react';
import { ExternalLink, Film, RefreshCw, X } from 'lucide-react';

interface TrailerModalProps {
  title: string;
  mediaType: 'movie' | 'series';
  youtubeTrailer?: string;
  onClose: () => void;
}

function extractYouTubeId(raw?: string): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
  try {
    const u = new URL(trimmed);
    if (u.hostname.includes('youtu.be')) {
      const id = u.pathname.replace(/^\//, '').slice(0, 11);
      return /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
    }
    const v = u.searchParams.get('v');
    if (v && /^[a-zA-Z0-9_-]{11}$/.test(v)) return v;
    const embedMatch = u.pathname.match(/\/embed\/([a-zA-Z0-9_-]{11})/);
    if (embedMatch) return embedMatch[1];
  } catch {
    return null;
  }
  return null;
}

export const TrailerModal: React.FC<TrailerModalProps> = ({
  title,
  mediaType,
  youtubeTrailer,
  onClose,
}) => {
  const presetYtId = extractYouTubeId(youtubeTrailer);
  const [resolvedYtId, setResolvedYtId] = useState<string | null>(presetYtId);
  const [loading, setLoading] = useState(!presetYtId);
  const [previewMp4Url, setPreviewMp4Url] = useState<string | null>(null);

  useEffect(() => {
    const directId = extractYouTubeId(youtubeTrailer);
    if (directId) {
      setResolvedYtId(directId);
      setPreviewMp4Url(null);
      setLoading(false);
      return;
    }

    let cancelled = false;
    const lookupTrailer = async () => {
      setLoading(true);
      setResolvedYtId(null);
      setPreviewMp4Url(null);
      try {
        const res = await fetch(
          `/api/trailer?title=${encodeURIComponent(title)}&type=${mediaType}`
        );
        const data = (await res.json()) as {
          youtubeId?: string | null;
          previewUrl?: string | null;
        };
        if (!cancelled) {
          setResolvedYtId(data.youtubeId || null);
          setPreviewMp4Url(data.previewUrl || null);
        }
      } catch {
        if (!cancelled) {
          setResolvedYtId(null);
          setPreviewMp4Url(null);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    lookupTrailer();
    return () => {
      cancelled = true;
    };
  }, [title, mediaType, youtubeTrailer]);

  const youtubeId = resolvedYtId;

  const youtubeSearchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(
    `${title} official trailer`
  )}`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
    >
      <div className="relative w-full max-w-4xl overflow-hidden rounded-2xl border border-white/15 bg-[#0C111E] shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-3.5">
          <div className="min-w-0 pr-4">
            <div className="truncate font-display text-lg font-semibold text-white">
              {title} — Trailer
            </div>
            <div className="text-xs text-slate-400">
              {youtubeId
                ? 'Official Trailer Stream'
                : previewMp4Url
                  ? 'Preview Trailer'
                  : 'Trailer Search'}
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <a
              href={
                youtubeId
                  ? `https://www.youtube.com/watch?v=${youtubeId}`
                  : youtubeSearchUrl
              }
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/10 whitespace-nowrap"
            >
              <span>Open in YouTube</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-white/10 p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
              aria-label="Close trailer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="aspect-video w-full bg-black">
          {youtubeId ? (
            <iframe
              src={`https://www.youtube-nocookie.com/embed/${youtubeId}?autoplay=1&rel=0`}
              title={`${title} Trailer`}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              className="h-full w-full border-0"
            />
          ) : loading ? (
            <div className="flex h-full items-center justify-center text-sm text-slate-300">
              <RefreshCw className="mr-2 h-5 w-5 animate-spin text-blue-400" />
              <span>Finding trailer...</span>
            </div>
          ) : previewMp4Url ? (
            <video
              src={previewMp4Url}
              controls
              autoPlay
              playsInline
              className="h-full w-full"
            />
          ) : (
            <div className="flex h-full flex-col items-center justify-center px-6 text-center">
              <Film className="h-10 w-10 text-slate-500" />
              <p className="mt-3 text-sm font-medium text-white">
                No direct embedded trailer was provided for &ldquo;{title}&rdquo;.
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Launch YouTube directly to watch the official trailer.
              </p>
              <a
                href={youtubeSearchUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-500"
              >
                <span>Watch Trailer on YouTube</span>
                <ExternalLink className="h-4 w-4" />
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
