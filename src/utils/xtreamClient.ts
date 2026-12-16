import {
  CategoryItem,
  EpgListing,
  LiveChannel,
  PlaylistLibraryData,
  SeriesEpisode,
  SeriesShow,
  VodMovie,
  XtreamUserInfo,
} from '../types/iptv';

export interface XtreamCredentials {
  serverUrl: string;
  username: string;
  password: string;
}

function normalizeServerBase(serverUrl: string): string {
  let clean = serverUrl.trim();
  if (!/^https?:\/\//i.test(clean)) {
    clean = `http://${clean}`;
  }
  return clean.replace(/\/+$/, '');
}

export function isAdultLabel(name: string): boolean {
  return /(?:^|[\s|:/[\]()_.,-])(adults?|xxx|18\+|\+18|porn|erotic|nsfw|x-rated|for\s+adults|brazzers|hustler|penthouse|dorcel|redlight|hentai)(?:$|[\s|:/[\]()_.,-])/i.test(
    name
  );
}

async function callXtreamApi<T>(
  creds: XtreamCredentials,
  action?: string,
  extraParams?: Record<string, string>
): Promise<T> {
  const res = await fetch('/api/proxy/xtream', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      serverUrl: normalizeServerBase(creds.serverUrl),
      username: creds.username.trim(),
      password: creds.password.trim(),
      action,
      extraParams,
    }),
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error || `Xtream request failed (${res.status})`);
  }
  return data as T;
}

interface RawAuthResponse {
  user_info?: {
    username?: string;
    status?: string;
    exp_date?: string | null;
    is_trial?: string;
    active_cons?: string;
    max_connections?: string;
    created_at?: string;
    auth?: number;
  };
}

interface RawCategory {
  category_id: string | number;
  category_name: string;
}

interface RawLiveStream {
  num?: number;
  name?: string;
  stream_id?: number | string;
  stream_icon?: string;
  epg_channel_id?: string;
  category_id?: string | number;
  is_adult?: string | number;
}

interface RawVodStream {
  stream_id?: number | string;
  name?: string;
  stream_icon?: string;
  rating?: string | number;
  category_id?: string | number;
  container_extension?: string;
  added?: string;
  is_adult?: string | number;
}

interface RawSeries {
  series_id?: number | string;
  name?: string;
  cover?: string;
  plot?: string;
  cast?: string;
  director?: string;
  genre?: string;
  releaseDate?: string;
  rating?: string | number;
  category_id?: string | number;
}

