import React, { useEffect, useMemo, useState } from 'react';
import {
  Clapperboard,
  Delete,
  Film,
  Heart,
  KeyRound,
  Lock,
  Play,
  RefreshCw,
  Search,
  ShieldCheck,
  Tv,
  X,
} from 'lucide-react';
import {
  LiveChannel,
  PlayerSettings,
  PlaylistAccount,
  PlaylistLibraryData,
  SeriesEpisode,
  SeriesShow,
  VodMovie,
} from '../types/iptv';
import { fetchXtreamSeriesDetails, isAdultLabel } from '../utils/xtreamClient';
import { MediaArtwork } from './MediaArtwork';

interface AdultSectionViewProps {
  playlist: PlaylistAccount | null;
  library: PlaylistLibraryData | null;
  favorites: string[];
  settings: PlayerSettings;
  isUnlocked: boolean;
  onUnlockSuccess: () => void;
  onLockSection: () => void;
  onUpdatePin: (newPin: string) => void;
  onToggleFavorite: (id: string) => void;
  onPlayChannel: (channel: LiveChannel, expandTheater: boolean, list: LiveChannel[]) => void;
  onPlayMovie: (movie: VodMovie) => void;
  onPlayEpisode: (
    show: SeriesShow,
    episode: SeriesEpisode,
    allSeasonEpisodes: SeriesEpisode[]
  ) => void;
  onOpenPlaylists: () => void;
}

type AdultTab = 'live' | 'movies' | 'series';

