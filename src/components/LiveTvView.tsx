import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  CalendarClock,
  Film,
  Globe,
  Heart,
  LayoutGrid,
  Maximize2,
  RefreshCw,
  Search,
  Trophy,
  Tv,
} from 'lucide-react';
import {
  ActiveMediaPlayback,
  ActiveSubtitleTrack,
  EpgListing,
  LiveChannel,
  PlayerSettings,
  PlaylistAccount,
  PlaylistLibraryData,
} from '../types/iptv';
import {
  isUkOrUsMovieChannel,
  isUkOrUsSportsChannel,
  matchesCountryFilter,
} from '../utils/countryFilter';
import { getDemoChannelEpg } from '../utils/demoPlaylist';
import { matchesLanguageFilter, SUPPORTED_LANGUAGES } from '../utils/languageFilter';
import {
  fetchXmltvEpg,
  fetchXmltvEpgWithStats,
  fetchXtreamShortEpg,
  isAdultLabel,
} from '../utils/xtreamClient';
import { CountrySelect } from './CountrySelect';
import { MediaArtwork } from './MediaArtwork';
import { VideoPlayer } from './VideoPlayer';

const EPG_PRESETS = [
  { label: 'UK Freeview & Sky', url: 'https://epgshare01.online/epgshare01/epg_ripper_UK1.xml.gz' },
  { label: 'USA Channels', url: 'https://epgshare01.online/epgshare01/epg_ripper_US2.xml.gz' },
  { label: 'Canada', url: 'https://epgshare01.online/epgshare01/epg_ripper_CA2.xml.gz' },
  { label: 'Ireland', url: 'https://epgshare01.online/epgshare01/epg_ripper_IE1.xml.gz' },
  { label: 'Australia', url: 'https://epgshare01.online/epgshare01/epg_ripper_AU1.xml.gz' },
  { label: 'Global All-in-One', url: 'https://epgshare01.online/epgshare01/epg_ripper_ALL_SOURCES1.xml.gz' },
];

interface LiveTvViewProps {
  playlist: PlaylistAccount | null;
  library: PlaylistLibraryData | null;
  favorites: string[];
  settings: PlayerSettings;
  activeSubtitle?: ActiveSubtitleTrack | null;
  onUpdateSubtitle?: (next: ActiveSubtitleTrack | null) => void;
  onChangeLanguage: (languageCode: string) => void;
  onChangeCountry: (countryCode: string) => void;
  onToggleFavorite: (id: string) => void;
  onPlayChannel: (channel: LiveChannel, expandTheater: boolean, list: LiveChannel[]) => void;
  onOpenPlaylists: () => void;
  onSaveEpgUrl: (epgUrl: string) => void;
}

function formatLocalTime(
  unixSec: number,
  fallbackRaw: string,
  timeFormat: '12h' | '24h'
): string {
  if (unixSec > 0) {
    return new Date(unixSec * 1000).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      hour12: timeFormat === '12h',
    });
  }
  return fallbackRaw.slice(11, 16) || fallbackRaw;
}

function computeProgress(prog: EpgListing, nowSec: number): number | null {
  if (!prog.startTimestamp || !prog.stopTimestamp) return null;
  if (prog.stopTimestamp <= prog.startTimestamp) return null;
  if (nowSec < prog.startTimestamp || nowSec > prog.stopTimestamp) return null;
  const pct =
    ((nowSec - prog.startTimestamp) / (prog.stopTimestamp - prog.startTimestamp)) * 100;
  return Math.max(0, Math.min(100, Math.round(pct)));
}

