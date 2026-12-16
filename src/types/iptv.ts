export type PlaylistSourceType = 'xtream' | 'm3u' | 'demo';

export type AppSection =
  | 'home'
  | 'live'
  | 'sports'
  | 'movies'
  | 'series'
  | 'classics'
  | 'uk-players'
  | 'british-comedy'
  | 'music'
  | 'games'
  | 'subtitles'
  | 'adult'
  | 'playlists'
  | 'favorites'
  | 'settings'
  | 'app-builder';

export interface XtreamUserInfo {
  username: string;
  status: string;
  expDate: string | null;
  isTrial: boolean;
  activeCons: number;
  maxConnections: number;
  createdAt: string | null;
}

export interface PlaylistAccount {
  id: string;
  name: string;
  type: PlaylistSourceType;
  serverUrl?: string;
  username?: string;
  password?: string;
  m3uUrl?: string;
  epgUrl?: string;
  userInfo?: XtreamUserInfo;
  addedAt: number;
  lastSyncedAt: number;
  counts: {
    live: number;
    movies: number;
    series: number;
  };
}

export interface CategoryItem {
  id: string;
  name: string;
  type: 'live' | 'movie' | 'series';
  count: number;
  isAdult?: boolean;
}

export interface LiveChannel {
  id: string;
  num: number;
  name: string;
  streamUrl: string;
  tsFallbackUrl?: string;
  logo?: string;
  categoryId: string;
  categoryName: string;
  epgChannelId?: string;
  isAdult?: boolean;
}

export interface VodMovie {
  id: string;
  name: string;
  streamUrl: string;
  poster?: string;
  categoryId: string;
  categoryName: string;
  rating?: string;
  year?: string;
  plot?: string;
  cast?: string;
  director?: string;
  genre?: string;
  duration?: string;
  youtubeTrailer?: string;
  containerExtension?: string;
  isAdult?: boolean;
}

export interface SeriesEpisode {
  id: string;
  episodeNum: number;
  seasonNum: number;
  title: string;
  streamUrl: string;
  duration?: string;
  plot?: string;
  poster?: string;
  containerExtension?: string;
}

export interface SeriesShow {
  id: string;
  name: string;
  cover?: string;
  categoryId: string;
  categoryName: string;
  rating?: string;
  year?: string;
  plot?: string;
  genre?: string;
  cast?: string;
  youtubeTrailer?: string;
  seasons?: Record<string, SeriesEpisode[]>;
  isAdult?: boolean;
}

export interface EpgListing {
  id: string;
  title: string;
  description: string;
  start: string;
  end: string;
  startTimestamp: number;
  stopTimestamp: number;
}

export interface PlaylistLibraryData {
  playlistId: string;
  epgUrl?: string;
  liveCategories: CategoryItem[];
  liveChannels: LiveChannel[];
  movieCategories: CategoryItem[];
  movies: VodMovie[];
  seriesCategories: CategoryItem[];
  series: SeriesShow[];
}

export interface PlayerSettings {
  aspectRatio: 'contain' | 'cover' | 'fill';
  useStreamProxy: boolean;
  xtreamLiveFormat: 'm3u8' | 'ts';
  autoPlayNextEpisode: boolean;
  showAdultCategories: boolean;
  parentalPin: string;
  timeFormat: '12h' | '24h';
  preferredLanguage: string;
  preferredCountry: string;
  subtitleFontSize: 'small' | 'medium' | 'large';
}

export interface WatchHistoryItem {
  id: string;
  kind: 'live' | 'movie' | 'series';
  title: string;
  subtitle?: string;
  streamUrl: string;
  fallbackUrl?: string;
  artwork?: string;
  playlistId: string;
  watchedAt: number;
}

export interface ActiveMediaPlayback {
  id: string;
  kind: 'live' | 'movie' | 'series';
  title: string;
  subtitle?: string;
  streamUrl: string;
  fallbackUrl?: string;
  artwork?: string;
  channelList?: LiveChannel[];
  channelIndex?: number;
  onNextEpisode?: () => void;
}

export interface SportsBroadcastInfo {
  channel: string;
  country: string;
  source: 'live-feed' | 'rights-guide';
}

export interface SportsEventItem {
  id: string;
  sport: 'football' | 'boxing' | 'mma' | 'nfl' | 'nba' | 'nhl';
  league: string;
  title: string;
  homeTeam?: string;
  awayTeam?: string;
  homeScore?: string;
  awayScore?: string;
  status: 'live' | 'upcoming' | 'finished';
  statusText: string;
  startTimeIso: string;
  venue?: string;
  eventCountry?: string;
  broadcasts: SportsBroadcastInfo[];
}

export interface RetroGameCatalogItem {
  identifier: string;
  title: string;
  system: string;
  systemLabel: string;
  core: string;
  year?: string;
  downloads: number;
  thumbnail: string;
  collection: string;
}

export interface ResolvedRomPayload {
  identifier: string;
  title: string;
  core: string;
  systemLabel: string;
  fileName: string;
  fileSize: number;
  romUrl: string;
}

export interface PairedControllerInfo {
  controllerId: string;
  player: number;
  deviceName: string;
}

export interface SubtitleCue {
  id: number;
  startSec: number;
  endSec: number;
  text: string;
}

export interface SubtitleTrackOption {
  id: string;
  lang: string;
  langLabel: string;
  fileName: string;
  releaseFormat?: string;
  fps?: number;
  downloadUrl: string;
}

export interface ActiveSubtitleTrack {
  id: string;
  title: string;
  langLabel: string;
  fileName: string;
  cues: SubtitleCue[];
  offsetSec: number;
  fpsScale: number;
}



