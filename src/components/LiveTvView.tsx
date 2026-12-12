import React, { useEffect, useMemo, useState } from 'react';
import { CalendarClock, Heart, Maximize2, Search, Tv } from 'lucide-react';
import {
  ActiveMediaPlayback,
  EpgListing,
  LiveChannel,
  PlayerSettings,
  PlaylistAccount,
  PlaylistLibraryData,
} from '../types/iptv';
import { fetchXtreamShortEpg } from '../utils/xtreamClient';
import { MediaArtwork } from './MediaArtwork';
import { VideoPlayer } from './VideoPlayer';

interface LiveTvViewProps {
  playlist: PlaylistAccount | null;
  library: PlaylistLibraryData | null;
  favorites: string[];
  settings: PlayerSettings;
  onToggleFavorite: (id: string) => void;
  onPlayChannel: (channel: LiveChannel, expandTheater: boolean, list: LiveChannel[]) => void;
  onOpenPlaylists: () => void;
}

export const LiveTvView: React.FC<LiveTvViewProps> = ({
  playlist,
  library,
  favorites,
  settings,
  onToggleFavorite,
  onPlayChannel,
  onOpenPlaylists,
}) => {
  const [selectedCat, setSelectedCat] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [visibleLimit, setVisibleLimit] = useState(120);
  const [previewChannel, setPreviewChannel] = useState<LiveChannel | null>(null);
  const [epgItems, setEpgItems] = useState<EpgListing[]>([]);
  const [epgLoading, setEpgLoading] = useState(false);

  const categories = useMemo(() => {
    if (!library) return [];
    return library.liveCategories.filter(
      (c) => settings.showAdultCategories || !c.isAdult
    );
  }, [library, settings.showAdultCategories]);

  const filteredChannels = useMemo(() => {
    if (!library) return [];
    const q = searchQuery.trim().toLowerCase();
    return library.liveChannels.filter((ch) => {
      if (!settings.showAdultCategories && ch.isAdult) return false;
      if (selectedCat === 'favorites' && !favorites.includes(ch.id)) return false;
      if (selectedCat !== 'all' && selectedCat !== 'favorites' && ch.categoryId !== selectedCat) {
        return false;
      }
      if (q && !ch.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [library, selectedCat, searchQuery, favorites, settings.showAdultCategories]);

  useEffect(() => {
    setVisibleLimit(120);
  }, [selectedCat, searchQuery, playlist?.id]);

  // Select first channel automatically for instant preview when entering Live TV
  useEffect(() => {
    if (!previewChannel && filteredChannels.length > 0) {
      setPreviewChannel(filteredChannels[0]);
    }
  }, [filteredChannels, previewChannel]);

  // Fetch Xtream EPG for currently selected preview channel
  useEffect(() => {
    let cancelled = false;
    const loadEpg = async () => {
      if (
        !previewChannel ||
        !playlist ||
        playlist.type !== 'xtream' ||
        !playlist.serverUrl ||
        !playlist.username ||
        !playlist.password
      ) {
        setEpgItems([]);
        return;
      }
      setEpgLoading(true);
      try {
        const list = await fetchXtreamShortEpg(
          {
            serverUrl: playlist.serverUrl,
            username: playlist.username,
            password: playlist.password,
          },
          previewChannel.id
        );
        if (!cancelled) setEpgItems(list);
      } catch {
        if (!cancelled) setEpgItems([]);
      } finally {
        if (!cancelled) setEpgLoading(false);
      }
    };
    loadEpg();
    return () => {
      cancelled = true;
    };
  }, [previewChannel, playlist]);

  if (!playlist || !library) {
    return (
      <div className="mx-auto flex min-h-[calc(100vh-5rem)] max-w-xl flex-col items-center justify-center px-6 text-center">
        <Tv className="h-12 w-12 text-slate-500" />
        <h1 className="mt-4 font-display text-2xl font-bold text-white">
          No Active Playlist Loaded
        </h1>
        <p className="mt-2 text-sm text-slate-400">
          Connect an Xtream Codes account, M3U playlist URL, or the open demo streams to browse Live TV channels.
        </p>
        <button
          type="button"
          onClick={onOpenPlaylists}
          className="mt-6 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-500"
        >
          Configure Playlist
        </button>
      </div>
    );
  }

  const displayedChannels = filteredChannels.slice(0, visibleLimit);

  const previewMedia: ActiveMediaPlayback | null = previewChannel
    ? {
        id: previewChannel.id,
        kind: 'live',
        title: previewChannel.name,
        subtitle: previewChannel.categoryName,
        streamUrl: previewChannel.streamUrl,
        fallbackUrl: previewChannel.tsFallbackUrl,
        artwork: previewChannel.logo,
      }
    : null;

  const handleStep = (delta: number) => {
    if (!previewChannel || filteredChannels.length === 0) return;
    const idx = filteredChannels.findIndex((c) => c.id === previewChannel.id);
    if (idx === -1) return;
    const nextIdx = (idx + delta + filteredChannels.length) % filteredChannels.length;
    const nextCh = filteredChannels[nextIdx];
    setPreviewChannel(nextCh);
    onPlayChannel(nextCh, false, filteredChannels);
  };

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-5 sm:px-6 lg:px-8">
      <div className="grid grid-cols-1 gap-4 lg:h-[calc(100vh-6.75rem)] lg:grid-cols-12">
        {/* Pane 1: Categories Rail */}
        <aside className="flex flex-col overflow-hidden rounded-xl border border-white/10 bg-[#0E1422] lg:col-span-3">
          <div className="border-b border-white/10 px-4 py-3">
            <h1 className="font-display text-base font-semibold text-white">
              Channel Categories
            </h1>
          </div>
          <div className="flex-1 overflow-y-auto p-2 space-y-1 max-h-64 lg:max-h-none">
            <button
              type="button"
              onClick={() => setSelectedCat('all')}
              className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm transition-colors ${
                selectedCat === 'all'
                  ? 'bg-blue-600 text-white font-medium'
                  : 'text-slate-300 hover:bg-white/5 hover:text-white'
              }`}
            >
              <span className="truncate">All Channels</span>
              <span className="font-mono text-xs opacity-80 tabular-nums">
                {library.liveChannels.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setSelectedCat('favorites')}
              className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm transition-colors ${
                selectedCat === 'favorites'
                  ? 'bg-blue-600 text-white font-medium'
                  : 'text-slate-300 hover:bg-white/5 hover:text-white'
              }`}
            >
              <span className="truncate">Favorites</span>
              <span className="font-mono text-xs opacity-80 tabular-nums">
                {library.liveChannels.filter((c) => favorites.includes(c.id)).length}
              </span>
            </button>

            <div className="my-2 border-t border-white/10" />

            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCat(cat.id)}
                className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm transition-colors ${
                  selectedCat === cat.id
                    ? 'bg-blue-600 text-white font-medium'
                    : 'text-slate-300 hover:bg-white/5 hover:text-white'
                }`}
              >
                <span className="truncate pr-2">{cat.name}</span>
                <span className="font-mono text-xs opacity-75 tabular-nums shrink-0">
                  {cat.count}
                </span>
              </button>
            ))}
          </div>
        </aside>

        {/* Pane 2: Searchable Channel List */}
        <section className="flex flex-col overflow-hidden rounded-xl border border-white/10 bg-[#0E1422] lg:col-span-4">
          <div className="border-b border-white/10 p-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search channels..."
                className="w-full rounded-lg border border-white/10 bg-[#090D16] py-2 pl-9 pr-3 text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-white/5 max-h-96 lg:max-h-none">
            {displayedChannels.length === 0 ? (
              <div className="flex h-48 flex-col items-center justify-center px-4 text-center text-sm text-slate-400">
                No channels match this filter.
              </div>
            ) : (
              displayedChannels.map((ch) => {
                const isSelected = previewChannel?.id === ch.id;
                const isFav = favorites.includes(ch.id);
                return (
                  <div
                    key={ch.id}
                    className={`flex items-center gap-3 px-3 py-2.5 transition-colors ${
                      isSelected ? 'bg-blue-600/20' : 'hover:bg-white/5'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setPreviewChannel(ch);
                        onPlayChannel(ch, false, filteredChannels);
                      }}
                      onDoubleClick={() => onPlayChannel(ch, true, filteredChannels)}
                      className="flex min-w-0 flex-1 items-center gap-3 text-left"
                    >
                      <span className="w-9 shrink-0 font-mono text-xs text-slate-400 tabular-nums">
                        {String(ch.num).padStart(3, '0')}
                      </span>
                      <div className="h-9 w-12 shrink-0 overflow-hidden rounded bg-[#151E33]">
                        <MediaArtwork
                          src={ch.logo}
                          alt={ch.name}
                          variant="logo"
                          className="h-full w-full object-contain p-1"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-medium text-white">
                          {ch.name}
                        </div>
                        <div className="truncate text-xs text-slate-400">
                          {ch.categoryName}
                        </div>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => onToggleFavorite(ch.id)}
                      aria-label={isFav ? 'Remove from favorites' : 'Add to favorites'}
                      className={`rounded-md p-1.5 transition-colors ${
                        isFav
                          ? 'text-amber-400 hover:bg-amber-400/10'
                          : 'text-slate-500 hover:text-slate-200'
                      }`}
                    >
                      <Heart className={`h-4 w-4 ${isFav ? 'fill-amber-400' : ''}`} />
                    </button>
                  </div>
                );
              })
            )}

            {filteredChannels.length > visibleLimit && (
              <div className="p-3 text-center">
                <button
                  type="button"
                  onClick={() => setVisibleLimit((prev) => prev + 120)}
                  className="w-full rounded-lg border border-white/10 bg-white/5 py-2 text-xs font-medium text-slate-300 hover:bg-white/10"
                >
                  Show More ({filteredChannels.length - visibleLimit} remaining)
                </button>
              </div>
            )}
          </div>
        </section>

        {/* Pane 3: Embedded Preview Player & EPG Guide */}
        <section className="flex flex-col gap-4 overflow-y-auto lg:col-span-5">
          {previewMedia ? (
            <>
              <VideoPlayer
                media={previewMedia}
                settings={settings}
                onChannelStep={handleStep}
                onExpandTheater={() =>
                  previewChannel && onPlayChannel(previewChannel, true, filteredChannels)
                }
              />

              {previewChannel && (
                <div className="flex items-center justify-between gap-4 rounded-xl border border-white/10 bg-[#0E1422] px-4 py-3">
                  <div className="min-w-0">
                    <h2 className="truncate font-display text-lg font-semibold text-white">
                      {previewChannel.name}
                    </h2>
                    <div className="text-xs text-slate-400">
                      Channel {String(previewChannel.num).padStart(3, '0')} ·{' '}
                      {previewChannel.categoryName}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onToggleFavorite(previewChannel.id)}
                      className="rounded-lg border border-white/10 p-2 text-slate-300 hover:bg-white/5"
                      aria-label="Toggle favorite"
                    >
                      <Heart
                        className={`h-4 w-4 ${
                          favorites.includes(previewChannel.id)
                            ? 'fill-amber-400 text-amber-400'
                            : ''
                        }`}
                      />
                    </button>
                    <button
                      type="button"
                      onClick={() => onPlayChannel(previewChannel, true, filteredChannels)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-500 whitespace-nowrap"
                    >
                      <Maximize2 className="h-3.5 w-3.5" />
                      <span>Fullscreen</span>
                    </button>
                  </div>
                </div>
              )}

              {/* EPG Guide Panel */}
              <div className="flex-1 rounded-xl border border-white/10 bg-[#0E1422] p-4">
                <div className="mb-3 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <CalendarClock className="h-4 w-4 text-blue-400" />
                    <h3 className="font-display text-sm font-semibold text-white">
                      Program Guide (EPG)
                    </h3>
                  </div>
                  {playlist.type !== 'xtream' && (
                    <span className="text-xs text-slate-500">Xtream EPG Source</span>
                  )}
                </div>

                {epgLoading ? (
                  <div className="space-y-2.5">
                    <div className="h-12 rounded-lg bg-white/5 animate-pulse" />
                    <div className="h-12 rounded-lg bg-white/5 animate-pulse" />
                  </div>
                ) : epgItems.length > 0 ? (
                  <div className="space-y-2.5">
                    {epgItems.map((prog, idx) => (
                      <div
                        key={prog.id}
                        className={`rounded-lg border px-3 py-2.5 ${
                          idx === 0
                            ? 'border-blue-500/40 bg-blue-600/10'
                            : 'border-white/5 bg-[#090D16]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate text-sm font-medium text-white">
                            {prog.title}
                          </span>
                          <span className="font-mono text-xs text-slate-400 tabular-nums shrink-0">
                            {prog.start.slice(11, 16) || prog.start} –{' '}
                            {prog.end.slice(11, 16) || prog.end}
                          </span>
                        </div>
                        {prog.description && (
                          <p className="mt-1 line-clamp-2 text-xs text-slate-400">
                            {prog.description}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-400 leading-relaxed">
                    {playlist.type === 'xtream'
                      ? 'No live EPG program schedule was returned by the provider for this channel.'
                      : 'Live broadcast preview active. Double-click any channel or click Fullscreen for theater view.'}
                  </p>
                )}
              </div>
            </>
          ) : (
            <div className="flex h-full min-h-[300px] items-center justify-center rounded-xl border border-white/10 bg-[#0E1422] text-sm text-slate-400">
              Select a channel to start playback
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