export const AdultSectionView: React.FC<AdultSectionViewProps> = ({
  playlist,
  library,
  favorites,
  settings,
  isUnlocked,
  onUnlockSuccess,
  onLockSection,
  onUpdatePin,
  onToggleFavorite,
  onPlayChannel,
  onPlayMovie,
  onPlayEpisode,
  onOpenPlaylists,
}) => {
  const [pinEntry, setPinEntry] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);

  // Change PIN form inside unlocked section
  const [showPinEditor, setShowPinEditor] = useState(false);
  const [currentPinInput, setCurrentPinInput] = useState('');
  const [newPinInput, setNewPinInput] = useState('');
  const [pinSaveMsg, setPinSaveMsg] = useState<string | null>(null);

  // Browse state
  const [tab, setTab] = useState<AdultTab>('live');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCat, setSelectedCat] = useState<string>('all');

  // Series episode picker state
  const [activeShow, setActiveShow] = useState<SeriesShow | null>(null);
  const [seasonsMap, setSeasonsMap] = useState<Record<string, SeriesEpisode[]>>({});
  const [activeSeason, setActiveSeason] = useState<string>('1');
  const [loadingEpisodes, setLoadingEpisodes] = useState(false);

  const adultLive = useMemo(() => {
    if (!library) return [];
    return library.liveChannels.filter(
      (c) => c.isAdult || isAdultLabel(c.categoryName) || isAdultLabel(c.name)
    );
  }, [library]);

  const adultMovies = useMemo(() => {
    if (!library) return [];
    return library.movies.filter(
      (m) => m.isAdult || isAdultLabel(m.categoryName) || isAdultLabel(m.name)
    );
  }, [library]);

  const adultSeries = useMemo(() => {
    if (!library) return [];
    return library.series.filter(
      (s) => s.isAdult || isAdultLabel(s.categoryName) || isAdultLabel(s.name)
    );
  }, [library]);

  // Auto-select whichever tab has content
  useEffect(() => {
    if (tab === 'live' && adultLive.length === 0) {
      if (adultMovies.length > 0) setTab('movies');
      else if (adultSeries.length > 0) setTab('series');
    }
  }, [tab, adultLive.length, adultMovies.length, adultSeries.length]);

  // Verify PIN as soon as 4 digits are entered
  useEffect(() => {
    if (isUnlocked || pinEntry.length < 4) return;
    if (pinEntry === settings.parentalPin) {
      setPinError(null);
      setPinEntry('');
      onUnlockSuccess();
    } else {
      setPinError('Incorrect PIN. Access denied.');
      const timer = setTimeout(() => setPinEntry(''), 450);
      return () => clearTimeout(timer);
    }
  }, [pinEntry, isUnlocked, settings.parentalPin, onUnlockSuccess]);

  // Keyboard support for PIN lock screen
  useEffect(() => {
    if (isUnlocked) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (/^\d$/.test(e.key)) {
        setPinError(null);
        setPinEntry((prev) => (prev.length < 4 ? prev + e.key : prev));
      } else if (e.key === 'Backspace') {
        setPinEntry((prev) => prev.slice(0, -1));
      } else if (e.key === 'Escape') {
        setPinEntry('');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isUnlocked]);

  const categoriesForTab = useMemo(() => {
    const items =
      tab === 'live' ? adultLive : tab === 'movies' ? adultMovies : adultSeries;
    const map = new Map<string, { id: string; name: string; count: number }>();
    items.forEach((it) => {
      const existing = map.get(it.categoryId);
      if (existing) {
        existing.count += 1;
      } else {
        map.set(it.categoryId, { id: it.categoryId, name: it.categoryName, count: 1 });
      }
    });
    return Array.from(map.values());
  }, [tab, adultLive, adultMovies, adultSeries]);

  const filteredLive = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return adultLive.filter((c) => {
      if (selectedCat !== 'all' && c.categoryId !== selectedCat) return false;
      if (q && !c.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [adultLive, selectedCat, searchQuery]);

  const filteredMovies = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return adultMovies.filter((m) => {
      if (selectedCat !== 'all' && m.categoryId !== selectedCat) return false;
      if (q && !m.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [adultMovies, selectedCat, searchQuery]);

  const filteredSeries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return adultSeries.filter((s) => {
      if (selectedCat !== 'all' && s.categoryId !== selectedCat) return false;
      if (q && !s.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [adultSeries, selectedCat, searchQuery]);

  const handleChangePinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (currentPinInput !== settings.parentalPin) {
      setPinSaveMsg('Current PIN does not match.');
      return;
    }
    if (!/^\d{4}$/.test(newPinInput)) {
      setPinSaveMsg('New PIN must be 4 digits.');
      return;
    }
    onUpdatePin(newPinInput);
    setCurrentPinInput('');
    setNewPinInput('');
    setPinSaveMsg('Parental PIN updated.');
    setTimeout(() => {
      setPinSaveMsg(null);
      setShowPinEditor(false);
    }, 1000);
  };

  const openSeriesDetail = async (show: SeriesShow) => {
    setActiveShow(show);
    if (show.seasons && Object.keys(show.seasons).length > 0) {
      setSeasonsMap(show.seasons);
      setActiveSeason(Object.keys(show.seasons)[0]);
      return;
    }
    setSeasonsMap({});
    if (
      playlist?.type === 'xtream' &&
      playlist.serverUrl &&
      playlist.username &&
      playlist.password
    ) {
      setLoadingEpisodes(true);
      try {
        const details = await fetchXtreamSeriesDetails(
          {
            serverUrl: playlist.serverUrl,
            username: playlist.username,
            password: playlist.password,
          },
          show.id
        );
        setSeasonsMap(details.seasons);
        const keys = Object.keys(details.seasons);
        if (keys.length > 0) setActiveSeason(keys[0]);
      } catch {
        setSeasonsMap({});
      } finally {
        setLoadingEpisodes(false);
      }
    }
  };

  // PIN Lock Gate
  if (!isUnlocked) {
    const digits = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];
    return (
      <div className="mx-auto flex min-h-[calc(100vh-5rem)] max-w-md flex-col items-center justify-center px-4 py-10">
        <div className="w-full rounded-2xl border border-white/15 bg-[#0E1422] p-7 text-center shadow-2xl">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-500/15 text-rose-400">
            <Lock className="h-7 w-7" />
          </div>

          <h1 className="mt-4 font-display text-2xl font-bold text-white">
            18+ Adult Section Locked
          </h1>
          <p className="mt-2 text-xs leading-relaxed text-slate-400">
            Protected with a 4-digit PIN to prevent under-18 access. Enter your PIN to unlock.
          </p>

          {/* 4-Dot Masked PIN Indicator */}
          <div
            className="mt-6 flex items-center justify-center gap-4"
            aria-label="PIN entry progress"
          >
            {[0, 1, 2, 3].map((idx) => {
              const filled = idx < pinEntry.length;
              return (
                <div
                  key={idx}
                  className={`flex h-12 w-12 items-center justify-center rounded-xl border text-lg font-bold transition-colors ${
                    filled
                      ? 'border-blue-500 bg-blue-600/20 text-white'
                      : 'border-white/15 bg-[#090D16] text-slate-600'
                  }`}
                >
                  {filled ? '•' : ''}
                </div>
              );
            })}
          </div>

          {pinError ? (
            <p className="mt-3 text-xs font-medium text-rose-400">{pinError}</p>
          ) : (
            <p className="mt-3 text-[11px] text-slate-500">
              {settings.parentalPin === '0000'
                ? 'Default PIN is 0000 — you can set a private PIN once unlocked.'
                : 'Use keypad or keyboard digits to enter PIN.'}
            </p>
          )}

          {/* Numeric Keypad */}
          <div className="mt-6 grid grid-cols-3 gap-2.5">
            {digits.map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => {
                  setPinError(null);
                  setPinEntry((prev) => (prev.length < 4 ? prev + d : prev));
                }}
                className="rounded-xl border border-white/10 bg-[#090D16] py-3.5 font-mono text-lg font-semibold text-white transition-colors hover:border-blue-500/50 hover:bg-[#141D32]"
              >
                {d}
              </button>
            ))}

            <button
              type="button"
              onClick={() => {
                setPinError(null);
                setPinEntry('');
              }}
              className="rounded-xl border border-white/10 bg-[#090D16] py-3.5 text-xs font-semibold text-slate-400 transition-colors hover:bg-white/5 hover:text-white"
            >
              Clear
            </button>

            <button
              type="button"
              onClick={() => {
                setPinError(null);
                setPinEntry((prev) => (prev.length < 4 ? prev + '0' : prev));
              }}
              className="rounded-xl border border-white/10 bg-[#090D16] py-3.5 font-mono text-lg font-semibold text-white transition-colors hover:border-blue-500/50 hover:bg-[#141D32]"
            >
              0
            </button>

            <button
              type="button"
              onClick={() => setPinEntry((prev) => prev.slice(0, -1))}
              aria-label="Backspace"
              className="flex items-center justify-center rounded-xl border border-white/10 bg-[#090D16] py-3.5 text-slate-400 transition-colors hover:bg-white/5 hover:text-white"
            >
              <Delete className="h-5 w-5" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  const totalAdultItems = adultLive.length + adultMovies.length + adultSeries.length;
  const seasonKeys = Object.keys(seasonsMap).sort((a, b) => Number(a) - Number(b));
  const currentEpisodes = seasonsMap[activeSeason] || [];

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-7 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="flex items-center gap-2 text-sm font-medium text-rose-400">
            <ShieldCheck className="h-4 w-4" />
            <span>18+ PIN-Protected Zone</span>
          </div>
          <h1 className="mt-1 font-display text-3xl font-bold text-white">
            Adult Section (18+)
          </h1>
          <p className="mt-1 text-sm text-slate-400 tabular-nums">
            {adultLive.length} Live Channels · {adultMovies.length} Movies · {adultSeries.length} Series
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => {
              setShowPinEditor((p) => !p);
              setPinSaveMsg(null);
            }}
            className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-[#101625] px-4 py-2 text-xs font-semibold text-slate-200 hover:bg-[#172038] whitespace-nowrap"
          >
            <KeyRound className="h-4 w-4 text-blue-400" />
            <span>Change PIN</span>
          </button>

          <button
            type="button"
            onClick={onLockSection}
            className="inline-flex items-center gap-2 rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-500 whitespace-nowrap"
          >
            <Lock className="h-4 w-4" />
            <span>Lock 18+ Section</span>
          </button>
        </div>
      </div>

      {/* Inline Change PIN Editor */}
      {showPinEditor && (
        <form
          onSubmit={handleChangePinSubmit}
          className="mb-6 flex flex-col gap-3 rounded-xl border border-white/15 bg-[#0E1422] p-4 sm:flex-row sm:items-end"
        >
          <div>
            <label className="block text-xs font-medium text-slate-300">
              Current PIN
            </label>
            <input
              type="password"
              inputMode="numeric"
              maxLength={4}
              value={currentPinInput}
              onChange={(e) => setCurrentPinInput(e.target.value.replace(/\D/g, ''))}
              placeholder="••••"
              className="mt-1 w-28 rounded-lg border border-white/15 bg-[#090D16] px-3 py-2 text-center font-mono text-sm text-white focus:border-blue-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-300">
              New 4-Digit PIN
            </label>
            <input
              type="password"
              inputMode="numeric"
              maxLength={4}
              value={newPinInput}
              onChange={(e) => setNewPinInput(e.target.value.replace(/\D/g, ''))}
              placeholder="••••"
              className="mt-1 w-28 rounded-lg border border-white/15 bg-[#090D16] px-3 py-2 text-center font-mono text-sm text-white focus:border-blue-500 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500 whitespace-nowrap"
          >
            Save New PIN
          </button>
          {pinSaveMsg && (
            <span className="text-xs font-medium text-blue-300 sm:pb-2">
              {pinSaveMsg}
            </span>
          )}
        </form>
      )}

      {!playlist || !library ? (
        <div className="rounded-2xl border border-white/10 bg-[#0E1422] px-6 py-16 text-center">
          <Lock className="mx-auto h-10 w-10 text-slate-500" />
          <h2 className="mt-3 font-display text-lg font-semibold text-white">
            No Active Playlist Loaded
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Connect an Xtream Codes account or M3U playlist to browse 18+ categories here.
          </p>
          <button
            type="button"
            onClick={onOpenPlaylists}
            className="mt-5 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-500"
          >
            Configure Playlist
          </button>
        </div>
      ) : totalAdultItems === 0 ? (
        <div className="rounded-2xl border border-white/10 bg-[#0E1422] px-6 py-16 text-center">
          <ShieldCheck className="mx-auto h-10 w-10 text-slate-500" />
          <h2 className="mt-3 font-display text-lg font-semibold text-white">
            No Adult (18+) Categories in Active Playlist
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Your currently selected playlist does not contain any channels, movies, or series tagged as 18+, XXX, or Adult.
          </p>
        </div>
      ) : (
        <>
          {/* Filter Controls */}
          <div className="mb-6 flex flex-col gap-3 rounded-xl border border-white/10 bg-[#0E1422] p-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setTab('live');
                  setSelectedCat('all');
                }}
                className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
                  tab === 'live'
                    ? 'bg-blue-600 text-white'
                    : 'bg-[#090D16] text-slate-300 hover:bg-white/5'
                }`}
              >
                <Tv className="h-3.5 w-3.5" />
                <span>Live TV ({adultLive.length})</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setTab('movies');
                  setSelectedCat('all');
                }}
                className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
                  tab === 'movies'
                    ? 'bg-blue-600 text-white'
                    : 'bg-[#090D16] text-slate-300 hover:bg-white/5'
                }`}
              >
                <Film className="h-3.5 w-3.5" />
                <span>Movies ({adultMovies.length})</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setTab('series');
                  setSelectedCat('all');
                }}
                className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
                  tab === 'series'
                    ? 'bg-blue-600 text-white'
                    : 'bg-[#090D16] text-slate-300 hover:bg-white/5'
                }`}
              >
                <Clapperboard className="h-3.5 w-3.5" />
                <span>Series ({adultSeries.length})</span>
              </button>
            </div>

            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
              <div className="relative min-w-[200px]">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search 18+..."
                  className="w-full rounded-lg border border-white/10 bg-[#090D16] py-2 pl-9 pr-3 text-xs text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
                />
              </div>

              {categoriesForTab.length > 1 && (
                <select
                  value={selectedCat}
                  onChange={(e) => setSelectedCat(e.target.value)}
                  aria-label="Filter 18+ category"
                  className="rounded-lg border border-white/10 bg-[#090D16] px-3 py-2 text-xs font-medium text-white focus:border-blue-500 focus:outline-none"
                >
                  <option value="all">All 18+ Categories</option>
                  {categoriesForTab.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.count})
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>

          {/* Live Channels Grid */}
          {tab === 'live' && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {filteredLive.map((ch) => {
                const isFav = favorites.includes(ch.id);
                return (
                  <div
                    key={ch.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#0E1422] p-3.5 transition-colors hover:border-blue-500/40"
                  >
                    <button
                      type="button"
                      onClick={() => onPlayChannel(ch, true, filteredLive)}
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
                        <div className="truncate text-xs text-slate-400">{ch.categoryName}</div>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleFavorite(ch.id)}
                      aria-label={isFav ? 'Remove favorite' : 'Add favorite'}
                      className={`rounded-lg p-2 ${
                        isFav ? 'text-amber-400' : 'text-slate-500 hover:text-slate-200'
                      }`}
                    >
                      <Heart className={`h-4 w-4 ${isFav ? 'fill-amber-400' : ''}`} />
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {/* Movies Grid */}
          {tab === 'movies' && (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5">
              {filteredMovies.map((movie) => (
                <button
                  key={movie.id}
                  type="button"
                  onClick={() => onPlayMovie(movie)}
                  className="group flex flex-col overflow-hidden rounded-xl border border-white/10 bg-[#0E1422] text-left transition-transform duration-150 hover:-translate-y-0.5 hover:border-blue-500/60"
                >
                  <div className="relative aspect-[2/3] w-full overflow-hidden bg-[#151E33]">
                    <MediaArtwork
                      src={movie.poster}
                      alt={movie.name}
                      variant="poster"
                      className="h-full w-full object-cover"
                    />
                    <div className="absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 transition-opacity group-hover:opacity-100">
                      <Play className="h-8 w-8 fill-white text-white" />
                    </div>
                  </div>
                  <div className="p-3">
                    <div className="line-clamp-1 text-sm font-medium text-white">
                      {movie.name}
                    </div>
                    <div className="mt-1 truncate text-xs text-slate-400">
                      {movie.categoryName}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}

          {/* Series Grid */}
          {tab === 'series' && (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5">
              {filteredSeries.map((show) => (
                <button
                  key={show.id}
                  type="button"
                  onClick={() => openSeriesDetail(show)}
                  className="group flex flex-col overflow-hidden rounded-xl border border-white/10 bg-[#0E1422] text-left transition-transform duration-150 hover:-translate-y-0.5 hover:border-blue-500/60"
                >
                  <div className="relative aspect-[2/3] w-full overflow-hidden bg-[#151E33]">
                    <MediaArtwork
                      src={show.cover}
                      alt={show.name}
                      variant="poster"
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="p-3">
                    <div className="line-clamp-1 text-sm font-medium text-white">
                      {show.name}
                    </div>
                    <div className="mt-1 truncate text-xs text-slate-400">
                      {show.categoryName}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </>
      )}

      {/* Series Episodes Modal */}
      {activeShow && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="relative flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-white/15 bg-[#0F1524] shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
              <h2 className="truncate pr-4 font-display text-xl font-bold text-white">
                {activeShow.name}
              </h2>
              <button
                type="button"
                onClick={() => setActiveShow(null)}
                className="rounded-lg border border-white/10 p-2 text-slate-300 hover:text-white"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-6">
              {loadingEpisodes ? (
                <div className="flex items-center justify-center py-12 text-sm text-slate-400">
                  <RefreshCw className="mr-2 h-4 w-4 animate-spin text-blue-400" />
                  <span>Loading episodes...</span>
                </div>
              ) : seasonKeys.length === 0 ? (
                <p className="py-8 text-center text-sm text-slate-400">
                  No episodes found for this series.
                </p>
              ) : (
                <>
                  <div className="mb-4 flex flex-wrap gap-2">
                    {seasonKeys.map((seasonNum) => (
                      <button
                        key={seasonNum}
                        type="button"
                        onClick={() => setActiveSeason(seasonNum)}
                        className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold ${
                          activeSeason === seasonNum
                            ? 'bg-blue-600 text-white'
                            : 'border border-white/10 bg-[#090D16] text-slate-300'
                        }`}
                      >
                        Season {seasonNum}
                      </button>
                    ))}
                  </div>
                  <div className="space-y-2">
                    {currentEpisodes.map((ep) => (
                      <button
                        key={ep.id}
                        type="button"
                        onClick={() => {
                          const target = activeShow;
                          setActiveShow(null);
                          onPlayEpisode(target, ep, currentEpisodes);
                        }}
                        className="flex w-full items-center justify-between gap-4 rounded-xl border border-white/10 bg-[#090D16] px-4 py-3 text-left hover:border-blue-500/50"
                      >
                        <span className="truncate text-sm font-medium text-white">
                          S{String(ep.seasonNum).padStart(2, '0')}E
                          {String(ep.episodeNum).padStart(2, '0')} · {ep.title}
                        </span>
                        <Play className="h-4 w-4 shrink-0 fill-blue-400 text-blue-400" />
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