export const LiveTvView: React.FC<LiveTvViewProps> = ({
  playlist,
  library,
  favorites,
  settings,
  activeSubtitle = null,
  onUpdateSubtitle,
  onChangeLanguage,
  onChangeCountry,
  onToggleFavorite,
  onPlayChannel,
  onOpenPlaylists,
  onSaveEpgUrl,
}) => {
  const [selectedCat, setSelectedCat] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [visibleLimit, setVisibleLimit] = useState(120);
  const [previewChannel, setPreviewChannel] = useState<LiveChannel | null>(null);
  const [epgItems, setEpgItems] = useState<EpgListing[]>([]);
  const [epgLoading, setEpgLoading] = useState(false);
  const [nowSec, setNowSec] = useState(() => Math.floor(Date.now() / 1000));

  // Full TV Guide Grid modal state
  const [guideOpen, setGuideOpen] = useState(false);
  const [guideEpgMap, setGuideEpgMap] = useState<Record<string, EpgListing[]>>({});
  const [guideLoading, setGuideLoading] = useState(false);

  // Optional custom XMLTV EPG URL input for M3U & Xtream playlists
  const activeEpgUrl = playlist?.epgUrl || library?.epgUrl || '';
  const [customEpgInput, setCustomEpgInput] = useState(activeEpgUrl);
  const [showEpgInput, setShowEpgInput] = useState(false);
  const [epgFeedStatus, setEpgFeedStatus] = useState<string | null>(null);

  useEffect(() => {
    setCustomEpgInput(activeEpgUrl);
  }, [activeEpgUrl]);

  useEffect(() => {
    const timer = setInterval(() => {
      setNowSec(Math.floor(Date.now() / 1000));
    }, 30000);
    return () => clearInterval(timer);
  }, []);

  const safeChannels = useMemo(() => {
    if (!library) return [];
    return library.liveChannels.filter((ch) => {
      const adult =
        Boolean(ch.isAdult) || isAdultLabel(ch.categoryName) || isAdultLabel(ch.name);
      return settings.showAdultCategories || !adult;
    });
  }, [library, settings.showAdultCategories]);

  const ukUsMovieChannels = useMemo(() => {
    return safeChannels.filter((ch) =>
      isUkOrUsMovieChannel(ch.categoryName, ch.name)
    );
  }, [safeChannels]);

  const ukUsSportsChannels = useMemo(() => {
    return safeChannels.filter((ch) =>
      isUkOrUsSportsChannel(ch.categoryName, ch.name)
    );
  }, [safeChannels]);

  const languageChannels = useMemo(() => {
    return safeChannels.filter((ch) => {
      if (!matchesCountryFilter(settings.preferredCountry, ch.categoryName, ch.name)) {
        return false;
      }
      return matchesLanguageFilter(
        settings.preferredLanguage,
        ch.categoryName,
        ch.name
      );
    });
  }, [safeChannels, settings.preferredLanguage, settings.preferredCountry]);

  const categories = useMemo(() => {
    if (!library) return [];
    const counts = new Map<string, number>();
    for (const ch of languageChannels) {
      counts.set(ch.categoryId, (counts.get(ch.categoryId) || 0) + 1);
    }
    const isFiltered =
      settings.preferredLanguage !== 'all' || settings.preferredCountry !== 'all';
    return library.liveCategories
      .filter(
        (c) =>
          (settings.showAdultCategories || (!c.isAdult && !isAdultLabel(c.name))) &&
          (!isFiltered || counts.has(c.id))
      )
      .map((c) => ({
        ...c,
        count: counts.get(c.id) ?? c.count,
      }));
  }, [library, languageChannels, settings.showAdultCategories, settings.preferredLanguage, settings.preferredCountry]);

  const filteredChannels = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    let baseList: LiveChannel[];
    if (selectedCat === 'uk-us-movies') {
      baseList = ukUsMovieChannels;
    } else if (selectedCat === 'uk-us-sports') {
      baseList = ukUsSportsChannels;
    } else if (selectedCat === 'favorites') {
      baseList = languageChannels.filter((ch) => favorites.includes(ch.id));
    } else if (selectedCat === 'all') {
      baseList = languageChannels;
    } else {
      baseList = languageChannels.filter((ch) => ch.categoryId === selectedCat);
    }

    if (!q) return baseList;
    return baseList.filter(
      (ch) =>
        ch.name.toLowerCase().includes(q) ||
        ch.categoryName.toLowerCase().includes(q)
    );
  }, [
    languageChannels,
    ukUsMovieChannels,
    ukUsSportsChannels,
    selectedCat,
    searchQuery,
    favorites,
  ]);

  useEffect(() => {
    setVisibleLimit(120);
  }, [selectedCat, searchQuery, playlist?.id, settings.preferredLanguage, settings.preferredCountry]);

  useEffect(() => {
    if (!previewChannel && filteredChannels.length > 0) {
      setPreviewChannel(filteredChannels[0]);
    }
  }, [filteredChannels, previewChannel]);

  const loadChannelEpg = useCallback(async () => {
    if (!previewChannel || !playlist) {
      setEpgItems([]);
      return;
    }

    if (playlist.type === 'demo') {
      setEpgItems(getDemoChannelEpg(previewChannel.id));
      return;
    }

    setEpgLoading(true);
    setEpgFeedStatus(null);
    try {
      let loaded: EpgListing[] = [];

      if (
        playlist.type === 'xtream' &&
        playlist.serverUrl &&
        playlist.username &&
        playlist.password
      ) {
        loaded = await fetchXtreamShortEpg(
          {
            serverUrl: playlist.serverUrl,
            username: playlist.username,
            password: playlist.password,
          },
          previewChannel.id
        ).catch(() => []);
      }

      if (loaded.length === 0) {
        const lookupKeys = Array.from(
          new Set(
            [previewChannel.epgChannelId, previewChannel.name].filter(
              (v): v is string => Boolean(v && v.trim())
            )
          )
        );
        if (lookupKeys.length > 0) {
          const stats = await fetchXmltvEpgWithStats(activeEpgUrl, lookupKeys, true);
          if (stats.totalChannelsWithEpg > 0) {
            setEpgFeedStatus(
              `${stats.totalChannelsWithEpg.toLocaleString()} channels indexed in EPG guide`
            );
          }
          for (const k of lookupKeys) {
            if (stats.programmes[k]?.length) {
              loaded = stats.programmes[k];
              break;
            }
          }
        }
      }

      setEpgItems(loaded);
    } catch (err) {
      setEpgFeedStatus(
        err instanceof Error ? err.message : 'Unable to reach XMLTV EPG URL.'
      );
      setEpgItems([]);
    } finally {
      setEpgLoading(false);
    }
  }, [previewChannel, playlist, activeEpgUrl]);

  useEffect(() => {
    loadChannelEpg();
  }, [loadChannelEpg]);

  const openGuideGrid = async () => {
    setGuideOpen(true);
    if (!playlist) return;

    const sampleChannels = filteredChannels.slice(0, 30);
    if (playlist.type === 'demo') {
      const next: Record<string, EpgListing[]> = {};
      sampleChannels.forEach((ch) => {
        next[ch.id] = getDemoChannelEpg(ch.id);
      });
      setGuideEpgMap(next);
      return;
    }

    setGuideLoading(true);
    try {
      const next: Record<string, EpgListing[]> = {};

      if (
        playlist.type === 'xtream' &&
        playlist.serverUrl &&
        playlist.username &&
        playlist.password
      ) {
        const creds = {
          serverUrl: playlist.serverUrl,
          username: playlist.username,
          password: playlist.password,
        };
        const entries = await Promise.all(
          sampleChannels.slice(0, 12).map(async (ch) => {
            const items = await fetchXtreamShortEpg(creds, ch.id).catch(() => []);
            return [ch.id, items] as const;
          })
        );
        for (const [id, items] of entries) {
          if (items.length > 0) next[id] = items;
        }
      }

      const missingChannels = sampleChannels.filter((ch) => !next[ch.id]?.length);
      if (missingChannels.length > 0) {
        const ids = Array.from(
          new Set(
            missingChannels
              .flatMap((c) => [c.epgChannelId, c.name])
              .filter((v): v is string => Boolean(v && v.trim()))
          )
        );
        const xmlMap = await fetchXmltvEpg(activeEpgUrl, ids, true).catch(
          () => ({}) as Record<string, EpgListing[]>
        );
        missingChannels.forEach((ch) => {
          const hit =
            (ch.epgChannelId && xmlMap[ch.epgChannelId]) || xmlMap[ch.name] || [];
          if (hit.length > 0) next[ch.id] = hit;
        });
      }

      setGuideEpgMap(next);
    } finally {
      setGuideLoading(false);
    }
  };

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
        {guideOpen ? (
          /* Docked Multi-Channel TV Guide Timeline (keeps clicked channel screen live on the right) */
          <section className="order-2 lg:order-1 flex flex-col overflow-hidden rounded-xl border border-white/10 bg-[#0E1422] lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-4 py-3">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setGuideOpen(false)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-white/10 hover:text-white whitespace-nowrap"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>Channels</span>
                </button>
                <div>
                  <h1 className="font-display text-base font-bold text-white">
                    Live EPG TV Guide
                  </h1>
                  <p className="text-[11px] text-slate-400">
                    Watching <span className="text-blue-300 font-medium">{previewChannel?.name || 'Channel'}</span> · Click any row to tune while browsing
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <div className="relative w-44 sm:w-52">
                  <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Filter guide..."
                    className="w-full rounded-lg border border-white/10 bg-[#090D16] py-1.5 pl-8 pr-2.5 text-xs text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
                  />
                </div>
                <button
                  type="button"
                  onClick={openGuideGrid}
                  disabled={guideLoading}
                  title="Reload TV Guide"
                  className="rounded-lg border border-white/10 bg-white/5 p-1.5 text-slate-300 hover:bg-white/10 hover:text-white disabled:opacity-50"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${guideLoading ? 'animate-spin' : ''}`} />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-white/10 max-h-[55vh] lg:max-h-none">
              {guideLoading ? (
                <div className="flex h-56 items-center justify-center text-sm text-slate-300">
                  <RefreshCw className="mr-2 h-5 w-5 animate-spin text-blue-400" />
                  <span>Loading live TV guide...</span>
                </div>
              ) : filteredChannels.length === 0 ? (
                <div className="flex h-48 items-center justify-center text-sm text-slate-400">
                  No channels match this filter.
                </div>
              ) : (
                filteredChannels.slice(0, 40).map((ch) => {
                  const items = guideEpgMap[ch.id] || [];
                  const current = items[0];
                  const next = items[1];
                  const pct = current ? computeProgress(current, nowSec) : null;
                  const isWatching = previewChannel?.id === ch.id;

                  return (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() => {
                        setPreviewChannel(ch);
                        onPlayChannel(ch, false, filteredChannels);
                      }}
                      onDoubleClick={() => onPlayChannel(ch, true, filteredChannels)}
                      className={`grid w-full grid-cols-1 gap-2.5 px-4 py-3 text-left transition-colors md:grid-cols-12 md:items-center ${
                        isWatching
                          ? 'bg-blue-600/15 ring-1 ring-inset ring-blue-500/40'
                          : 'hover:bg-white/5'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 md:col-span-5 min-w-0">
                        <span className="w-8 font-mono text-xs text-slate-500 tabular-nums shrink-0">
                          {String(ch.num).padStart(3, '0')}
                        </span>
                        <div className="h-8 w-10 shrink-0 overflow-hidden rounded bg-[#151E33]">
                          <MediaArtwork
                            src={ch.logo}
                            alt={ch.name}
                            variant="logo"
                            className="h-full w-full object-contain p-0.5"
                          />
                        </div>
                        <div className="min-w-0">
                          <div className="truncate text-sm font-semibold text-white">
                            {ch.name}
                          </div>
                          <div className="truncate text-[11px] text-slate-400">
                            {isWatching ? 'Playing on Screen' : ch.categoryName}
                          </div>
                        </div>
                      </div>

                      <div className="md:col-span-4 rounded-lg border border-blue-500/25 bg-blue-600/10 px-2.5 py-1.5 min-w-0">
                        {current ? (
                          <>
                            <div className="flex items-center justify-between gap-2">
                              <span className="truncate text-xs font-semibold text-white">
                                {current.title}
                              </span>
                              <span className="font-mono text-[11px] text-blue-300 tabular-nums shrink-0">
                                {formatLocalTime(
                                  current.startTimestamp,
                                  current.start,
                                  settings.timeFormat
                                )}
                              </span>
                            </div>
                            {pct !== null && (
                              <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-white/10">
                                <div
                                  className="h-full bg-blue-500"
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                            )}
                          </>
                        ) : (
                          <span className="text-xs text-slate-500">No current EPG info</span>
                        )}
                      </div>

                      <div className="md:col-span-3 rounded-lg border border-white/10 bg-[#090D16] px-2.5 py-1.5 min-w-0">
                        {next ? (
                          <div className="flex items-center justify-between gap-2">
                            <span className="truncate text-xs text-slate-300">
                              Next · {next.title}
                            </span>
                            <span className="font-mono text-[11px] text-slate-400 tabular-nums shrink-0">
                              {formatLocalTime(
                                next.startTimestamp,
                                next.start,
                                settings.timeFormat
                              )}
                            </span>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-500">Upcoming unavailable</span>
                        )}
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </section>
        ) : (
          <>
            {/* Pane 1: Categories Rail */}
            <aside className="order-2 lg:order-1 flex flex-col overflow-hidden rounded-xl border border-white/10 bg-[#0E1422] lg:col-span-3">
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
                    {languageChannels.length}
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
                {languageChannels.filter((c) => favorites.includes(c.id)).length}
              </span>
            </button>

            <div className="my-2 border-t border-white/10" />
            <div className="px-2 pb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              UK &amp; US Integrated Hubs
            </div>

            <button
              type="button"
              onClick={() => setSelectedCat('uk-us-movies')}
              className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm transition-colors ${
                selectedCat === 'uk-us-movies'
                  ? 'bg-blue-600 text-white font-medium'
                  : 'text-slate-200 hover:bg-white/5 hover:text-white'
              }`}
            >
              <span className="flex min-w-0 items-center gap-2 pr-2">
                <Film className="h-4 w-4 text-indigo-400 shrink-0" />
                <span className="truncate">Movie Channels (UK &amp; US)</span>
              </span>
              <span className="font-mono text-xs opacity-80 tabular-nums shrink-0">
                {ukUsMovieChannels.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setSelectedCat('uk-us-sports')}
              className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm transition-colors ${
                selectedCat === 'uk-us-sports'
                  ? 'bg-blue-600 text-white font-medium'
                  : 'text-slate-200 hover:bg-white/5 hover:text-white'
              }`}
            >
              <span className="flex min-w-0 items-center gap-2 pr-2">
                <Trophy className="h-4 w-4 text-amber-400 shrink-0" />
                <span className="truncate">Sports Channels (UK &amp; US)</span>
              </span>
              <span className="font-mono text-xs opacity-80 tabular-nums shrink-0">
                {ukUsSportsChannels.length}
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
          <div className="border-b border-white/10 p-3 space-y-2">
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
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <CountrySelect
                value={settings.preferredCountry}
                onChange={(code) => {
                  onChangeCountry(code);
                  if (selectedCat !== 'uk-us-movies' && selectedCat !== 'uk-us-sports') {
                    setSelectedCat('all');
                  }
                }}
                ariaLabel="Select Live TV country"
                compact
                className="bg-[#090D16] border-white/10"
              />
              <label className="flex items-center gap-2 rounded-lg border border-white/10 bg-[#090D16] px-2.5 py-1.5 text-xs text-slate-300 focus-within:border-blue-500">
                <Globe className="h-3.5 w-3.5 text-blue-400 shrink-0" />
                <span className="text-slate-400">Lang:</span>
                <select
                  value={settings.preferredLanguage}
                  onChange={(e) => {
                    onChangeLanguage(e.target.value);
                    if (selectedCat !== 'uk-us-movies' && selectedCat !== 'uk-us-sports') {
                      setSelectedCat('all');
                    }
                  }}
                  aria-label="Filter Live TV language"
                  className="min-w-0 flex-1 bg-transparent text-xs font-medium text-white focus:outline-none"
                >
                  {SUPPORTED_LANGUAGES.map((lang) => (
                    <option key={lang.code} value={lang.code} className="bg-[#0E1422] text-white">
                      {lang.shortLabel}
                    </option>
                  ))}
                </select>
              </label>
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
          </>
        )}

        {/* Pane 3: Always-Visible Live Channel Screen & Up-to-Date EPG Guide */}
        <section className="order-1 lg:order-2 flex flex-col gap-3 overflow-hidden lg:col-span-5">
          {previewMedia ? (
            <>
              <div className="shrink-0">
                <VideoPlayer
                  media={previewMedia}
                  settings={settings}
                  activeSubtitle={activeSubtitle}
                  onUpdateSubtitle={onUpdateSubtitle}
                  onChannelStep={handleStep}
                  onExpandTheater={() =>
                    previewChannel && onPlayChannel(previewChannel, true, filteredChannels)
                  }
                />
              </div>

              {previewChannel && (
                <div className="flex shrink-0 items-center justify-between gap-4 rounded-xl border border-white/10 bg-[#0E1422] px-4 py-3">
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

              {/* Up-to-Date EPG Guide Panel (scrolls independently beneath sticky screen) */}
              <div className="min-h-0 flex-1 overflow-y-auto rounded-xl border border-white/10 bg-[#0E1422] p-4">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <CalendarClock className="h-4 w-4 text-blue-400" />
                    <h3 className="font-display text-sm font-semibold text-white">
                      Live TV Guide (EPG)
                    </h3>
                  </div>
                  <div className="flex items-center gap-2">
                    {playlist.type !== 'demo' && (
                      <button
                        type="button"
                        onClick={() => setShowEpgInput((p) => !p)}
                        className="rounded-md border border-white/10 bg-white/5 px-2.5 py-1 text-xs font-medium text-slate-300 hover:bg-white/10 hover:text-white whitespace-nowrap"
                      >
                        {activeEpgUrl ? 'EPG URL' : '+ Add EPG URL'}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={loadChannelEpg}
                      disabled={epgLoading}
                      title="Refresh EPG"
                      className="rounded-md border border-white/10 bg-white/5 p-1.5 text-slate-300 hover:bg-white/10 hover:text-white disabled:opacity-50"
                    >
                      <RefreshCw className={`h-3.5 w-3.5 ${epgLoading ? 'animate-spin' : ''}`} />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (guideOpen) {
                          setGuideOpen(false);
                        } else {
                          openGuideGrid();
                        }
                      }}
                      className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap ${
                        guideOpen
                          ? 'bg-blue-600 text-white hover:bg-blue-500'
                          : 'bg-blue-600/20 text-blue-300 hover:bg-blue-600/30'
                      }`}
                    >
                      <LayoutGrid className="h-3.5 w-3.5" />
                      <span>{guideOpen ? 'Close Guide' : 'Guide Grid'}</span>
                    </button>
                  </div>
                </div>

                {showEpgInput && (
                  <div className="mb-3 rounded-lg border border-white/10 bg-[#090D16] p-3">
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        onSaveEpgUrl(customEpgInput.trim());
                        setShowEpgInput(false);
                      }}
                      className="flex items-center gap-2"
                    >
                      <input
                        type="url"
                        value={customEpgInput}
                        onChange={(e) => setCustomEpgInput(e.target.value)}
                        placeholder="https://example.com/epg.xml or .xml.gz"
                        className="flex-1 rounded-lg border border-white/15 bg-[#0E1422] px-3 py-1.5 font-mono text-xs text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
                      />
                      <button
                        type="submit"
                        className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-500 whitespace-nowrap"
                      >
                        Save EPG
                      </button>
                    </form>

                    <div className="mt-2.5">
                      <div className="mb-1.5 text-[11px] font-medium text-slate-400">
                        1-Click Public XMLTV EPG Feeds
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {EPG_PRESETS.map((preset) => (
                          <button
                            key={preset.url}
                            type="button"
                            onClick={() => {
                              setCustomEpgInput(preset.url);
                              onSaveEpgUrl(preset.url);
                              setShowEpgInput(false);
                            }}
                            className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                              activeEpgUrl === preset.url
                                ? 'border-blue-500 bg-blue-600/20 text-blue-300'
                                : 'border-white/10 bg-[#0E1422] text-slate-300 hover:border-white/25 hover:text-white'
                            }`}
                          >
                            {preset.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {epgFeedStatus && !epgLoading && (
                  <div className="mb-2.5 text-[11px] text-slate-400 tabular-nums">
                    {epgFeedStatus}
                  </div>
                )}

                {epgLoading ? (
                  <div className="space-y-2.5">
                    <div className="h-14 rounded-lg bg-white/5 animate-pulse" />
                    <div className="h-14 rounded-lg bg-white/5 animate-pulse" />
                  </div>
                ) : epgItems.length > 0 ? (
                  <div className="space-y-2.5">
                    {epgItems.map((prog, idx) => {
                      const pct = computeProgress(prog, nowSec);
                      const isLiveNow = pct !== null || idx === 0;
                      const minsLeft =
                        prog.stopTimestamp > nowSec
                          ? Math.ceil((prog.stopTimestamp - nowSec) / 60)
                          : null;

                      return (
                        <div
                          key={prog.id}
                          className={`rounded-lg border px-3 py-2.5 ${
                            isLiveNow
                              ? 'border-blue-500/40 bg-blue-600/10'
                              : 'border-white/5 bg-[#090D16]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="truncate text-sm font-medium text-white">
                              {isLiveNow && pct !== null ? `On Now · ${prog.title}` : prog.title}
                            </span>
                            <span className="font-mono text-xs text-slate-400 tabular-nums shrink-0">
                              {formatLocalTime(prog.startTimestamp, prog.start, settings.timeFormat)} –{' '}
                              {formatLocalTime(prog.stopTimestamp, prog.end, settings.timeFormat)}
                            </span>
                          </div>

                          {pct !== null && (
                            <div className="mt-2 flex items-center gap-2.5">
                              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/10">
                                <div
                                  className="h-full rounded-full bg-blue-500 transition-all"
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                              {minsLeft !== null && (
                                <span className="font-mono text-[11px] text-blue-300 tabular-nums shrink-0">
                                  {minsLeft}m left
                                </span>
                              )}
                            </div>
                          )}

                          {prog.description && (
                            <p className="mt-1.5 line-clamp-2 text-xs text-slate-400">
                              {prog.description}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-xs text-slate-400 leading-relaxed">
                    No live EPG schedule was found for this channel. Click{' '}
                    <span className="text-slate-200 font-medium">+ Add EPG URL</span> above to attach an XMLTV guide feed (supports `.xml` and `.xml.gz`).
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
