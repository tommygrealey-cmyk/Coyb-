import { CategoryItem, LiveChannel, PlaylistLibraryData, VodMovie } from '../types/iptv';

function parseExtinfAttributes(header: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  const attrRegex = /([a-zA-Z0-9_-]+)="([^"]*)"/g;
  let match: RegExpExecArray | null;
  while ((match = attrRegex.exec(header)) !== null) {
    attrs[match[1].toLowerCase()] = match[2];
  }
  return attrs;
}

function isAdultGroup(groupName: string): boolean {
  return /(?:^|[\s|:/[\]()_.,-])(adults?|xxx|18\+|\+18|porn|erotic|nsfw|x-rated|for\s+adults|brazzers|hustler|penthouse|dorcel|redlight|hentai)(?:$|[\s|:/[\]()_.,-])/i.test(
    groupName
  );
}

function isVodEntry(url: string, groupName: string): boolean {
  const cleanUrl = url.split('?')[0].toLowerCase();
  if (/\.(mp4|mkv|avi|mov|wmv|flv|m4v|webm)$/.test(cleanUrl)) {
    return true;
  }
  if (/\/movie\//.test(cleanUrl)) {
    return true;
  }
  const lowerGroup = groupName.toLowerCase();
  return /\b(vod|movies?|films?|cinema)\b/.test(lowerGroup);
}

export function parseM3uPlaylist(playlistId: string, rawContent: string): PlaylistLibraryData {
  const lines = rawContent.split(/\r?\n/);
  const liveChannels: LiveChannel[] = [];
  const movies: VodMovie[] = [];

  const liveCatCounts = new Map<string, number>();
  const movieCatCounts = new Map<string, number>();

  let currentMeta: {
    title: string;
    logo?: string;
    group: string;
    tvgId?: string;
  } | null = null;

  let fallbackGroup = 'Uncategorized';
  let channelCounter = 1;
  let epgUrl: string | undefined;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;

    if (line.startsWith('#EXTM3U')) {
      const headerAttrs = parseExtinfAttributes(line.slice(7));
      const foundEpg =
        headerAttrs['url-tvg'] || headerAttrs['x-tvg-url'] || headerAttrs['tvg-url'];
      if (foundEpg) {
        epgUrl = foundEpg.split(',')[0].trim();
      }
      continue;
    }

    if (line.startsWith('#EXTGRP:')) {
      const grp = line.slice(8).trim();
      if (grp) {
        fallbackGroup = grp;
        if (currentMeta && currentMeta.group === 'Uncategorized') {
          currentMeta.group = grp;
        }
      }
      continue;
    }

    if (line.startsWith('#EXTINF:')) {
      const commaIdx = line.lastIndexOf(',');
      const headerPart = commaIdx !== -1 ? line.slice(8, commaIdx) : line.slice(8);
      const titlePart = commaIdx !== -1 ? line.slice(commaIdx + 1).trim() : '';
      const attrs = parseExtinfAttributes(headerPart);

      const group = attrs['group-title']?.trim() || fallbackGroup || 'General';
      const title = titlePart || attrs['tvg-name']?.trim() || `Channel ${channelCounter}`;

      currentMeta = {
        title,
        logo: attrs['tvg-logo']?.trim() || undefined,
        group,
        tvgId: attrs['tvg-id']?.trim() || undefined,
      };
      continue;
    }

    if (line.startsWith('#')) {
      continue;
    }

    // Stream URL line
    if (/^https?:\/\//i.test(line)) {
      const meta = currentMeta ?? {
        title: `Stream ${channelCounter}`,
        group: fallbackGroup || 'General',
      };
      const catId = `m3u-${meta.group.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
      const adult = isAdultGroup(meta.group) || isAdultGroup(meta.title);

      if (isVodEntry(line, meta.group)) {
        const movieId = `${playlistId}-vod-${movies.length + 1}`;
        movies.push({
          id: movieId,
          name: meta.title,
          streamUrl: line,
          poster: meta.logo,
          categoryId: catId,
          categoryName: meta.group,
          isAdult: adult,
        });
        movieCatCounts.set(meta.group, (movieCatCounts.get(meta.group) || 0) + 1);
      } else {
        const chId = `${playlistId}-live-${channelCounter}`;
        liveChannels.push({
          id: chId,
          num: channelCounter,
          name: meta.title,
          streamUrl: line,
          logo: meta.logo,
          categoryId: catId,
          categoryName: meta.group,
          epgChannelId: meta.tvgId,
          isAdult: adult,
        });
        liveCatCounts.set(meta.group, (liveCatCounts.get(meta.group) || 0) + 1);
        channelCounter++;
      }
      currentMeta = null;
    }
  }

  const liveCategories: CategoryItem[] = Array.from(liveCatCounts.entries()).map(([name, count]) => ({
    id: `m3u-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
    name,
    type: 'live',
    count,
    isAdult: isAdultGroup(name),
  }));

  const movieCategories: CategoryItem[] = Array.from(movieCatCounts.entries()).map(([name, count]) => ({
    id: `m3u-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
    name,
    type: 'movie',
    count,
    isAdult: isAdultGroup(name),
  }));

  return {
    playlistId,
    epgUrl,
    liveCategories,
    liveChannels,
    movieCategories,
    movies,
    seriesCategories: [],
    series: [],
  };
}
