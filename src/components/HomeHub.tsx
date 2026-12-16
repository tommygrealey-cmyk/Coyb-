import React, { useEffect, useState } from 'react';
import {
  Captions,
  ChevronRight,
  Clapperboard,
  Download,
  Film,
  Gamepad2,
  Globe,
  Heart,
  Layers,
  ListVideo,
  Lock,
  Music,
  Play,
  RefreshCw,
  Settings,
  Trophy,
  Tv,
} from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import {
  AppSection,
  PlayerSettings,
  PlaylistAccount,
  WatchHistoryItem,
} from '../types/iptv';
import { SUPPORTED_LANGUAGES } from '../utils/languageFilter';
import { isAdultLabel } from '../utils/xtreamClient';
import { CountrySelect } from './CountrySelect';
import { MediaArtwork } from './MediaArtwork';
import hubBackdropImg from '../assets/images/coyb_hub_backdrop_1797039297783.jpg';
import liveTvStudioImg from '../assets/images/live_tv_studio_hero_1797231870194.jpg';
import sportsStadiumImg from '../assets/images/sports_stadium_hero_1797231868806.jpg';
import boxingArenaImg from '../assets/images/boxing_arena_hero_1797231871301.jpg';
import moviesCinemaImg from '../assets/images/movies_cinema_hero_1797231869450.jpg';
import seriesDramaImg from '../assets/images/series_drama_hero_1797231889196.jpg';
import actionCinemaImg from '../assets/images/action_cinema_hero_1797231890971.jpg';
import classicsHeroImg from '../assets/images/classics_80s_90s_hero_1797232261118.jpg';
import britishHeroImg from '../assets/images/british_comedy_hero_1797238528327.jpg';
import ukPlayersHeroImg from '../assets/images/uk_players_hero_1797238850538.jpg';

interface HomeHubProps {
  activePlaylist: PlaylistAccount | null;
  playlists: PlaylistAccount[];
  favoritesCount: number;
  history: WatchHistoryItem[];
  settings: PlayerSettings;
  adultUnlocked: boolean;
  isSyncing: boolean;
  onNavigate: (section: AppSection) => void;
  onSelectPlaylist: (id: string) => void;
  onRefreshActive: () => void;
  onLoadDemo: () => void;
  onResumeHistory: (item: WatchHistoryItem) => void;
  onChangeLanguage: (languageCode: string) => void;
  onChangeCountry: (countryCode: string) => void;
}

