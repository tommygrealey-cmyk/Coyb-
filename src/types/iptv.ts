export type PlaylistSourceType = 'xtream' | 'm3u' | 'demo';

export type AppSection =
  | 'home'
  | 'live'
  | 'movies'
  | 'series'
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