function formatUnixDate(raw?: string | null): string | null {
  if (!raw || raw === 'null') return null;
  const num = Number(raw);
  if (Number.isNaN(num) || num <= 0) return null;
  return new Date(num * 1000).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export async function authenticateAndFetchXtream(
  playlistId: string,
  creds: XtreamCredentials,
  liveFormat: 'm3u8' | 'ts' = 'm3u8'
): Promise<{ userInfo: XtreamUserInfo; library: PlaylistLibraryData }> {
  const base = normalizeServerBase(creds.serverUrl);
  const user = encodeURIComponent(creds.username.trim());
  const pass = encodeURIComponent(creds.password.trim());

  const authResp = await callXtreamApi<RawAuthResponse>(creds);
  if (!authResp?.user_info || authResp.user_info.auth === 0) {
    throw new Error('Authentication failed. Verify your Xtream username, password, and server URL.');
  }

  const ui = authResp.user_info;
  const userInfo: XtreamUserInfo = {
    username: ui.username || creds.username,
    status: ui.status || 'Active',
    expDate: formatUnixDate(ui.exp_date),
    isTrial: ui.is_trial === '1',
    activeCons: Number(ui.active_cons || 0),
    maxConnections: Number(ui.max_connections || 1),
    createdAt: formatUnixDate(ui.created_at),
  };

  // Fetch categories & streams in parallel
  const [
    rawLiveCats,
    rawLiveStreams,
    rawVodCats,
    rawVodStreams,
    rawSeriesCats,
    rawSeriesList,
  ] = await Promise.all([
    callXtreamApi<RawCategory[]>(creds, 'get_live_categories').catch(() => []),
    callXtreamApi<RawLiveStream[]>(creds, 'get_live_streams').catch(() => []),
    callXtreamApi<RawCategory[]>(creds, 'get_vod_categories').catch(() => []),
    callXtreamApi<RawVodStream[]>(creds, 'get_vod_streams').catch(() => []),
    callXtreamApi<RawCategory[]>(creds, 'get_series_categories').catch(() => []),
    callXtreamApi<RawSeries[]>(creds, 'get_series').catch(() => []),
  ]);

  const liveCatMap = new Map<string, string>();
  const liveCatCounts = new Map<string, number>();
  (Array.isArray(rawLiveCats) ? rawLiveCats : []).forEach((c) => {
    liveCatMap.set(String(c.category_id), c.category_name);
  });

  const liveChannels: LiveChannel[] = (Array.isArray(rawLiveStreams) ? rawLiveStreams : []).map(
    (s, idx) => {
      const catId = String(s.category_id ?? 'uncategorized');
      const catName = liveCatMap.get(catId) || 'General';
      liveCatCounts.set(catId, (liveCatCounts.get(catId) || 0) + 1);
      const sid = String(s.stream_id ?? idx);
      const m3u8Url = `${base}/live/${user}/${pass}/${sid}.m3u8`;
      const tsUrl = `${base}/live/${user}/${pass}/${sid}.ts`;
      const chName = s.name || `Channel ${idx + 1}`;
      return {
        id: `${playlistId}-live-${sid}`,
        num: s.num || idx + 1,
        name: chName,
        streamUrl: liveFormat === 'ts' ? tsUrl : m3u8Url,
        tsFallbackUrl: liveFormat === 'ts' ? m3u8Url : tsUrl,
        logo: s.stream_icon || undefined,
        categoryId: catId,
        categoryName: catName,
        epgChannelId: s.epg_channel_id || sid,
        isAdult: Number(s.is_adult) === 1 || isAdultLabel(catName) || isAdultLabel(chName),
      };
    }
  );

  const liveCategories: CategoryItem[] = (Array.isArray(rawLiveCats) ? rawLiveCats : [])
    .map((c) => {
      const id = String(c.category_id);
      return {
        id,
        name: c.category_name,
        type: 'live' as const,
        count: liveCatCounts.get(id) || 0,
        isAdult: isAdultLabel(c.category_name),
      };
    })
    .filter((c) => c.count > 0);

  const movieCatMap = new Map<string, string>();
  const movieCatCounts = new Map<string, number>();
  (Array.isArray(rawVodCats) ? rawVodCats : []).forEach((c) => {
    movieCatMap.set(String(c.category_id), c.category_name);
  });

  const movies: VodMovie[] = (Array.isArray(rawVodStreams) ? rawVodStreams : []).map((m, idx) => {
    const catId = String(m.category_id ?? 'uncategorized');
    const catName = movieCatMap.get(catId) || 'Movies';
    movieCatCounts.set(catId, (movieCatCounts.get(catId) || 0) + 1);
    const sid = String(m.stream_id ?? idx);
    const ext = m.container_extension || 'mp4';
    const movieName = m.name || `Movie ${idx + 1}`;
    return {
      id: sid,
      name: movieName,
      streamUrl: `${base}/movie/${user}/${pass}/${sid}.${ext}`,
      poster: m.stream_icon || undefined,
      categoryId: catId,
      categoryName: catName,
      rating: m.rating ? String(m.rating) : undefined,
      containerExtension: ext,
      isAdult: Number(m.is_adult) === 1 || isAdultLabel(catName) || isAdultLabel(movieName),
    };
  });

  const movieCategories: CategoryItem[] = (Array.isArray(rawVodCats) ? rawVodCats : [])
    .map((c) => {
      const id = String(c.category_id);
      return {
        id,
        name: c.category_name,
        type: 'movie' as const,
        count: movieCatCounts.get(id) || 0,
        isAdult: isAdultLabel(c.category_name),
      };
    })
    .filter((c) => c.count > 0);

  const seriesCatMap = new Map<string, string>();
  const seriesCatCounts = new Map<string, number>();
  (Array.isArray(rawSeriesCats) ? rawSeriesCats : []).forEach((c) => {
    seriesCatMap.set(String(c.category_id), c.category_name);
  });

  const series: SeriesShow[] = (Array.isArray(rawSeriesList) ? rawSeriesList : []).map((s, idx) => {
    const catId = String(s.category_id ?? 'uncategorized');
    const catName = seriesCatMap.get(catId) || 'Series';
    seriesCatCounts.set(catId, (seriesCatCounts.get(catId) || 0) + 1);
    const sid = String(s.series_id ?? idx);
    const yearMatch = s.releaseDate?.match(/\d{4}/);
    const showName = s.name || `Series ${idx + 1}`;
    return {
      id: sid,
      name: showName,
      cover: s.cover || undefined,
      categoryId: catId,
      categoryName: catName,
      rating: s.rating ? String(s.rating) : undefined,
      year: yearMatch ? yearMatch[0] : undefined,
      plot: s.plot || undefined,
      genre: s.genre || undefined,
      cast: s.cast || undefined,
      isAdult: isAdultLabel(catName) || isAdultLabel(showName),
    };
  });

  const seriesCategories: CategoryItem[] = (Array.isArray(rawSeriesCats) ? rawSeriesCats : [])
    .map((c) => {
      const id = String(c.category_id);
      return {
        id,
        name: c.category_name,
        type: 'series' as const,
        count: seriesCatCounts.get(id) || 0,
        isAdult: isAdultLabel(c.category_name),
      };
    })
    .filter((c) => c.count > 0);

  return {
    userInfo,
    library: {
      playlistId,
      epgUrl: `${base}/xmltv.php?username=${user}&password=${pass}`,
      liveCategories,
      liveChannels,
      movieCategories,
      movies,
      seriesCategories,
      series,
    },
  };
}

export async function fetchXtreamSeriesDetails(
  creds: XtreamCredentials,
  seriesId: string
): Promise<{
  seasons: Record<string, SeriesEpisode[]>;
  plot?: string;
  cast?: string;
  genre?: string;
  youtubeTrailer?: string;
}> {
  const base = normalizeServerBase(creds.serverUrl);
  const user = encodeURIComponent(creds.username.trim());
  const pass = encodeURIComponent(creds.password.trim());

  interface RawSeriesInfo {
    info?: {
      plot?: string;
      cast?: string;
      genre?: string;
      youtube_trailer?: string;
    };
    episodes?: Record<
      string,
      Array<{
        id?: string | number;
        episode_num?: number | string;
        season?: number | string;
        title?: string;
        container_extension?: string;
        info?: {
          duration?: string;
          plot?: string;
          movie_image?: string;
        };
      }>
    >;
  }

  const data = await callXtreamApi<RawSeriesInfo>(creds, 'get_series_info', {
    series_id: seriesId,
  });

  const seasons: Record<string, SeriesEpisode[]> = {};
  if (data?.episodes && typeof data.episodes === 'object') {
    for (const [seasonKey, epList] of Object.entries(data.episodes)) {
      if (!Array.isArray(epList)) continue;
      seasons[seasonKey] = epList.map((ep, idx) => {
        const epId = String(ep.id ?? idx);
        const ext = ep.container_extension || 'mp4';
        return {
          id: epId,
          episodeNum: Number(ep.episode_num || idx + 1),
          seasonNum: Number(ep.season || seasonKey),
          title: ep.title || `Episode ${ep.episode_num || idx + 1}`,
          streamUrl: `${base}/series/${user}/${pass}/${epId}.${ext}`,
          duration: ep.info?.duration,
          plot: ep.info?.plot,
          poster: ep.info?.movie_image,
          containerExtension: ext,
        };
      });
    }
  }

  return {
    seasons,
    plot: data?.info?.plot,
    cast: data?.info?.cast,
    genre: data?.info?.genre,
    youtubeTrailer: data?.info?.youtube_trailer || undefined,
  };
}

export async function fetchXtreamVodDetails(
  creds: XtreamCredentials,
  vodId: string
): Promise<{
  plot?: string;
  cast?: string;
  director?: string;
  genre?: string;
  duration?: string;
  year?: string;
  youtubeTrailer?: string;
}> {
  interface RawVodInfo {
    info?: {
      plot?: string;
      cast?: string;
      director?: string;
      genre?: string;
      duration?: string;
      releasedate?: string;
      youtube_trailer?: string;
    };
  }
  const data = await callXtreamApi<RawVodInfo>(creds, 'get_vod_info', { vod_id: vodId });
  const yearMatch = data?.info?.releasedate?.match(/\d{4}/);
  return {
    plot: data?.info?.plot,
    cast: data?.info?.cast,
    director: data?.info?.director,
    genre: data?.info?.genre,
    duration: data?.info?.duration,
    year: yearMatch ? yearMatch[0] : undefined,
    youtubeTrailer: data?.info?.youtube_trailer || undefined,
  };
}

function decodeBase64Safe(value: string): string {
  try {
    const bytes = Uint8Array.from(atob(value), (c) => c.charCodeAt(0));
    return new TextDecoder().decode(bytes);
  } catch {
    return value;
  }
}

export async function fetchXtreamShortEpg(
  creds: XtreamCredentials,
  streamId: string
): Promise<EpgListing[]> {
  interface RawEpgItem {
    id?: string;
    title?: string;
    description?: string;
    start?: string;
    end?: string;
    start_timestamp?: string | number;
    stop_timestamp?: string | number;
  }
  interface RawEpgResponse {
    epg_listings?: RawEpgItem[];
  }

  const rawId = streamId.split('-live-').pop() || streamId;
  let data = await callXtreamApi<RawEpgResponse>(creds, 'get_short_epg', {
    stream_id: rawId,
    limit: '10',
  }).catch(() => ({ epg_listings: [] }));

  if (!Array.isArray(data?.epg_listings) || data.epg_listings.length === 0) {
    data = await callXtreamApi<RawEpgResponse>(creds, 'get_simple_data_table', {
      stream_id: rawId,
    }).catch(() => ({ epg_listings: [] }));
  }

  if (!Array.isArray(data?.epg_listings)) return [];

  const nowSec = Math.floor(Date.now() / 1000);
  const mapped = data.epg_listings.map((item, idx) => ({
    id: item.id || String(idx),
    title: item.title ? decodeBase64Safe(item.title) : 'Scheduled Program',
    description: item.description ? decodeBase64Safe(item.description) : '',
    start: item.start || '',
    end: item.end || '',
    startTimestamp: Number(item.start_timestamp || 0),
    stopTimestamp: Number(item.stop_timestamp || 0),
  }));

  // Keep currently airing and upcoming programs
  const upcoming = mapped.filter(
    (p) => !p.stopTimestamp || p.stopTimestamp > nowSec - 60
  );
  return (upcoming.length > 0 ? upcoming : mapped).slice(0, 8);
}

export async function fetchXmltvEpgWithStats(
  epgUrl: string,
  channelIds: string[],
  usePublicFallback = true
): Promise<{
  programmes: Record<string, EpgListing[]>;
  totalChannelsWithEpg: number;
  matchedCount: number;
}> {
  const res = await fetch('/api/proxy/epg', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url: epgUrl || undefined, channelIds, usePublicFallback }),
  });
  const data = (await res.json()) as {
    error?: string;
    programmes?: Record<string, EpgListing[]>;
    totalChannelsWithEpg?: number;
    matchedCount?: number;
  };
  if (!res.ok) {
    throw new Error(data.error || 'Failed to load XMLTV EPG feed');
  }
  return {
    programmes: data.programmes || {},
    totalChannelsWithEpg: data.totalChannelsWithEpg || 0,
    matchedCount: data.matchedCount || 0,
  };
}

export async function fetchXmltvEpg(
  epgUrl: string,
  channelIds: string[],
  usePublicFallback = true
): Promise<Record<string, EpgListing[]>> {
  const { programmes } = await fetchXmltvEpgWithStats(epgUrl, channelIds, usePublicFallback);
  return programmes;
}