export const HomeHub: React.FC<HomeHubProps> = ({
  activePlaylist,
  playlists,
  favoritesCount,
  history,
  settings,
  adultUnlocked,
  isSyncing,
  onNavigate,
  onSelectPlaylist,
  onRefreshActive,
  onLoadDemo,
  onResumeHistory,
  onChangeLanguage,
  onChangeCountry,
}) => {
  const [now, setNow] = useState(() => new Date());
  const { isInstallable, isInstalled, install } = usePWAInstall();

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 15000);
    return () => clearInterval(timer);
  }, []);

  const formattedTime = now.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: settings.timeFormat === '12h',
  });
  const formattedDate = now.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });

  const liveCount = activePlaylist?.counts.live ?? 0;
  const movieCount = activePlaylist?.counts.movies ?? 0;
  const seriesCount = activePlaylist?.counts.series ?? 0;

  return (
    <div className="relative min-h-[calc(100vh-4rem)] overflow-x-hidden">
      {/* Subtle architectural screening-room backdrop */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[440px] overflow-hidden">
        <img
          src={hubBackdropImg}
          alt="Screening room ambience"
          className="h-full w-full object-cover opacity-35"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#090D16]/60 via-[#090D16]/85 to-[#090D16]" />
      </div>

      <div className="relative mx-auto max-w-[1440px] px-4 py-8 sm:px-6 lg:px-8">
        {/* Hub Status & Account Header */}
        <div className="mb-8 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-sm font-medium text-blue-400">
              {activePlaylist ? 'Active Playlist' : 'No Playlist Connected'}
            </p>
            <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl text-balance">
              {activePlaylist ? activePlaylist.name : 'Welcome to Coyb IPTV'}
            </h1>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-slate-400">
              {activePlaylist ? (
                <>
                  <span>
                    {activePlaylist.type === 'xtream'
                      ? 'Xtream Codes API'
                      : activePlaylist.type === 'm3u'
                        ? 'M3U Playlist'
                        : 'Public Open Streams'}
                  </span>
                  {activePlaylist.userInfo?.expDate && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">
                        Expires {activePlaylist.userInfo.expDate}
                      </span>
                    </>
                  )}
                  {activePlaylist.userInfo && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">
                        {activePlaylist.userInfo.activeCons}/{activePlaylist.userInfo.maxConnections} Connections
                      </span>
                    </>
                  )}
                </>
              ) : (
                <span>
                  Connect your Xtream Codes login or M3U playlist URL to stream Live TV, Movies, and Series.
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 sm:gap-4">
            <CountrySelect
              value={settings.preferredCountry}
              onChange={onChangeCountry}
              ariaLabel="Select country to watch"
            />

            <label className="flex items-center gap-2 rounded-lg border border-white/15 bg-[#12192B] px-3 py-2 text-sm text-slate-200 focus-within:border-blue-500">
              <Globe className="h-4 w-4 text-blue-400 shrink-0" />
              <span className="sr-only">Filter content language</span>
              <select
                value={settings.preferredLanguage}
                onChange={(e) => onChangeLanguage(e.target.value)}
                aria-label="Filter content language"
                className="bg-transparent text-sm font-medium text-white focus:outline-none"
              >
                {SUPPORTED_LANGUAGES.map((lang) => (
                  <option key={lang.code} value={lang.code} className="bg-[#12192B] text-white">
                    {lang.code === 'all' ? 'All Languages' : lang.label}
                  </option>
                ))}
              </select>
            </label>

            {playlists.length > 1 && (
              <label className="flex items-center gap-2 text-sm text-slate-300">
                <span className="sr-only">Switch Playlist</span>
                <select
                  value={activePlaylist?.id || ''}
                  onChange={(e) => onSelectPlaylist(e.target.value)}
                  className="rounded-lg border border-white/15 bg-[#12192B] px-3 py-2 text-sm text-white focus:border-blue-500 focus:outline-none"
                >
                  {playlists.map((pl) => (
                    <option key={pl.id} value={pl.id}>
                      {pl.name}
                    </option>
                  ))}
                </select>
              </label>
            )}

            {!isInstalled && isInstallable && (
              <button
                type="button"
                onClick={install}
                className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-500 whitespace-nowrap shrink-0"
              >
                <Download className="h-4 w-4" />
                <span>Install App</span>
              </button>
            )}

            {activePlaylist && activePlaylist.type !== 'demo' && (
              <button
                type="button"
                onClick={onRefreshActive}
                disabled={isSyncing}
                className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-[#12192B] px-4 py-2 text-sm font-medium text-slate-200 transition-colors hover:bg-[#19223B] disabled:opacity-50 whitespace-nowrap shrink-0"
              >
                <RefreshCw className={`h-4 w-4 ${isSyncing ? 'animate-spin' : ''}`} />
                <span>{isSyncing ? 'Syncing...' : 'Sync Playlist'}</span>
              </button>
            )}

            <div className="border-l border-white/10 pl-4 text-right">
              <div className="font-mono text-lg font-semibold text-white tabular-nums">
                {formattedTime}
              </div>
              <div className="text-xs text-slate-400">{formattedDate}</div>
            </div>
          </div>
        </div>

        {/* Empty Onboarding Banner when no playlist exists */}
        {!activePlaylist && (
          <div className="mb-8 flex flex-col gap-4 rounded-xl border border-blue-500/30 bg-[#10192D]/90 p-6 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-display text-lg font-semibold text-white">
                Get Started in Seconds
              </h2>
              <p className="mt-1 text-sm text-slate-300 max-w-2xl">
                Add your Xtream Codes server credentials or paste an M3U URL, or load open public broadcast streams to test the player immediately.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => onNavigate('playlists')}
                className="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-500 whitespace-nowrap shrink-0"
              >
                Enter Xtream or M3U
              </button>
              <button
                type="button"
                onClick={onLoadDemo}
                className="rounded-lg border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-medium text-slate-200 transition-colors hover:bg-white/10 whitespace-nowrap shrink-0"
              >
                Load Public Demo Streams
              </button>
            </div>
          </div>
        )}

        {/* BBC iPlayer & ITVX, 80s/90s Classics, Sports & Cinema Visual Spotlight */}
        <section aria-label="Featured sports, British TV and movies" className="mb-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <button
              type="button"
              onClick={() => onNavigate('uk-players')}
              className="group relative flex h-44 items-end overflow-hidden rounded-2xl border border-pink-500/40 bg-[#0D1322] p-5 text-left transition-all duration-150 hover:-translate-y-0.5 hover:border-pink-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-500 shadow-lg shadow-pink-950/20"
            >
              <img
                src={ukPlayersHeroImg}
                alt="BBC iPlayer and ITVX television lounge"
                className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-60 transition-transform duration-300 group-hover:scale-105 group-hover:opacity-75"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#090D16]/95 via-[#090D16]/75 to-transparent" />
              <div className="relative z-10 flex w-full items-end justify-between gap-4">
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wider text-pink-300">
                    🇬🇧 On Demand &amp; Live UK TV
                  </div>
                  <h2 className="mt-1 font-display text-lg font-bold text-white">
                    BBC iPlayer &amp; ITVX
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-300 line-clamp-1">
                    Peaky Blinders, Broadchurch, Happy Valley
                  </p>
                </div>
                <ChevronRight className="h-5 w-5 shrink-0 text-pink-300 transition-transform group-hover:translate-x-1" />
              </div>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('classics')}
              className="group relative flex h-44 items-end overflow-hidden rounded-2xl border border-fuchsia-500/40 bg-[#0D1322] p-5 text-left transition-all duration-150 hover:-translate-y-0.5 hover:border-fuchsia-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fuchsia-500 shadow-lg shadow-fuchsia-950/20"
            >
              <img
                src={classicsHeroImg}
                alt="Classic 80s and 90s vintage cinema marquee"
                className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-60 transition-transform duration-300 group-hover:scale-105 group-hover:opacity-75"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#090D16]/95 via-[#090D16]/75 to-transparent" />
              <div className="relative z-10 flex w-full items-end justify-between gap-4">
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wider text-fuchsia-300">
                    Vault · 28+ Legendary Films
                  </div>
                  <h2 className="mt-1 font-display text-lg font-bold text-white">
                    80s &amp; 90s Classics
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-300 line-clamp-1">
                    Terminator, Matrix, Pulp Fiction
                  </p>
                </div>
                <ChevronRight className="h-5 w-5 shrink-0 text-fuchsia-300 transition-transform group-hover:translate-x-1" />
              </div>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('sports')}
              className="group relative flex h-44 items-end overflow-hidden rounded-2xl border border-white/10 bg-[#0D1322] p-5 text-left transition-all duration-150 hover:-translate-y-0.5 hover:border-amber-400/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              <img
                src={boxingArenaImg}
                alt="Championship boxing arena"
                className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-55 transition-transform duration-300 group-hover:scale-105 group-hover:opacity-70"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#090D16]/95 via-[#090D16]/70 to-transparent" />
              <div className="relative z-10 flex w-full items-end justify-between gap-4">
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wider text-amber-300">
                    Football · Boxing · UFC
                  </div>
                  <h2 className="mt-1 font-display text-lg font-bold text-white">
                    Live Sports &amp; Fight Night
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-300 line-clamp-1">
                    Upcoming fixtures &amp; channels
                  </p>
                </div>
                <ChevronRight className="h-5 w-5 shrink-0 text-amber-300 transition-transform group-hover:translate-x-1" />
              </div>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('movies')}
              className="group relative flex h-44 items-end overflow-hidden rounded-2xl border border-white/10 bg-[#0D1322] p-5 text-left transition-all duration-150 hover:-translate-y-0.5 hover:border-blue-400/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              <img
                src={actionCinemaImg}
                alt="Action cinema skyline"
                className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-55 transition-transform duration-300 group-hover:scale-105 group-hover:opacity-70"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#090D16]/95 via-[#090D16]/70 to-transparent" />
              <div className="relative z-10 flex w-full items-end justify-between gap-4">
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wider text-blue-300">
                    Box Office · Trailers
                  </div>
                  <h2 className="mt-1 font-display text-lg font-bold text-white">
                    Cinema Movies
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-300 line-clamp-1">
                    Movies &amp; instant trailers
                  </p>
                </div>
                <ChevronRight className="h-5 w-5 shrink-0 text-blue-300 transition-transform group-hover:translate-x-1" />
              </div>
            </button>
          </div>
        </section>

        {/* IBO Pro Signature Portal Primary Tiles */}
        <section aria-label="Media portals">
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {/* Live TV Tile */}
            <button
              type="button"
              onClick={() => onNavigate('live')}
              className="group relative flex min-h-[190px] flex-col justify-between overflow-hidden rounded-2xl border border-white/10 bg-[#0D1322] p-6 text-left transition-all duration-150 hover:-translate-y-0.5 hover:border-blue-500/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              <img
                src={liveTvStudioImg}
                alt="Live TV broadcast control studio"
                className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-35 transition-transform duration-300 group-hover:scale-105 group-hover:opacity-50"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#090E1B] via-[#0D1322]/80 to-[#0D1322]/45" />
              <div className="relative z-10 flex items-start justify-between">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-600/25 text-blue-300 backdrop-blur-sm">
                  <Tv className="h-6 w-6" />
                </div>
                <span className="font-mono text-2xl font-semibold text-white tabular-nums">
                  {liveCount.toLocaleString()}
                </span>
              </div>
              <div className="relative z-10 mt-7 flex items-end justify-between">
                <div>
                  <h2 className="font-display text-2xl font-bold text-white">Live TV</h2>
                  <p className="mt-1 text-sm text-slate-300">
                    Channels, UK/US hubs &amp; live EPG
                  </p>
                </div>
                <ChevronRight className="h-5 w-5 text-slate-400 transition-transform group-hover:translate-x-1 group-hover:text-blue-400" />
              </div>
            </button>

            {/* Live Sports Tile */}
            <button
              type="button"
              onClick={() => onNavigate('sports')}
              className="group relative flex min-h-[190px] flex-col justify-between overflow-hidden rounded-2xl border border-white/10 bg-[#0D1322] p-6 text-left transition-all duration-150 hover:-translate-y-0.5 hover:border-blue-500/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              <img
                src={sportsStadiumImg}
                alt="Floodlit football stadium at night"
                className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-45 transition-transform duration-300 group-hover:scale-105 group-hover:opacity-60"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#090E1B] via-[#0D1322]/75 to-[#0D1322]/40" />
              <div className="relative z-10 flex items-start justify-between">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-500/25 text-amber-300 backdrop-blur-sm">
                  <Trophy className="h-6 w-6" />
                </div>
                <span className="font-mono text-sm font-semibold text-amber-300">
                  TV Guide
                </span>
              </div>
              <div className="relative z-10 mt-7 flex items-end justify-between">
                <div>
                  <h2 className="font-display text-2xl font-bold text-white">Live Sports</h2>
                  <p className="mt-1 text-sm text-slate-300">
                    Football, Boxing &amp; channels
                  </p>
                </div>
                <ChevronRight className="h-5 w-5 text-slate-400 transition-transform group-hover:translate-x-1 group-hover:text-blue-400" />
              </div>
            </button>

            {/* Movies Tile */}
            <button
              type="button"
              onClick={() => onNavigate('movies')}
              className="group relative flex min-h-[190px] flex-col justify-between overflow-hidden rounded-2xl border border-white/10 bg-[#0D1322] p-6 text-left transition-all duration-150 hover:-translate-y-0.5 hover:border-blue-500/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              <img
                src={moviesCinemaImg}
                alt="Luxury cinema screening theater"
                className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-45 transition-transform duration-300 group-hover:scale-105 group-hover:opacity-60"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#090E1B] via-[#0D1322]/75 to-[#0D1322]/40" />
              <div className="relative z-10 flex items-start justify-between">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-500/25 text-indigo-300 backdrop-blur-sm">
                  <Film className="h-6 w-6" />
                </div>
                <span className="font-mono text-2xl font-semibold text-white tabular-nums">
                  {movieCount.toLocaleString()}
                </span>
              </div>
              <div className="relative z-10 mt-7 flex items-end justify-between">
                <div>
                  <h2 className="font-display text-2xl font-bold text-white">Movies</h2>
                  <p className="mt-1 text-sm text-slate-300">
                    Cinema VOD &amp; trailers
                  </p>
                </div>
                <ChevronRight className="h-5 w-5 text-slate-400 transition-transform group-hover:translate-x-1 group-hover:text-blue-400" />
              </div>
            </button>

            {/* Series Tile */}
            <button
              type="button"
              onClick={() => onNavigate('series')}
              className="group relative flex min-h-[190px] flex-col justify-between overflow-hidden rounded-2xl border border-white/10 bg-[#0D1322] p-6 text-left transition-all duration-150 hover:-translate-y-0.5 hover:border-blue-500/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              <img
                src={seriesDramaImg}
                alt="Television series soundstage production"
                className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-40 transition-transform duration-300 group-hover:scale-105 group-hover:opacity-55"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#090E1B] via-[#0D1322]/80 to-[#0D1322]/45" />
              <div className="relative z-10 flex items-start justify-between">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-sky-500/25 text-sky-300 backdrop-blur-sm">
                  <Clapperboard className="h-6 w-6" />
                </div>
                <span className="font-mono text-2xl font-semibold text-white tabular-nums">
                  {seriesCount.toLocaleString()}
                </span>
              </div>
              <div className="relative z-10 mt-7 flex items-end justify-between">
                <div>
                  <h2 className="font-display text-2xl font-bold text-white">Series</h2>
                  <p className="mt-1 text-sm text-slate-300">
                    Seasons, episodes &amp; trailers
                  </p>
                </div>
                <ChevronRight className="h-5 w-5 text-slate-400 transition-transform group-hover:translate-x-1 group-hover:text-blue-400" />
              </div>
            </button>

            {/* Music Tile */}
            <button
              type="button"
              onClick={() => onNavigate('music')}
              className="group relative flex min-h-[190px] flex-col justify-between overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-[#14253B] via-[#101B2E] to-[#0D1322] p-6 text-left transition-all duration-150 hover:-translate-y-0.5 hover:border-blue-500/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              <div className="flex items-start justify-between">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-300">
                  <Music className="h-6 w-6" />
                </div>
                <span className="font-mono text-lg font-semibold text-emerald-300">
                  4 Apps
                </span>
              </div>
              <div className="mt-7 flex items-end justify-between">
                <div>
                  <h2 className="font-display text-2xl font-bold text-white">Music</h2>
                  <p className="mt-1 text-sm text-slate-400">
                    Spotify, YouTube, Mixcloud &amp; SoundCloud
                  </p>
                </div>
                <ChevronRight className="h-5 w-5 text-slate-500 transition-transform group-hover:translate-x-1 group-hover:text-blue-400" />
              </div>
            </button>

            {/* Retro Games Emulator Tile */}
            <button
              type="button"
              onClick={() => onNavigate('games')}
              className="group relative flex min-h-[190px] flex-col justify-between overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-[#191E3E] via-[#111830] to-[#0D1322] p-6 text-left transition-all duration-150 hover:-translate-y-0.5 hover:border-blue-500/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              <div className="flex items-start justify-between">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-violet-500/20 text-violet-300">
                  <Gamepad2 className="h-6 w-6" />
                </div>
                <span className="font-mono text-lg font-semibold text-violet-300 tabular-nums">
                  22,000+
                </span>
              </div>
              <div className="mt-7 flex items-end justify-between">
                <div>
                  <h2 className="font-display text-2xl font-bold text-white">Retro Games</h2>
                  <p className="mt-1 text-sm text-slate-400">
                    Emulator &amp; QR phone gamepad
                  </p>
                </div>
                <ChevronRight className="h-5 w-5 text-slate-500 transition-transform group-hover:translate-x-1 group-hover:text-blue-400" />
              </div>
            </button>
          </div>
        </section>

        {/* Secondary IBO Pro Utility Row */}
        <section aria-label="Account and player tools" className="mt-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <button
              type="button"
              onClick={() => onNavigate('subtitles')}
              className="group flex items-center justify-between rounded-xl border border-white/10 bg-[#101625] px-5 py-4 text-left transition-colors hover:border-blue-500/50 hover:bg-[#141C30]"
            >
              <div className="flex items-center gap-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-cyan-500/15 text-cyan-300">
                  <Captions className="h-5 w-5" />
                </div>
                <div>
                  <div className="font-display text-base font-semibold text-white">
                    Subtitles &amp; Sync
                  </div>
                  <div className="text-xs text-slate-400">
                    Online tracks &amp; talking sync
                  </div>
                </div>
              </div>
              <ChevronRight className="h-4 w-4 text-slate-500 group-hover:text-white" />
            </button>

            <button
              type="button"
              onClick={() => onNavigate('favorites')}
              className="group flex items-center justify-between rounded-xl border border-white/10 bg-[#101625] px-5 py-4 text-left transition-colors hover:border-blue-500/50 hover:bg-[#141C30]"
            >
              <div className="flex items-center gap-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-500/15 text-amber-400">
                  <Heart className="h-5 w-5" />
                </div>
                <div>
                  <div className="font-display text-base font-semibold text-white">
                    Favorites &amp; History
                  </div>
                  <div className="text-xs text-slate-400 tabular-nums">
                    {favoritesCount} Starred · {history.length} Recent
                  </div>
                </div>
              </div>
              <ChevronRight className="h-4 w-4 text-slate-500 group-hover:text-white" />
            </button>

            <button
              type="button"
              onClick={() => onNavigate('adult')}
              className="group flex items-center justify-between rounded-xl border border-white/10 bg-[#101625] px-5 py-4 text-left transition-colors hover:border-rose-500/50 hover:bg-[#141C30]"
            >
              <div className="flex items-center gap-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-rose-500/15 text-rose-400">
                  <Lock className="h-5 w-5" />
                </div>
                <div>
                  <div className="font-display text-base font-semibold text-white">
                    Adult (18+)
                  </div>
                  <div className="text-xs text-slate-400">
                    {adultUnlocked ? 'Unlocked · Tap to view or lock' : 'PIN protected section'}
                  </div>
                </div>
              </div>
              <ChevronRight className="h-4 w-4 text-slate-500 group-hover:text-white" />
            </button>

            <button
              type="button"
              onClick={() => onNavigate('playlists')}
              className="group flex items-center justify-between rounded-xl border border-white/10 bg-[#101625] px-5 py-4 text-left transition-colors hover:border-blue-500/50 hover:bg-[#141C30]"
            >
              <div className="flex items-center gap-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-500/15 text-blue-400">
                  <Layers className="h-5 w-5" />
                </div>
                <div>
                  <div className="font-display text-base font-semibold text-white">
                    Manage Playlists
                  </div>
                  <div className="text-xs text-slate-400 tabular-nums">
                    {playlists.length} Saved {playlists.length === 1 ? 'Account' : 'Accounts'}
                  </div>
                </div>
              </div>
              <ChevronRight className="h-4 w-4 text-slate-500 group-hover:text-white" />
            </button>

            <button
              type="button"
              onClick={() => onNavigate('app-builder')}
              className="group flex items-center justify-between rounded-xl border border-white/10 bg-[#101625] px-5 py-4 text-left transition-colors hover:border-blue-500/50 hover:bg-[#141C30]"
            >
              <div className="flex items-center gap-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-500/15 text-indigo-300">
                  <Download className="h-5 w-5" />
                </div>
                <div>
                  <div className="font-display text-base font-semibold text-white">
                    App &amp; APK Builder
                  </div>
                  <div className="text-xs text-slate-400">
                    Install PWA or build Android APK
                  </div>
                </div>
              </div>
              <ChevronRight className="h-4 w-4 text-slate-500 group-hover:text-white" />
            </button>

            <button
              type="button"
              onClick={() => onNavigate('settings')}
              className="group flex items-center justify-between rounded-xl border border-white/10 bg-[#101625] px-5 py-4 text-left transition-colors hover:border-blue-500/50 hover:bg-[#141C30]"
            >
              <div className="flex items-center gap-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-700/40 text-slate-300">
                  <Settings className="h-5 w-5" />
                </div>
                <div>
                  <div className="font-display text-base font-semibold text-white">
                    Player Settings
                  </div>
                  <div className="text-xs text-slate-400">
                    Stream proxy, format &amp; parental PIN
                  </div>
                </div>
              </div>
              <ChevronRight className="h-4 w-4 text-slate-500 group-hover:text-white" />
            </button>
          </div>
        </section>

        {/* Continue Watching Section */}
        {(() => {
          const safeHistory =
            adultUnlocked || settings.showAdultCategories
              ? history
              : history.filter(
                  (h) => !isAdultLabel(h.title) && !isAdultLabel(h.subtitle || '')
                );
          if (safeHistory.length === 0) return null;
          return (
            <section className="mt-10">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-display text-lg font-semibold text-white">
                  Continue Watching
                </h2>
                <button
                  type="button"
                  onClick={() => onNavigate('favorites')}
                  className="text-sm font-medium text-blue-400 hover:text-blue-300"
                >
                  View All
                </button>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {safeHistory.slice(0, 4).map((item) => (
                  <button
                    key={`${item.id}-${item.watchedAt}`}
                    type="button"
                    onClick={() => onResumeHistory(item)}
                    className="group flex items-center gap-3 rounded-xl border border-white/10 bg-[#101625] p-3 text-left transition-colors hover:border-blue-500/50 hover:bg-[#151D31]"
                  >
                    <div className="relative h-14 w-20 shrink-0 overflow-hidden rounded-lg bg-[#161F33]">
                      <MediaArtwork
                        src={item.artwork}
                        alt={item.title}
                        variant="logo"
                        className="h-full w-full object-cover"
                      />
                      <div className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 transition-opacity group-hover:opacity-100">
                        <Play className="h-5 w-5 fill-white text-white" />
                      </div>
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-medium text-white">
                        {item.title}
                      </div>
                      <div className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-400">
                        <ListVideo className="h-3.5 w-3.5 shrink-0 text-blue-400" />
                        <span className="truncate capitalize">{item.kind}</span>
                        {item.subtitle && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="truncate">{item.subtitle}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </section>
          );
        })()}
      </div>
    </div>
  );
};
