import React, { useEffect, useState } from 'react';
import { ExternalLink, Film, RefreshCw } from 'lucide-react';

interface InlineTrailerPlayerProps {
  title: string;
  mediaType: 'movie' | 'series';
  youtubeTrailer?: string;
}

export function extractYouTubeId(raw?: string | null): string | null {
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

export const InlineTrailerPlayer: React.FC<InlineTrailerPlayerProps> = ({
  title,
  mediaType,
  youtubeTrailer,
}) => {
  const directYtId = extractYouTubeId(youtubeTrailer);
  const [resolvedYtId, setResolvedYtId] = useState<string | null>(directYtId);
  const [previewMp4Url, setPreviewMp4Url] = useState<string | null>(null);
  const [loading, setLoading] = useState(!directYtId);

  useEffect(() => {
    const presetId = extractYouTubeId(youtubeTrailer);
    if (presetId) {
      setResolvedYtId(presetId);
      setPreviewMp4Url(null);
      setLoading(false);
      return;
    }

    let cancelled = false;
    const fetchTrailer = async () => {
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
    fetchTrailer();

    return () => {
      cancelled = true;
    };
  }, [title, mediaType, youtubeTrailer]);

  const youtubeSearchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(
    `${title} ${mediaType === 'series' ? 'series' : ''} official trailer`.trim()
  )}`;

  return (
    <div className="overflow-hidden rounded-xl border border-white/10 bg-[#080C15]">
      <div className="flex items-center justify-between border-b border-white/10 px-3.5 py-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">
          {resolvedYtId ? 'Official Trailer' : previewMp4Url ? 'Preview Clip' : 'Trailer'}
        </span>
        <a
          href={
            resolvedYtId
              ? `https://www.youtube.com/watch?v=${resolvedYtId}`
              : youtubeSearchUrl
          }
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-xs font-medium text-blue-400 hover:text-blue-300"
        >
          <span>YouTube</span>
          <ExternalLink className="h-3 w-3" />
        </a>
      </div>

      <div className="aspect-video w-full bg-black">
        {loading ? (
          <div className="flex h-full items-center justify-center text-xs text-slate-400">
            <RefreshCw className="mr-2 h-4 w-4 animate-spin text-blue-400" />
            <span>Loading trailer...</span>
          </div>
        ) : resolvedYtId ? (
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${resolvedYtId}?rel=0&modestbranding=1`}
            title={`${title} Trailer`}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            className="h-full w-full border-0"
          />
        ) : previewMp4Url ? (
          <video
            src={previewMp4Url}
            controls
            playsInline
            preload="metadata"
            className="h-full w-full"
          />
        ) : (
          <div className="flex h-full flex-col items-center justify-center px-4 text-center">
            <Film className="h-7 w-7 text-slate-500" />
            <p className="mt-2 text-xs text-slate-400">
              No embedded preview returned for &ldquo;{title}&rdquo;.
            </p>
            <a
              href={youtubeSearchUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2.5 inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-500"
            >
              <span>Search Trailer on YouTube</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        )}
      </div>
    </div>
  );
};
