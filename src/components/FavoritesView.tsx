import React, { useState } from 'react';
import { Clock, Heart, Play, Trash2 } from 'lucide-react';
import {
  PlaylistLibraryData,
  WatchHistoryItem,
} from '../types/iptv';
import { isAdultLabel } from '../utils/xtreamClient';
import { MediaArtwork } from './MediaArtwork';

interface FavoritesViewProps {
  library: PlaylistLibraryData | null;
  favorites: string[];
  history: WatchHistoryItem[];
  showAdult: boolean;
  onToggleFavorite: (id: string) => void;
  onPlayHistory: (item: WatchHistoryItem) => void;
  onClearHistory: () => void;
}

export const FavoritesView: React.FC<FavoritesViewProps> = ({
  library,
  favorites,
  history,
  showAdult,
  onToggleFavorite,
  onPlayHistory,
  onClearHistory,
}) => {
  const [tab, setTab] = useState<'favorites' | 'history'>('favorites');

  const favChannels =
    library?.liveChannels.filter((c) => {
      if (!favorites.includes(c.id)) return false;
      const adult = Boolean(c.isAdult) || isAdultLabel(c.categoryName) || isAdultLabel(c.name);
      return showAdult || !adult;
    }) || [];
  const favMovies =
    library?.movies.filter((m) => {
      if (!favorites.includes(m.id)) return false;
      const adult = Boolean(m.isAdult) || isAdultLabel(m.categoryName) || isAdultLabel(m.name);
      return showAdult || !adult;
    }) || [];
  const visibleHistory = history.filter((item) => {
    if (showAdult) return true;
    return !isAdultLabel(item.title) && !isAdultLabel(item.subtitle || '');
  });

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold text-white">
            Favorites & Watch History
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Quickly resume recently streamed broadcasts or jump to starred channels and movies.
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-xl border border-white/10 bg-[#0E1422] p-1">
          <button
            type="button"
            onClick={() => setTab('favorites')}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
              tab === 'favorites'
                ? 'bg-blue-600 text-white'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Heart className="h-4 w-4" />
            <span>Starred ({favChannels.length + favMovies.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('history')}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
              tab === 'history'
                ? 'bg-blue-600 text-white'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Clock className="h-4 w-4" />
            <span>History ({visibleHistory.length})</span>
          </button>
        </div>
      </div>

      {tab === 'favorites' ? (
        favChannels.length === 0 && favMovies.length === 0 ? (
          <div className="flex min-h-[260px] flex-col items-center justify-center rounded-2xl border border-white/10 bg-[#0E1422] px-6 text-center">
            <Heart className="h-9 w-9 text-slate-500" />
            <p className="mt-3 text-sm font-medium text-white">No favorites saved yet</p>
            <p className="mt-1 text-xs text-slate-400">
              Click the heart icon next to any Live TV channel or Movie to pin it here.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {favChannels.map((ch) => (
              <div
                key={ch.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#0E1422] p-3.5"
              >
                <button
                  type="button"
                  onClick={() =>
                    onPlayHistory({
                      id: ch.id,
                      kind: 'live',
                      title: ch.name,
                      subtitle: ch.categoryName,
                      streamUrl: ch.streamUrl,
                      fallbackUrl: ch.tsFallbackUrl,
                      artwork: ch.logo,
                      playlistId: library?.playlistId || '',
                      watchedAt: Date.now(),
                    })
                  }
                  className="flex min-w-0 flex-1 items-center gap-3 text-left"
                >
                  <div className="h-12 w-14 shrink-0 overflow-hidden rounded-lg bg-[#151E33]">
                    <MediaArtwork
                      src={ch.logo}
                      alt={ch.name}
                      variant="logo"
                      className="h-full w-full object-contain p-1"
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium text-white">{ch.name}</div>
                    <div className="truncate text-xs text-slate-400">
                      Live TV · {ch.categoryName}
                    </div>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => onToggleFavorite(ch.id)}
                  className="rounded-lg p-2 text-amber-400 hover:bg-amber-400/10"
                  aria-label="Remove favorite"
                >
                  <Heart className="h-4 w-4 fill-amber-400" />
                </button>
              </div>
            ))}

            {favMovies.map((m) => (
              <div
                key={m.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#0E1422] p-3.5"
              >
                <button
                  type="button"
                  onClick={() =>
                    onPlayHistory({
                      id: m.id,
                      kind: 'movie',
                      title: m.name,
                      subtitle: m.categoryName,
                      streamUrl: m.streamUrl,
                      artwork: m.poster,
                      playlistId: library?.playlistId || '',
                      watchedAt: Date.now(),
                    })
                  }
                  className="flex min-w-0 flex-1 items-center gap-3 text-left"
                >
                  <div className="h-14 w-10 shrink-0 overflow-hidden rounded-lg bg-[#151E33]">
                    <MediaArtwork
                      src={m.poster}
                      alt={m.name}
                      variant="poster"
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium text-white">{m.name}</div>
                    <div className="truncate text-xs text-slate-400">
                      Movie · {m.categoryName}
                    </div>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => onToggleFavorite(m.id)}
                  className="rounded-lg p-2 text-amber-400 hover:bg-amber-400/10"
                  aria-label="Remove favorite"
                >
                  <Heart className="h-4 w-4 fill-amber-400" />
                </button>
              </div>
            ))}
          </div>
        )
      ) : visibleHistory.length === 0 ? (
        <div className="flex min-h-[260px] flex-col items-center justify-center rounded-2xl border border-white/10 bg-[#0E1422] px-6 text-center">
          <Clock className="h-9 w-9 text-slate-500" />
          <p className="mt-3 text-sm font-medium text-white">No watch history yet</p>
          <p className="mt-1 text-xs text-slate-400">
            Channels, movies, and episodes you play will appear here for one-click resume.
          </p>
        </div>
      ) : (
        <div>
          <div className="mb-4 flex justify-end">
            <button
              type="button"
              onClick={onClearHistory}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-1.5 text-xs font-medium text-slate-300 hover:bg-white/5 hover:text-white"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Clear History</span>
            </button>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {visibleHistory.map((item) => (
              <button
                key={`${item.id}-${item.watchedAt}`}
                type="button"
                onClick={() => onPlayHistory(item)}
                className="group flex items-center gap-3 rounded-xl border border-white/10 bg-[#0E1422] p-3.5 text-left transition-colors hover:border-blue-500/50 hover:bg-[#141D32]"
              >
                <div className="relative h-12 w-16 shrink-0 overflow-hidden rounded-lg bg-[#151E33]">
                  <MediaArtwork
                    src={item.artwork}
                    alt={item.title}
                    variant="logo"
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute inset-0 flex items-center justify-center bg-black/45 opacity-0 transition-opacity group-hover:opacity-100">
                    <Play className="h-4 w-4 fill-white text-white" />
                  </div>
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-medium text-white">{item.title}</div>
                  <div className="mt-0.5 truncate text-xs text-slate-400">
                    <span className="capitalize">{item.kind}</span>
                    {item.subtitle ? ` · ${item.subtitle}` : ''}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
