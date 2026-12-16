import 'dotenv/config';
import express, { Request, Response } from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import zlib from 'zlib';
import { WebSocketServer, WebSocket } from 'ws';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;

app.use(express.json({ limit: '5mb' }));

// SSRF guard: allow only public http/https URLs
function validateExternalUrl(rawUrl: string): URL {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    throw new Error('Invalid URL format.');
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Only HTTP and HTTPS protocols are supported.');
  }

  const host = parsed.hostname.toLowerCase();
  if (
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host === '0.0.0.0' ||
    host === '::1' ||
    host === '[::1]' ||
    host.endsWith('.local') ||
    host.startsWith('169.254.') ||
    host.startsWith('10.') ||
    host.startsWith('192.168.') ||
    /^172\.(1[6-9]|2\d|3[0-1])\./.test(host)
  ) {
    throw new Error('Private or local network URLs cannot be proxied.');
  }

  return parsed;
}

function normalizeBaseServerUrl(rawServerUrl: string): string {
  let trimmed = rawServerUrl.trim();
  if (!/^https?:\/\//i.test(trimmed)) {
    trimmed = `http://${trimmed}`;
  }
  const url = validateExternalUrl(trimmed);
  return url.toString().replace(/\/+$/, '');
}

const PLAYER_HEADERS = {
  'User-Agent': 'CoybIPTV/1.0 (Linux; HLS Player)',
  Accept: '*/*',
};

// Proxy Xtream Codes player_api.php calls
app.post('/api/proxy/xtream', async (req: Request, res: Response) => {
  try {
    const { serverUrl, username, password, action, extraParams } = req.body ?? {};
    if (!serverUrl || !username || !password) {
      res.status(400).json({ error: 'Server URL, username, and password are required.' });
      return;
    }

    const base = normalizeBaseServerUrl(String(serverUrl));
    const target = new URL(`${base}/player_api.php`);
    target.searchParams.set('username', String(username).trim());
    target.searchParams.set('password', String(password).trim());
    if (action) {
      target.searchParams.set('action', String(action).trim());
    }
    if (extraParams && typeof extraParams === 'object') {
      for (const [k, v] of Object.entries(extraParams)) {
        if (v !== undefined && v !== null) {
          target.searchParams.set(k, String(v));
        }
      }
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 20000);
    const upstream = await fetch(target.toString(), {
      headers: PLAYER_HEADERS,
      signal: controller.signal,
    });
    clearTimeout(timeout);

    if (!upstream.ok) {
      res.status(upstream.status).json({
        error: `Xtream server responded with HTTP ${upstream.status}`,
      });
      return;
    }

    const text = await upstream.text();
    try {
      const json = JSON.parse(text);
      res.json(json);
    } catch {
      res.status(502).json({
        error: 'Xtream server did not return valid JSON. Check server URL and credentials.',
      });
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to connect to Xtream server.';
    res.status(500).json({ error: message });
  }
});

// Proxy M3U / M3U8 playlist fetch
app.post('/api/proxy/m3u', async (req: Request, res: Response) => {
  try {
    const { url } = req.body ?? {};
    if (!url || typeof url !== 'string') {
      res.status(400).json({ error: 'Playlist URL is required.' });
      return;
    }

    const target = validateExternalUrl(url);
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 25000);
    const upstream = await fetch(target.toString(), {
      headers: PLAYER_HEADERS,
      signal: controller.signal,
    });
    clearTimeout(timeout);

    if (!upstream.ok) {
      res.status(upstream.status).json({
        error: `Playlist server responded with HTTP ${upstream.status}`,
      });
      return;
    }

    const content = await upstream.text();
    res.json({ content });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to fetch M3U playlist.';
    res.status(500).json({ error: message });
  }
});

// Proxy HLS manifests & media streams (bypasses browser CORS & mixed-content blocks)
app.get('/api/proxy/stream', async (req: Request, res: Response) => {
  try {
    const rawUrl = typeof req.query.url === 'string' ? req.query.url : '';
    if (!rawUrl) {
      res.status(400).send('Missing url parameter');
      return;
    }

    const target = validateExternalUrl(rawUrl);
    const forwardHeaders: Record<string, string> = { ...PLAYER_HEADERS };
    if (req.headers.range) {
      forwardHeaders['Range'] = req.headers.range;
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 25000);
    const upstream = await fetch(target.toString(), {
      headers: forwardHeaders,
      redirect: 'follow',
      signal: controller.signal,
    });
    clearTimeout(timeout);

    if (!upstream.ok && upstream.status !== 206) {
      res.status(upstream.status).send(`Upstream stream returned HTTP ${upstream.status}`);
      return;
    }

    const contentType = upstream.headers.get('content-type') || '';
    const finalUrl = upstream.url || target.toString();
    const isM3u8 =
      contentType.toLowerCase().includes('mpegurl') ||
      finalUrl.toLowerCase().includes('.m3u8');

    res.setHeader('Access-Control-Allow-Origin', '*');

    if (isM3u8) {
      const playlistText = await upstream.text();
      const rewritten = playlistText
        .split(/\r?\n/)
        .map((line) => {
          const trimmed = line.trim();
          if (!trimmed) return line;
          if (trimmed.startsWith('#')) {
            // Rewrite URI="..." inside #EXT-X-KEY or #EXT-X-MAP
            return line.replace(/URI="([^"]+)"/g, (_match, uriValue: string) => {
              try {
                const resolved = new URL(uriValue, finalUrl).toString();
                return `URI="/api/proxy/stream?url=${encodeURIComponent(resolved)}"`;
              } catch {
                return `URI="${uriValue}"`;
              }
            });
          }
          try {
            const resolved = new URL(trimmed, finalUrl).toString();
            return `/api/proxy/stream?url=${encodeURIComponent(resolved)}`;
          } catch {
            return line;
          }
        })
        .join('\n');

      res.setHeader('Content-Type', 'application/vnd.apple.mpegurl');
      res.send(rewritten);
      return;
    }

    // Stream binary video/audio/TS segments directly
    res.status(upstream.status);
    if (contentType) res.setHeader('Content-Type', contentType);
    const contentLength = upstream.headers.get('content-length');
    if (contentLength) res.setHeader('Content-Length', contentLength);
    const contentRange = upstream.headers.get('content-range');
    if (contentRange) res.setHeader('Content-Range', contentRange);
    const acceptRanges = upstream.headers.get('accept-ranges');
    if (acceptRanges) res.setHeader('Accept-Ranges', acceptRanges);

    if (!upstream.body) {
      res.end();
      return;
    }

    const reader = upstream.body.getReader();
    const pump = async () => {
      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          if (res.writableEnded) {
            await reader.cancel();
            break;
          }
          res.write(Buffer.from(value));
        }
        res.end();
      } catch {
        if (!res.writableEnded) res.end();
      }
    };
    req.on('close', () => {
      reader.cancel().catch(() => {});
    });
    await pump();
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Stream proxy error';
    if (!res.headersSent) {
      res.status(502).send(message);
    }
  }
});

// Explicit PWA Manifest & App Icons endpoints with CORS for external scanners (PWABuilder, browsers)
app.get(['/manifest.json', '/manifest.webmanifest'], (_req: Request, res: Response) => {
  const distManifest = path.resolve(__dirname, 'dist', 'manifest.webmanifest');
  res.setHeader('Content-Type', 'application/manifest+json');
  res.setHeader('Access-Control-Allow-Origin', '*');
  if (fs.existsSync(distManifest)) {
    res.sendFile(distManifest);
    return;
  }
  res.json({
    name: 'Coyb IPTV',
    short_name: 'Coyb IPTV',
    description: 'Stream Live TV, Movies, and Series via Xtream Codes API and M3U playlists.',
    start_url: '/',
    display: 'standalone',
    background_color: '#090D16',
    theme_color: '#090D16',
    icons: [
      { src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/pwa-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/pwa-maskable-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  });
});

app.get(
  ['/pwa-192x192.png', '/pwa-512x512.png', '/pwa-maskable-512x512.png', '/apple-touch-icon.png', '/icon.svg'],
  (req: Request, res: Response, next) => {
    const fileName = req.path.replace(/^\//, '');
    const distPath = path.resolve(__dirname, 'dist', fileName);
    const pubPath = path.resolve(__dirname, 'public', fileName);
    const target = fs.existsSync(distPath) ? distPath : fs.existsSync(pubPath) ? pubPath : null;
    if (target) {
      res.setHeader('Access-Control-Allow-Origin', '*');
      if (fileName.endsWith('.png')) res.setHeader('Content-Type', 'image/png');
      if (fileName.endsWith('.svg')) res.setHeader('Content-Type', 'image/svg+xml');
      res.sendFile(target);
      return;
    }
    next();
  }
);

// Verify whether a target URL is publicly reachable and exposes a PWA manifest
app.post('/api/check-pwa', async (req: Request, res: Response) => {
  try {
    const { url } = req.body ?? {};
    if (!url || typeof url !== 'string') {
      res.status(400).json({ ok: false, message: 'URL is required.' });
      return;
    }
    const target = validateExternalUrl(url);
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12000);
    const upstream = await fetch(target.toString(), {
      redirect: 'follow',
      signal: controller.signal,
    });
    clearTimeout(timeout);

    if (!upstream.ok) {
      res.json({
        ok: false,
        status: upstream.status,
        message: `URL returned HTTP ${upstream.status}. Deploy the app publicly before scanning with PWABuilder.`,
      });
      return;
    }

    const html = await upstream.text();
    const hasManifest =
      /rel=["']manifest["']/i.test(html) ||
      html.includes('manifest.webmanifest');
    const isGoogleAuth =
      upstream.url.includes('accounts.google.com') ||
      /Sign in - Google Accounts/i.test(html);

    if (isGoogleAuth) {
      res.json({
        ok: false,
        status: 401,
        message:
          'This URL requires Google Sign-In. Deploy the app publicly (Deploy button in AI Studio) so PWABuilder can scan it.',
      });
      return;
    }

    if (!hasManifest) {
      res.json({
        ok: false,
        status: upstream.status,
        message:
          'Page loaded, but no Web App Manifest link was detected. Make sure you use your publicly deployed app URL.',
      });
      return;
    }

    res.json({
      ok: true,
      status: upstream.status,
      message: 'Public URL verified with Web App Manifest — ready for PWABuilder!',
    });
  } catch (err) {
    res.json({
      ok: false,
      message: err instanceof Error ? err.message : 'Could not reach URL.',
    });
  }
});

interface ParsedXmltvProgramme {
  id: string;
  title: string;
  description: string;
  start: string;
  end: string;
  startTimestamp: number;
  stopTimestamp: number;
}

interface EpgSearchEntry {
  normKey: string;
  tokens: string[];
  programmes: ParsedXmltvProgramme[];
}

interface ParsedXmltvIndex {
  fetchedAt: number;
  byChannelId: Map<string, ParsedXmltvProgramme[]>;
  byNormalizedKey: Map<string, ParsedXmltvProgramme[]>;
  searchEntries: EpgSearchEntry[];
}

const epgCache = new Map<string, ParsedXmltvIndex>();

const PUBLIC_EPG_FEEDS = {
  uk: 'https://epgshare01.online/epgshare01/epg_ripper_UK1.xml.gz',
  us: 'https://epgshare01.online/epgshare01/epg_ripper_US2.xml.gz',
  ca: 'https://epgshare01.online/epgshare01/epg_ripper_CA2.xml.gz',
  ie: 'https://epgshare01.online/epgshare01/epg_ripper_IE1.xml.gz',
  au: 'https://epgshare01.online/epgshare01/epg_ripper_AU1.xml.gz',
} as const;

function normalizeEpgKey(raw: string): string {
  // Split CamelCase & trailing HD/UHD suffixes glued to words (e.g. "SkyAdventureHD" -> "Sky Adventure HD")
  const split = raw
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/([a-zA-Z])(HD|FHD|UHD|SD|4K)\b/g, '$1 $2')
    .replace(/([a-zA-Z])(\d)/g, '$1 $2')
    .replace(/(\d)([a-zA-Z])/g, '$1 $2');

  let cleaned = split
    .toLowerCase()
    .replace(/\.(uk|us|ca|au|ie|de|fr|es|it|nl|pt|eu)$/i, '')
    .replace(/^(uk|us|usa|ca|au|ie|en|vip|raw)\s*[:|\-–—]\s*/i, '')
    .replace(/\[[^\]]*\]|\([^)]*\)/g, ' ')
    .replace(
      /\b(uk|us|usa|ca|au|ie|hd|fhd|uhd|4k|sd|hevc|h265|vip|raw|backup|bak|50fps|60fps|hdr|tv)\b/g,
      ' '
    )
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9+]+/g, ' ')
    .trim();

  // Normalize common IPTV / EPG abbreviations
  cleaned = cleaned
    .replace(/\bsky\s*sp\b/g, 'sky sports')
    .replace(/\bskysports\b/g, 'sky sports')
    .replace(/\bpremier\s*league\b|\bpl\b/g, 'premier league')
    .replace(/\bch\s*4\b/g, 'channel 4')
    .replace(/\bch\s*5\b/g, 'channel 5')
    .replace(/\bbbc\s*1\b/g, 'bbc one')
    .replace(/\bbbc\s*2\b/g, 'bbc two')
    .replace(/\bbbc\s*3\b/g, 'bbc three')
    .replace(/\bbbc\s*4\b/g, 'bbc four')
    .replace(/\bitv\s*1\b/g, 'itv 1')
    .replace(/\bitv\s*2\b/g, 'itv 2')
    .replace(/\bitv\s*3\b/g, 'itv 3')
    .replace(/\bitv\s*4\b/g, 'itv 4')
    .replace(/\br\s*5\s*l\b/g, 'radio 5 live')
    .replace(/\s+/g, ' ')
    .trim();

  return cleaned;
}

function stripRegionalSuffix(normKey: string): string {
  return normKey
    .replace(
      /\b(london|lon|scotland|scot|wales|northern ireland|ni|midlands|north west|nw|south east|se|east|west|yorkshire|national)\b/g,
      ' '
    )
    .replace(/\s+/g, ' ')
    .trim();
}

function parseXmltvDate(raw: string): number {
  const m = raw.trim().match(/^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})(?:\s*([+-]\d{4}))?/);
  if (!m) return 0;
  const [, yr, mo, dy, hr, mn, sc, tz] = m;
  let offsetMinutes = 0;
  if (tz) {
    const sign = tz[0] === '-' ? -1 : 1;
    const oh = Number(tz.slice(1, 3));
    const om = Number(tz.slice(3, 5));
    offsetMinutes = sign * (oh * 60 + om);
  }
  const utcMs =
    Date.UTC(Number(yr), Number(mo) - 1, Number(dy), Number(hr), Number(mn), Number(sc)) -
    offsetMinutes * 60_000;
  return Math.floor(utcMs / 1000);
}

function decodeXmlEntities(text: string): string {
  return text
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .trim();
}

function parseXmltvContent(xml: string): Omit<ParsedXmltvIndex, 'fetchedAt'> {
  const byChannelId = new Map<string, ParsedXmltvProgramme[]>();
  const byNormalizedKey = new Map<string, ParsedXmltvProgramme[]>();
  const channelDisplayNames = new Map<string, string[]>();

  // Extract <channel id="..."><display-name>...</display-name></channel>
  const chanRegex = /<channel\s+([^>]+)>([\s\S]*?)<\/channel>/gi;
  let chanMatch: RegExpExecArray | null;
  while ((chanMatch = chanRegex.exec(xml)) !== null) {
    const attrs = chanMatch[1];
    const body = chanMatch[2];
    const idMatch = attrs.match(/id="([^"]+)"/i);
    if (!idMatch) continue;
    const cid = idMatch[1].trim().toLowerCase();
    const names: string[] = [];
    const dnRegex = /<display-name[^>]*>([\s\S]*?)<\/display-name>/gi;
    let dnMatch: RegExpExecArray | null;
    while ((dnMatch = dnRegex.exec(body)) !== null) {
      const cleaned = decodeXmlEntities(dnMatch[1]);
      if (cleaned) names.push(cleaned);
    }
    if (names.length > 0) {
      channelDisplayNames.set(cid, names);
    }
  }

  const nowSec = Math.floor(Date.now() / 1000);
  const windowStart = nowSec - 3 * 3600;
  const windowEnd = nowSec + 36 * 3600;

  let cursor = 0;
  let counter = 0;
  while (true) {
    const startIdx = xml.indexOf('<programme', cursor);
    if (startIdx === -1) break;
    const tagEnd = xml.indexOf('>', startIdx);
    if (tagEnd === -1) break;
    const closeIdx = xml.indexOf('</programme>', tagEnd);
    if (closeIdx === -1) break;
    cursor = closeIdx + 12;

    const attrs = xml.slice(startIdx + 10, tagEnd);
    const startMatch = attrs.match(/start="([^"]+)"/i);
    const stopMatch = attrs.match(/stop="([^"]+)"/i);
    const chanMatchAttr = attrs.match(/channel="([^"]+)"/i);
    if (!startMatch || !stopMatch || !chanMatchAttr) continue;

    const startTs = parseXmltvDate(startMatch[1]);
    const stopTs = parseXmltvDate(stopMatch[1]);
    if (!startTs || !stopTs || stopTs < windowStart || startTs > windowEnd) {
      continue;
    }

    const body = xml.slice(tagEnd + 1, closeIdx);
    const titleMatch = body.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    const descMatch = body.match(/<desc[^>]*>([\s\S]*?)<\/desc>/i);
    const title = titleMatch ? decodeXmlEntities(titleMatch[1]) : 'Scheduled Program';
    const description = descMatch ? decodeXmlEntities(descMatch[1]) : '';
    const chKey = chanMatchAttr[1].trim().toLowerCase();

    const list = byChannelId.get(chKey) || [];
    list.push({
      id: `${chKey}-${startTs}-${counter++}`,
      title,
      description,
      start: new Date(startTs * 1000).toISOString(),
      end: new Date(stopTs * 1000).toISOString(),
      startTimestamp: startTs,
      stopTimestamp: stopTs,
    });
    byChannelId.set(chKey, list);
  }

  const searchEntries: EpgSearchEntry[] = [];
  const addedSearchKeys = new Set<string>();

  const registerNormKey = (key: string, list: ParsedXmltvProgramme[]) => {
    if (!key) return;
    if (!byNormalizedKey.has(key)) {
      byNormalizedKey.set(key, list);
    }
    const base = stripRegionalSuffix(key);
    if (base && !byNormalizedKey.has(base)) {
      byNormalizedKey.set(base, list);
    }
    const targetKey = base || key;
    if (!addedSearchKeys.has(targetKey)) {
      addedSearchKeys.add(targetKey);
      const tokens = targetKey.split(' ').filter(Boolean);
      if (tokens.length > 0) {
        searchEntries.push({ normKey: targetKey, tokens, programmes: list });
      }
    }
  };

  for (const [k, list] of byChannelId.entries()) {
    list.sort((a, b) => a.startTimestamp - b.startTimestamp);
    byChannelId.set(k, list);
    registerNormKey(normalizeEpgKey(k), list);

    const displayNames = channelDisplayNames.get(k) || [];
    for (const dn of displayNames) {
      const lowerDn = dn.toLowerCase();
      if (!byNormalizedKey.has(lowerDn)) {
        byNormalizedKey.set(lowerDn, list);
      }
      registerNormKey(normalizeEpgKey(dn), list);
    }
  }

  return { byChannelId, byNormalizedKey, searchEntries };
}

async function getOrFetchEpgIndex(feedUrl: string): Promise<ParsedXmltvIndex> {
  const target = validateExternalUrl(feedUrl);
  const cacheKey = target.toString();
  const cached = epgCache.get(cacheKey);
  const nowMs = Date.now();
  if (cached && nowMs - cached.fetchedAt < 20 * 60 * 1000) {
    return cached;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 35000);
  const upstream = await fetch(cacheKey, {
    headers: PLAYER_HEADERS,
    signal: controller.signal,
  });
  clearTimeout(timeout);

  if (!upstream.ok) {
    throw new Error(`EPG server returned HTTP ${upstream.status}`);
  }

  const buf = Buffer.from(await upstream.arrayBuffer());
  const isGzip =
    (buf.length >= 2 && buf[0] === 0x1f && buf[1] === 0x8b) ||
    cacheKey.toLowerCase().endsWith('.gz');
  const xmlText = isGzip ? zlib.gunzipSync(buf).toString('utf8') : buf.toString('utf8');

  const parsed = parseXmltvContent(xmlText);
  const index: ParsedXmltvIndex = { fetchedAt: nowMs, ...parsed };

  // Keep memory bounded to max 8 cached feeds
  if (epgCache.size >= 8) {
    const oldestKey = epgCache.keys().next().value;
    if (oldestKey) epgCache.delete(oldestKey);
  }
  epgCache.set(cacheKey, index);
  return index;
}

function findProgrammesInIndex(
  index: ParsedXmltvIndex,
  query: string
): ParsedXmltvProgramme[] | null {
  const lower = query.trim().toLowerCase();
  if (!lower) return null;

  const exact = index.byChannelId.get(lower) || index.byNormalizedKey.get(lower);
  if (exact?.length) return exact;

  const norm = normalizeEpgKey(query);
  if (!norm) return null;
  const baseNorm = stripRegionalSuffix(norm);

  const normHit =
    index.byNormalizedKey.get(norm) ||
    (baseNorm ? index.byNormalizedKey.get(baseNorm) : undefined);
  if (normHit?.length) return normHit;

  // Token/prefix fuzzy match for regional variants (e.g. "BBC One" -> "BBC One London")
  const target = baseNorm || norm;
  const qTokens = target.split(' ').filter(Boolean);
  if (qTokens.length === 0) return null;

  let bestScore = 0;
  let bestList: ParsedXmltvProgramme[] | null = null;

  for (const entry of index.searchEntries) {
    if (entry.normKey === target) return entry.programmes;

    // Prefix / containment check with word boundary
    if (
      entry.normKey.startsWith(`${target} `) ||
      target.startsWith(`${entry.normKey} `)
    ) {
      const lenRatio =
        Math.min(entry.normKey.length, target.length) /
        Math.max(entry.normKey.length, target.length);
      if (lenRatio >= 0.55 && lenRatio > bestScore) {
        bestScore = lenRatio;
        bestList = entry.programmes;
      }
      continue;
    }

    if (qTokens.length >= 2) {
      let overlap = 0;
      for (const t of qTokens) {
        if (entry.tokens.includes(t)) overlap++;
      }
      const score = overlap / Math.max(qTokens.length, entry.tokens.length);
      if (overlap >= 2 && score >= 0.72 && score > bestScore) {
        bestScore = score;
        bestList = entry.programmes;
      }
    }
  }

  return bestList;
}

function detectRegionalFallbackFeeds(channelIds: string[]): string[] {
  const joined = channelIds.join(' ').toLowerCase();
  const feeds: string[] = [];
  if (/\b(uk|bbc|itv|sky|tnt|bt sport|channel 4|channel 5|dave|e4)\b|\.uk\b/.test(joined)) {
    feeds.push(PUBLIC_EPG_FEEDS.uk);
  }
  if (
    /\b(us|usa|espn|fox|nbc|cbs|abc|cnn|msnbc|hbo|showtime|starz|tnt|tbs|paramount|peacock)\b|\.us\b/.test(
      joined
    )
  ) {
    feeds.push(PUBLIC_EPG_FEEDS.us);
  }
  if (/\b(ca|canada|tsn|sportsnet|cbc|ctv|rds)\b|\.ca\b/.test(joined)) {
    feeds.push(PUBLIC_EPG_FEEDS.ca);
  }
  if (/\b(ie|ireland|rte|tg4|virgin media)\b|\.ie\b/.test(joined)) {
    feeds.push(PUBLIC_EPG_FEEDS.ie);
  }
  if (/\b(au|australia|foxtel|optus|nine|seven|ten|sbs)\b|\.au\b/.test(joined)) {
    feeds.push(PUBLIC_EPG_FEEDS.au);
  }
  if (!feeds.includes(PUBLIC_EPG_FEEDS.uk)) feeds.push(PUBLIC_EPG_FEEDS.uk);
  if (!feeds.includes(PUBLIC_EPG_FEEDS.us)) feeds.push(PUBLIC_EPG_FEEDS.us);
  return feeds;
}

// Fetch & parse XMLTV (or .xml.gz) EPG feed with smart normalization & public multi-region fallback
app.post('/api/proxy/epg', async (req: Request, res: Response) => {
  try {
    const { url, channelIds, usePublicFallback = true } = req.body ?? {};
    const requested = Array.isArray(channelIds)
      ? channelIds.map((c) => String(c).trim()).filter(Boolean)
      : [];

    if ((!url || typeof url !== 'string') && !usePublicFallback) {
      res.status(400).json({ error: 'EPG XMLTV URL is required.' });
      return;
    }

    const nowSec = Math.floor(Date.now() / 1000);
    const sliceCurrentAndUpcoming = (list: ParsedXmltvProgramme[]) => {
      const upcoming = list.filter((p) => p.stopTimestamp > nowSec - 60);
      return (upcoming.length > 0 ? upcoming : list).slice(0, 12);
    };

    const programmes: Record<string, ParsedXmltvProgramme[]> = {};
    let totalChannelsWithEpg = 0;

    if (url && typeof url === 'string' && url.trim()) {
      try {
        const primaryIndex = await getOrFetchEpgIndex(url.trim());
        totalChannelsWithEpg += primaryIndex.byChannelId.size;

        if (requested.length > 0) {
          for (const cid of requested) {
            const hit = findProgrammesInIndex(primaryIndex, cid);
            if (hit?.length) {
              programmes[cid] = sliceCurrentAndUpcoming(hit);
            }
          }
        } else {
          let count = 0;
          for (const [k, v] of primaryIndex.byChannelId.entries()) {
            programmes[k] = sliceCurrentAndUpcoming(v);
            if (++count >= 60) break;
          }
        }
      } catch (primaryErr) {
        if (!usePublicFallback) {
          throw primaryErr;
        }
      }
    }

    // Automatically fill any unmatched channels from public regional XMLTV feeds
    const unmatched = requested.filter((cid) => !programmes[cid]?.length);
    if (usePublicFallback && (unmatched.length > 0 || requested.length === 0)) {
      const candidateFeeds = detectRegionalFallbackFeeds(
        unmatched.length > 0 ? unmatched : requested
      );
      for (const feedUrl of candidateFeeds) {
        if (url && feedUrl === url.trim()) continue;
        const stillMissing = requested.filter((cid) => !programmes[cid]?.length);
        if (requested.length > 0 && stillMissing.length === 0) break;
        try {
          const fallbackIdx = await getOrFetchEpgIndex(feedUrl);
          totalChannelsWithEpg += fallbackIdx.byChannelId.size;
          if (requested.length > 0) {
            for (const cid of stillMissing) {
              const hit = findProgrammesInIndex(fallbackIdx, cid);
              if (hit?.length) {
                programmes[cid] = sliceCurrentAndUpcoming(hit);
              }
            }
          } else if (Object.keys(programmes).length === 0) {
            let count = 0;
            for (const [k, v] of fallbackIdx.byChannelId.entries()) {
              programmes[k] = sliceCurrentAndUpcoming(v);
              if (++count >= 60) break;
            }
            break;
          }
        } catch {
          // Ignore individual fallback feed failure
        }
      }
    }

    res.json({
      programmes,
      totalChannelsWithEpg,
      matchedCount: Object.keys(programmes).length,
    });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to load EPG feed.',
    });
  }
});

interface TrailerLookupResult {
  fetchedAt: number;
  youtubeId: string | null;
  previewUrl: string | null;
  matchedTitle: string | null;
  description: string | null;
}

const trailerCache = new Map<string, TrailerLookupResult>();

// Lookup playable movie/TV trailer (YouTube embed ID + iTunes MP4 preview fallback)
app.get('/api/trailer', async (req: Request, res: Response) => {
  try {
    const title = typeof req.query.title === 'string' ? req.query.title.trim() : '';
    const rawType = req.query.type === 'series' ? 'series' : 'movie';
    const mediaType = rawType === 'series' ? 'tvShow' : 'movie';
    if (!title) {
      res.status(400).json({ error: 'Title is required.' });
      return;
    }

    // Strip trailing year/quality/language tags like "(2024)", "[4K]", "UK:" for cleaner lookup
    const cleanTitle = title
      .replace(/^[A-Z]{2,3}\s*[:|-]\s*/i, '')
      .replace(/\(\d{4}\)|\[[^\]]+\]|\b(4K|UHD|FHD|HD|SD|1080p|720p|CAM|TS|HEVC|MULTI|EN)\b/gi, '')
      .replace(/\s+/g, ' ')
      .trim();

    const lookupTerm = cleanTitle || title;
    const cacheKey = `${rawType}:${lookupTerm.toLowerCase()}`;
    const cached = trailerCache.get(cacheKey);
    if (cached && Date.now() - cached.fetchedAt < 6 * 60 * 60 * 1000) {
      res.json({
        youtubeId: cached.youtubeId,
        previewUrl: cached.previewUrl,
        matchedTitle: cached.matchedTitle,
        description: cached.description,
      });
      return;
    }

    const ytQuery = `${lookupTerm} ${rawType === 'series' ? 'series' : ''} official trailer`.replace(/\s+/g, ' ').trim();

    const [ytResult, itunesResult] = await Promise.all([
      (async (): Promise<string | null> => {
        try {
          const controller = new AbortController();
          const timeout = setTimeout(() => controller.abort(), 8000);
          const ytRes = await fetch(
            `https://www.youtube.com/results?search_query=${encodeURIComponent(ytQuery)}`,
            {
              headers: {
                'User-Agent':
                  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36',
                'Accept-Language': 'en-US,en;q=0.9',
              },
              signal: controller.signal,
            }
          );
          clearTimeout(timeout);
          if (!ytRes.ok) return null;
          const html = await ytRes.text();
          const vrMatch = html.match(/"videoRenderer":\s*\{"videoId":"([a-zA-Z0-9_-]{11})"/);
          if (vrMatch) return vrMatch[1];
          const fallbackMatch = html.match(/"videoId":"([a-zA-Z0-9_-]{11})"/);
          return fallbackMatch ? fallbackMatch[1] : null;
        } catch {
          return null;
        }
      })(),
      (async () => {
        try {
          const searchUrl = new URL('https://itunes.apple.com/search');
          searchUrl.searchParams.set('term', lookupTerm);
          searchUrl.searchParams.set('media', mediaType);
          searchUrl.searchParams.set('limit', '5');
          const controller = new AbortController();
          const timeout = setTimeout(() => controller.abort(), 8000);
          const upstream = await fetch(searchUrl.toString(), { signal: controller.signal });
          clearTimeout(timeout);
          if (!upstream.ok) return null;
          const data = (await upstream.json()) as {
            results?: Array<{
              previewUrl?: string;
              trackName?: string;
              collectionName?: string;
              longDescription?: string;
            }>;
          };
          return (data.results || []).find((r) => Boolean(r.previewUrl)) || null;
        } catch {
          return null;
        }
      })(),
    ]);

    const payload: TrailerLookupResult = {
      fetchedAt: Date.now(),
      youtubeId: ytResult,
      previewUrl: itunesResult?.previewUrl || null,
      matchedTitle: itunesResult?.trackName || itunesResult?.collectionName || lookupTerm,
      description: itunesResult?.longDescription || null,
    };
    trailerCache.set(cacheKey, payload);

    res.json({
      youtubeId: payload.youtubeId,
      previewUrl: payload.previewUrl,
      matchedTitle: payload.matchedTitle,
      description: payload.description,
    });
  } catch {
    res.json({ youtubeId: null, previewUrl: null });
  }
});

// ==================== Subtitles Search & Track Fetch ====================
interface SubtitleTrackOption {
  id: string;
  lang: string;
  langLabel: string;
  fileName: string;
  releaseFormat?: string;
  fps?: number;
  downloadUrl: string;
}

const ISO3_MAP: Record<string, string[]> = {
  all: [],
  en: ['eng'],
  es: ['spa'],
  fr: ['fre', 'fra'],
  de: ['ger', 'deu'],
  it: ['ita'],
  pt: ['por', 'pob'],
  ar: ['ara'],
  tr: ['tur'],
  nl: ['nld', 'dut'],
  pl: ['pol'],
  hi: ['hin'],
};

const ISO3_LABEL: Record<string, string> = {
  eng: 'English',
  spa: 'Spanish',
  fre: 'French',
  fra: 'French',
  ger: 'German',
  deu: 'German',
  ita: 'Italian',
  por: 'Portuguese',
  pob: 'Portuguese (BR)',
  ara: 'Arabic',
  tur: 'Turkish',
  nld: 'Dutch',
  dut: 'Dutch',
  pol: 'Polish',
  hin: 'Hindi',
  rus: 'Russian',
  fas: 'Persian',
  ron: 'Romanian',
  vie: 'Vietnamese',
  swe: 'Swedish',
  nor: 'Norwegian',
  dan: 'Danish',
  fin: 'Finnish',
  ell: 'Greek',
  heb: 'Hebrew',
  kor: 'Korean',
  jpn: 'Japanese',
  chi: 'Chinese',
};

const subtitleSearchCache = new Map<
  string,
  {
    fetchedAt: number;
    matchedTitle: string | null;
    imdbId: string | null;
    tracks: SubtitleTrackOption[];
  }
>();

app.get('/api/subtitles/search', async (req: Request, res: Response) => {
  try {
    const rawTitle = typeof req.query.title === 'string' ? req.query.title.trim() : '';
    const mediaType = req.query.type === 'series' ? 'series' : 'movie';
    const lang = typeof req.query.lang === 'string' ? req.query.lang.trim().toLowerCase() : 'all';
    const season = Number(req.query.season || 0);
    const episode = Number(req.query.episode || 0);

    if (!rawTitle) {
      res.status(400).json({ error: 'Title is required.', tracks: [] });
      return;
    }

    const cleanTitle = rawTitle
      .replace(/^[A-Z]{2,3}\s*[:|-]\s*/i, '')
      .replace(/S\d{1,2}E\d{1,2}.*$/i, '')
      .replace(/\(\d{4}\)|\[[^\]]+\]|\b(4K|UHD|FHD|HD|SD|1080p|720p|CAM|TS|HEVC|MULTI|EN)\b/gi, '')
      .replace(/\s+/g, ' ')
      .trim();

    const lookupTitle = cleanTitle || rawTitle;
    const cacheKey = `${mediaType}|${lookupTitle.toLowerCase()}|${season}|${episode}`;
    let entry = subtitleSearchCache.get(cacheKey);

    if (!entry || Date.now() - entry.fetchedAt > 30 * 60 * 1000) {
      let imdbId: string | null = null;
      let matchedTitle: string | null = lookupTitle;
      const tracks: SubtitleTrackOption[] = [];

      try {
        const metaUrl = `https://v3-cinemeta.strem.io/catalog/${mediaType}/top/search=${encodeURIComponent(lookupTitle)}.json`;
        const metaRes = await fetch(metaUrl, {
          headers: PLAYER_HEADERS,
          signal: AbortSignal.timeout(7000),
        });
        if (metaRes.ok) {
          const metaJson = (await metaRes.json()) as {
            metas?: Array<{ imdb_id?: string; id?: string; name?: string; releaseInfo?: string }>;
          };
          const top = metaJson.metas?.[0];
          if (top?.imdb_id || top?.id) {
            imdbId = top.imdb_id || top.id || null;
            matchedTitle = top.name
              ? `${top.name}${top.releaseInfo ? ` (${top.releaseInfo})` : ''}`
              : lookupTitle;
          }
        }
      } catch {
        // Fallback below
      }

      if (imdbId) {
        try {
          const epSuffix =
            mediaType === 'series' && season > 0 && episode > 0
              ? `:${season}:${episode}`
              : '';
          const subUrl = `https://opensubtitles-v3.strem.io/subtitles/${mediaType}/${encodeURIComponent(
            `${imdbId}${epSuffix}`
          )}.json`;
          const subRes = await fetch(subUrl, {
            headers: PLAYER_HEADERS,
            signal: AbortSignal.timeout(8000),
          });
          if (subRes.ok) {
            const subJson = (await subRes.json()) as {
              subtitles?: Array<{
                id?: string;
                url?: string;
                lang?: string;
                subtitleFileName?: string;
                movieReleaseName?: string;
                releaseFormat?: string;
                fpsMilli?: number;
              }>;
            };
            for (const s of subJson.subtitles || []) {
              if (!s.url || !s.lang) continue;
              const code = s.lang.toLowerCase();
              tracks.push({
                id: String(s.id || s.url),
                lang: code,
                langLabel: ISO3_LABEL[code] || code.toUpperCase(),
                fileName:
                  s.subtitleFileName || s.movieReleaseName || `${lookupTitle}.${code}.srt`,
                releaseFormat: s.releaseFormat,
                fps: s.fpsMilli ? Number((s.fpsMilli / 1000).toFixed(3)) : undefined,
                downloadUrl: s.url,
              });
            }
          }
        } catch {
          // Ignore OpenSubtitles addon timeout
        }
      }

      if (subtitleSearchCache.size >= 100) {
        const oldest = subtitleSearchCache.keys().next().value;
        if (oldest) subtitleSearchCache.delete(oldest);
      }
      entry = { fetchedAt: Date.now(), matchedTitle, imdbId, tracks };
      subtitleSearchCache.set(cacheKey, entry);
    }

    const desiredIso3 = ISO3_MAP[lang] || [];
    const filteredTracks =
      desiredIso3.length > 0
        ? entry.tracks.filter((t) => desiredIso3.includes(t.lang))
        : entry.tracks;

    res.json({
      matchedTitle: entry.matchedTitle,
      imdbId: entry.imdbId,
      tracks: (filteredTracks.length > 0 ? filteredTracks : entry.tracks).slice(0, 50),
      totalAvailable: entry.tracks.length,
    });
  } catch (err) {
    res.status(502).json({
      error: err instanceof Error ? err.message : 'Subtitle search failed.',
      tracks: [],
    });
  }
});

app.post('/api/subtitles/fetch', async (req: Request, res: Response) => {
  try {
    const { url } = req.body ?? {};
    if (!url || typeof url !== 'string') {
      res.status(400).json({ error: 'Subtitle URL is required.' });
      return;
    }
    const target = validateExternalUrl(url);
    const upstream = await fetch(target.toString(), {
      headers: PLAYER_HEADERS,
      redirect: 'follow',
      signal: AbortSignal.timeout(12000),
    });
    if (!upstream.ok) {
      res.status(upstream.status).json({ error: `Subtitle download returned HTTP ${upstream.status}` });
      return;
    }
    const text = await upstream.text();
    const format = text.trimStart().startsWith('WEBVTT') ? 'vtt' : 'srt';
    res.json({ content: text, format });
  } catch (err) {
    res.status(502).json({
      error: err instanceof Error ? err.message : 'Failed to fetch subtitle track.',
    });
  }
});

interface SportsBroadcastInfo {
  channel: string;
  country: string;
  source: 'live-feed' | 'rights-guide';
}

interface SportsEventItem {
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

const REGION_TO_COUNTRY: Record<string, string> = {
  us: 'United States',
  usa: 'United States',
  uk: 'United Kingdom',
  gb: 'United Kingdom',
  ca: 'Canada',
  au: 'Australia',
  ie: 'Ireland',
  es: 'Spain',
  it: 'Italy',
  de: 'Germany',
  fr: 'France',
  nl: 'Netherlands',
  pt: 'Portugal',
  mx: 'Mexico',
  br: 'Brazil',
  in: 'India',
  global: 'Global',
};

const LEAGUE_BROADCAST_RIGHTS: Record<string, SportsBroadcastInfo[]> = {
  'eng.1': [
    { channel: 'Sky Sports Premier League', country: 'United Kingdom', source: 'rights-guide' },
    { channel: 'TNT Sports 1', country: 'United Kingdom', source: 'rights-guide' },
    { channel: 'Peacock', country: 'United States', source: 'rights-guide' },
    { channel: 'USA Network / NBC', country: 'United States', source: 'rights-guide' },
    { channel: 'Fubo Sports Network', country: 'Canada', source: 'rights-guide' },
    { channel: 'beIN Sports English 1', country: 'MENA', source: 'rights-guide' },
    { channel: 'Optus Sport', country: 'Australia', source: 'rights-guide' },
  ],
  'eng.2': [
    { channel: 'Sky Sports Football', country: 'United Kingdom', source: 'rights-guide' },
    { channel: 'Paramount+', country: 'United States', source: 'rights-guide' },
    { channel: 'DAZN', country: 'Canada', source: 'rights-guide' },
    { channel: 'beIN Sports', country: 'MENA', source: 'rights-guide' },
  ],
  'sco.1': [
    { channel: 'Sky Sports Football', country: 'United Kingdom', source: 'rights-guide' },
    { channel: 'Premier Sports', country: 'United Kingdom', source: 'rights-guide' },
    { channel: 'Paramount+', country: 'United States', source: 'rights-guide' },
  ],
  'esp.1': [
    { channel: 'Premier Sports / LaLigaTV', country: 'United Kingdom', source: 'rights-guide' },
    { channel: 'ESPN+ / ESPN Deportes', country: 'United States', source: 'rights-guide' },
    { channel: 'TSN+', country: 'Canada', source: 'rights-guide' },
    { channel: 'Movistar LaLiga', country: 'Spain', source: 'rights-guide' },
    { channel: 'beIN Sports', country: 'MENA', source: 'rights-guide' },
  ],
  'ita.1': [
    { channel: 'TNT Sports', country: 'United Kingdom', source: 'rights-guide' },
    { channel: 'Paramount+', country: 'United States', source: 'rights-guide' },
    { channel: 'DAZN Italy', country: 'Italy', source: 'rights-guide' },
    { channel: 'Fubo Sports', country: 'Canada', source: 'rights-guide' },
  ],
  'ger.1': [
    { channel: 'Sky Sports Football', country: 'United Kingdom', source: 'rights-guide' },
    { channel: 'ESPN+', country: 'United States', source: 'rights-guide' },
    { channel: 'DAZN Canada', country: 'Canada', source: 'rights-guide' },
    { channel: 'Sky Sport Bundesliga', country: 'Germany', source: 'rights-guide' },
  ],
  'fra.1': [
    { channel: 'Ligue 1 Pass', country: 'United Kingdom', source: 'rights-guide' },
    { channel: 'beIN Sports USA', country: 'United States', source: 'rights-guide' },
    { channel: 'DAZN France', country: 'France', source: 'rights-guide' },
    { channel: 'beIN Sports', country: 'MENA', source: 'rights-guide' },
  ],
  'uefa.champions': [
    { channel: 'TNT Sports 1 / 2', country: 'United Kingdom', source: 'rights-guide' },
    { channel: 'Paramount+ / CBS Sports', country: 'United States', source: 'rights-guide' },
    { channel: 'DAZN Canada', country: 'Canada', source: 'rights-guide' },
    { channel: 'beIN Sports 1', country: 'MENA', source: 'rights-guide' },
    { channel: 'Stan Sport', country: 'Australia', source: 'rights-guide' },
  ],
  'ned.1': [
    { channel: 'ESPN+ / GolTV', country: 'United States', source: 'rights-guide' },
    { channel: 'ESPN Netherlands', country: 'Netherlands', source: 'rights-guide' },
  ],
  'usa.1': [
    { channel: 'MLS Season Pass (Apple TV)', country: 'Global', source: 'rights-guide' },
    { channel: 'FS1 / FOX', country: 'United States', source: 'rights-guide' },
    { channel: 'TSN / RDS', country: 'Canada', source: 'rights-guide' },
  ],
  nfl: [
    { channel: 'Sky Sports NFL', country: 'United Kingdom', source: 'rights-guide' },
    { channel: 'DAZN NFL Game Pass', country: 'Global', source: 'rights-guide' },
    { channel: 'TSN / CTV', country: 'Canada', source: 'rights-guide' },
  ],
  nba: [
    { channel: 'TNT Sports', country: 'United Kingdom', source: 'rights-guide' },
    { channel: 'NBA League Pass', country: 'Global', source: 'rights-guide' },
    { channel: 'TSN / Sportsnet', country: 'Canada', source: 'rights-guide' },
  ],
  nhl: [
    { channel: 'Premier Sports', country: 'United Kingdom', source: 'rights-guide' },
    { channel: 'Sportsnet / NHL Live', country: 'Canada', source: 'rights-guide' },
  ],
  ufc: [
    { channel: 'TNT Sports 1', country: 'United Kingdom', source: 'rights-guide' },
    { channel: 'ESPN+ / Paramount+', country: 'United States', source: 'rights-guide' },
    { channel: 'Sportsnet', country: 'Canada', source: 'rights-guide' },
  ],
  pfl: [
    { channel: 'DAZN', country: 'United Kingdom', source: 'rights-guide' },
    { channel: 'ESPN+', country: 'United States', source: 'rights-guide' },
  ],
};

function expandBroadcasterRights(rawStation: string): SportsBroadcastInfo[] {
  const s = rawStation.toLowerCase();
  const out: SportsBroadcastInfo[] = [];
  if (s.includes('dazn')) {
    out.push({ channel: 'DAZN', country: 'United Kingdom', source: 'live-feed' });
    out.push({ channel: 'DAZN', country: 'United States', source: 'live-feed' });
    out.push({ channel: 'DAZN', country: 'Canada', source: 'live-feed' });
    out.push({ channel: 'DAZN', country: 'Global', source: 'live-feed' });
  }
  if (s.includes('sky sports')) {
    out.push({ channel: 'Sky Sports Main Event / Action', country: 'United Kingdom', source: 'live-feed' });
    out.push({ channel: 'Sky Sports Arena', country: 'Ireland', source: 'live-feed' });
  }
  if (s.includes('espn')) {
    out.push({ channel: 'ESPN / ESPN+', country: 'United States', source: 'live-feed' });
    out.push({ channel: 'Sky Sports', country: 'United Kingdom', source: 'rights-guide' });
  }
  if (s.includes('tnt')) {
    out.push({ channel: 'TNT Sports 1', country: 'United Kingdom', source: 'live-feed' });
  }
  if (s.includes('prime') || s.includes('amazon')) {
    out.push({ channel: 'Amazon Prime Video', country: 'United Kingdom', source: 'live-feed' });
    out.push({ channel: 'Amazon Prime Video', country: 'United States', source: 'live-feed' });
  }
  if (s.includes('netflix')) {
    out.push({ channel: 'Netflix', country: 'Global', source: 'live-feed' });
  }
  if (s.includes('paramount')) {
    out.push({ channel: 'Paramount+', country: 'United States', source: 'live-feed' });
  }
  if (out.length === 0 && rawStation.trim()) {
    out.push({ channel: rawStation.trim(), country: 'International', source: 'live-feed' });
  }
  return out;
}

function dedupeBroadcasts(list: SportsBroadcastInfo[]): SportsBroadcastInfo[] {
  const seen = new Set<string>();
  const res: SportsBroadcastInfo[] = [];
  for (const item of list) {
    const key = `${item.country.toLowerCase()}|${item.channel.toLowerCase()}`;
    if (!seen.has(key)) {
      seen.add(key);
      res.push(item);
    }
  }
  return res;
}

interface EspnCompetition {
  date?: string;
  status?: {
    type?: {
      state?: string;
      shortDetail?: string;
      description?: string;
    };
  };
  venue?: {
    fullName?: string;
    address?: { city?: string; country?: string };
  };
  competitors?: Array<{
    homeAway?: string;
    score?: string;
    team?: { shortDisplayName?: string; displayName?: string };
  }>;
  geoBroadcasts?: Array<{
    media?: { shortName?: string };
    region?: string;
    market?: { type?: string };
  }>;
  broadcasts?: Array<{
    names?: string[];
    market?: string;
  }>;
}

interface EspnScoreboardResponse {
  leagues?: Array<{
    name?: string;
    shortName?: string;
    calendar?: Array<string | { startDate?: string }>;
  }>;
  events?: Array<{
    id?: string;
    name?: string;
    shortName?: string;
    date?: string;
    competitions?: EspnCompetition[];
  }>;
}

function mapEspnEvents(
  data: EspnScoreboardResponse,
  sport: SportsEventItem['sport'],
  rightsKey: string,
  fallbackLeague: string
): SportsEventItem[] {
  const leagueName = data.leagues?.[0]?.shortName || data.leagues?.[0]?.name || fallbackLeague;
  const fallbackRights = LEAGUE_BROADCAST_RIGHTS[rightsKey] || [];
  const items: SportsEventItem[] = [];

  for (const ev of data.events || []) {
    const comp = ev.competitions?.[0];
    const state = comp?.status?.type?.state || 'pre';
    const status: SportsEventItem['status'] =
      state === 'in' ? 'live' : state === 'post' ? 'finished' : 'upcoming';

    const liveBroadcasts: SportsBroadcastInfo[] = [];
    for (const gb of comp?.geoBroadcasts || []) {
      const chName = gb.media?.shortName;
      if (!chName) continue;
      const reg = (gb.region || 'us').toLowerCase();
      liveBroadcasts.push({
        channel: chName,
        country: REGION_TO_COUNTRY[reg] || reg.toUpperCase(),
        source: 'live-feed',
      });
    }
    for (const b of comp?.broadcasts || []) {
      for (const name of b.names || []) {
        liveBroadcasts.push({
          channel: name,
          country: 'United States',
          source: 'live-feed',
        });
      }
    }

    const home = comp?.competitors?.find((c) => c.homeAway === 'home');
    const away = comp?.competitors?.find((c) => c.homeAway === 'away');
    const venueParts = [comp?.venue?.fullName, comp?.venue?.address?.city, comp?.venue?.address?.country].filter(Boolean);

    items.push({
      id: `${rightsKey}-${ev.id || ev.name}`,
      sport,
      league: leagueName,
      title: ev.name || ev.shortName || 'Sports Event',
      homeTeam: home?.team?.shortDisplayName || home?.team?.displayName,
      awayTeam: away?.team?.shortDisplayName || away?.team?.displayName,
      homeScore: home?.score,
      awayScore: away?.score,
      status,
      statusText:
        comp?.status?.type?.shortDetail ||
        comp?.status?.type?.description ||
        (status === 'live' ? 'Live' : 'Scheduled'),
      startTimeIso: ev.date || comp?.date || new Date().toISOString(),
      venue: venueParts.join(', ') || undefined,
      eventCountry: comp?.venue?.address?.country || undefined,
      broadcasts: dedupeBroadcasts([...liveBroadcasts, ...fallbackRights]),
    });
  }

  return items;
}

function parseFightNightsDate(rawDateStr: string): string {
  // Format examples: "SAT, DEC 19, 2026 - 2PM ET • 1PM CT • 11AM PT • 7PM UK"
  // or "SAT, JAN 30, 2027"
  const m = rawDateStr.match(
    /(JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEP|OCT|NOV|DEC)\s+(\d{1,2}),\s+(\d{4})(?:.*?(\d{1,2})(?::(\d{2}))?\s*(AM|PM)\s+ET)?/i
  );
  if (!m) return new Date(Date.now() + 86400_000).toISOString();
  const months: Record<string, number> = {
    JAN: 0, FEB: 1, MAR: 2, APR: 3, MAY: 4, JUN: 5,
    JUL: 6, AUG: 7, SEP: 8, OCT: 9, NOV: 10, DEC: 11,
  };
  const mo = months[m[1].toUpperCase()] ?? 0;
  const day = Number(m[2]);
  const yr = Number(m[3]);
  let hr = m[4] ? Number(m[4]) : 19; // default 7 PM ET if time TBA
  const min = m[5] ? Number(m[5]) : 0;
  const ampm = m[6]?.toUpperCase();
  if (ampm === 'PM' && hr < 12) hr += 12;
  if (ampm === 'AM' && hr === 12) hr = 0;
  // Convert ET (UTC-5 in winter) to UTC
  const utcMs = Date.UTC(yr, mo, day, hr + 5, min, 0);
  return new Date(utcMs).toISOString();
}

async function fetchUpcomingBoxing(): Promise<SportsEventItem[]> {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);
    const r = await fetch('https://fightnights.com/upcoming-boxing-schedule', {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; CoybIPTV/1.0)',
        Accept: 'text/html',
      },
      signal: controller.signal,
    });
    clearTimeout(timeout);
    if (!r.ok) return [];
    const html = await r.text();

    const cards = html.split('<h2 class="h5 fw-bold text-white mb-1">').slice(1);
    const events: SportsEventItem[] = [];

    for (let i = 0; i < Math.min(cards.length, 24); i++) {
      const chunk = cards[i];
      const titleRaw = chunk.split('</h2>')[0] || '';
      const title = decodeXmlEntities(titleRaw.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '));
      if (!title || /cancelled|postponed/i.test(title)) continue;

      const dateMatch = chunk.match(/style="color:#d4a017;">([\s\S]*?)<\/div>/i);
      const dateStr = dateMatch ? decodeXmlEntities(dateMatch[1].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')) : '';

      const geoMatch = chunk.match(/bi-geo-alt-fill[^>]*><\/i>([\s\S]*?)<\/div>/i);
      const venueRaw = geoMatch
        ? decodeXmlEntities(geoMatch[1].replace(/<[^>]+>/g, ' ').replace(/[\u{1F1E6}-\u{1F1FF}]{2}/gu, '').replace(/\s+/g, ' '))
        : undefined;

      const tvMatch = chunk.match(/bi-play-btn-fill[^>]*><\/i>([\s\S]*?)<\/div>/i);
      const tvRaw = tvMatch ? decodeXmlEntities(tvMatch[1].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')) : '';
      const cleanBroadcaster = tvRaw.replace(/^Included with\s+/i, '').trim();

      const broadcasts = cleanBroadcaster
        ? expandBroadcasterRights(cleanBroadcaster)
        : [
            { channel: 'DAZN / Sky Sports Box Office', country: 'United Kingdom', source: 'rights-guide' as const },
            { channel: 'ESPN+ / DAZN', country: 'United States', source: 'rights-guide' as const },
          ];

      const startIso = parseFightNightsDate(dateStr);
      events.push({
        id: `boxing-${i}-${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
        sport: 'boxing',
        league: 'World Boxing',
        title,
        status: 'upcoming',
        statusText: dateStr.split('•')[0]?.trim() || 'Upcoming Bout',
        startTimeIso: startIso,
        venue: venueRaw,
        broadcasts: dedupeBroadcasts(broadcasts),
      });
    }

    return events;
  } catch {
    return [];
  }
}

let sportsCache: { fetchedAt: number; events: SportsEventItem[] } | null = null;

async function fetchEspnScoreboardWithUpcoming(
  espnPath: string,
  sport: SportsEventItem['sport'],
  rightsKey: string,
  fallbackLeague: string,
  includeUpcomingDays = 0
): Promise<SportsEventItem[]> {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 9000);
    const res = await fetch(`https://site.api.espn.com/apis/site/v2/sports/${espnPath}/scoreboard`, {
      signal: controller.signal,
    });
    clearTimeout(timeout);
    if (!res.ok) return [];
    const data = (await res.json()) as EspnScoreboardResponse;
    let items = mapEspnEvents(data, sport, rightsKey, fallbackLeague);

    if (includeUpcomingDays > 0 && Array.isArray(data.leagues?.[0]?.calendar)) {
      const nowCutoff = Date.now() - 12 * 3600 * 1000;
      const upcomingDates: string[] = [];
      for (const entry of data.leagues[0].calendar) {
        const iso = typeof entry === 'string' ? entry : entry?.startDate;
        if (!iso) continue;
        const ts = Date.parse(iso);
        if (!Number.isNaN(ts) && ts >= nowCutoff) {
          const yyyymmdd = iso.slice(0, 10).replace(/-/g, '');
          if (!upcomingDates.includes(yyyymmdd)) {
            upcomingDates.push(yyyymmdd);
          }
        }
        if (upcomingDates.length >= includeUpcomingDays) break;
      }

      const extraResponses = await Promise.all(
        upcomingDates.map(async (dStr) => {
          try {
            const r2 = await fetch(
              `https://site.api.espn.com/apis/site/v2/sports/${espnPath}/scoreboard?dates=${dStr}`
            );
            if (!r2.ok) return [];
            const d2 = (await r2.json()) as EspnScoreboardResponse;
            return mapEspnEvents(d2, sport, rightsKey, fallbackLeague);
          } catch {
            return [];
          }
        })
      );
      for (const list of extraResponses) {
        items = items.concat(list);
      }
    }

    const seen = new Set<string>();
    return items.filter((it) => {
      if (seen.has(it.id)) return false;
      seen.add(it.id);
      return true;
    });
  } catch {
    return [];
  }
}

app.get('/api/sports', async (_req: Request, res: Response) => {
  try {
    const nowMs = Date.now();
    if (sportsCache && nowMs - sportsCache.fetchedAt < 10 * 60 * 1000) {
      res.json({
        events: sportsCache.events,
        updatedAt: new Date(sportsCache.fetchedAt).toISOString(),
      });
      return;
    }

    const groups = await Promise.all([
      fetchEspnScoreboardWithUpcoming('soccer/eng.1', 'football', 'eng.1', 'Premier League', 2),
      fetchEspnScoreboardWithUpcoming('soccer/eng.2', 'football', 'eng.2', 'EFL Championship', 2),
      fetchEspnScoreboardWithUpcoming('soccer/sco.1', 'football', 'sco.1', 'Scottish Premiership', 2),
      fetchEspnScoreboardWithUpcoming('soccer/esp.1', 'football', 'esp.1', 'La Liga', 2),
      fetchEspnScoreboardWithUpcoming('soccer/ita.1', 'football', 'ita.1', 'Serie A', 2),
      fetchEspnScoreboardWithUpcoming('soccer/ger.1', 'football', 'ger.1', 'Bundesliga', 2),
      fetchEspnScoreboardWithUpcoming('soccer/fra.1', 'football', 'fra.1', 'Ligue 1', 1),
      fetchEspnScoreboardWithUpcoming('soccer/uefa.champions', 'football', 'uefa.champions', 'UEFA Champions League', 1),
      fetchEspnScoreboardWithUpcoming('soccer/ned.1', 'football', 'ned.1', 'Eredivisie', 1),
      fetchEspnScoreboardWithUpcoming('soccer/usa.1', 'football', 'usa.1', 'MLS', 0),
      fetchUpcomingBoxing(),
      fetchEspnScoreboardWithUpcoming('mma/ufc', 'mma', 'ufc', 'UFC', 2),
      fetchEspnScoreboardWithUpcoming('mma/pfl', 'mma', 'pfl', 'PFL MMA', 0),
      fetchEspnScoreboardWithUpcoming('football/nfl', 'nfl', 'nfl', 'NFL', 0),
      fetchEspnScoreboardWithUpcoming('basketball/nba', 'nba', 'nba', 'NBA', 0),
      fetchEspnScoreboardWithUpcoming('hockey/nhl', 'nhl', 'nhl', 'NHL', 0),
    ]);

    const allEvents = groups.flat();

    // Sort: Live first, then upcoming chronologically, then recently finished
    const rankStatus = (s: SportsEventItem['status']) =>
      s === 'live' ? 0 : s === 'upcoming' ? 1 : 2;

    allEvents.sort((a, b) => {
      const sr = rankStatus(a.status) - rankStatus(b.status);
      if (sr !== 0) return sr;
      const ta = Date.parse(a.startTimeIso) || 0;
      const tb = Date.parse(b.startTimeIso) || 0;
      return a.status === 'finished' ? tb - ta : ta - tb;
    });

    sportsCache = { fetchedAt: nowMs, events: allEvents };
    res.json({
      events: allEvents,
      updatedAt: new Date(nowMs).toISOString(),
    });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to fetch live sports schedule.',
      events: [],
    });
  }
});

// ==================== Server Cache Management ====================
interface RetroGameCatalogItem {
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

interface ResolvedRomPayload {
  identifier: string;
  title: string;
  core: string;
  systemLabel: string;
  fileName: string;
  fileSize: number;
  romUrl: string;
}

const gamesCatalogCache = new Map<
  string,
  { fetchedAt: number; total: number; items: RetroGameCatalogItem[] }
>();
const gameResolveCache = new Map<
  string,
  { fetchedAt: number; data: ResolvedRomPayload }
>();

app.post('/api/cache/clear', (_req: Request, res: Response) => {
  const cleared = {
    epg: epgCache.size,
    trailer: trailerCache.size,
    subtitles: subtitleSearchCache.size,
    gamesCatalog: gamesCatalogCache.size,
    gamesResolved: gameResolveCache.size,
    sports: sportsCache ? 1 : 0,
  };
  epgCache.clear();
  trailerCache.clear();
  subtitleSearchCache.clear();
  gamesCatalogCache.clear();
  gameResolveCache.clear();
  sportsCache = null;
  res.json({ ok: true, cleared });
});

// ==================== Retro Games Catalog & ROM Proxy ====================
const SYSTEM_LABELS: Record<string, string> = {
  arcade: 'Arcade',
  mame2003_plus: 'Arcade (MAME)',
  fbneo: 'Arcade (FBNeo)',
  nes: 'NES',
  snes: 'SNES',
  segaMD: 'Sega Genesis',
  gba: 'Game Boy Advance',
  gb: 'Game Boy',
  atari2600: 'Atari 2600',
  atari7800: 'Atari 7800',
  n64: 'Nintendo 64',
  segaGG: 'Game Gear',
  segaMS: 'Master System',
  sega32x: 'Sega 32X',
  pce: 'PC Engine',
  lynx: 'Atari Lynx',
  coleco: 'ColecoVision',
};

function mapArchiveEmulatorToCore(
  emulatorRaw?: string,
  extRaw?: string,
  collectionRaw?: string
): { system: string; core: string; systemLabel: string } {
  const emu = (emulatorRaw || '').toLowerCase().trim();
  const ext = (extRaw || '').toLowerCase().replace(/^\./, '').trim();
  const col = (collectionRaw || '').toLowerCase();

  if (emu === 'nes' || emu === 'fceux' || ext === 'nes') {
    return { system: 'nes', core: 'nes', systemLabel: 'NES' };
  }
  if (emu === 'snes' || emu === 'snes9x' || ext === 'sfc' || ext === 'smc') {
    return { system: 'snes', core: 'snes', systemLabel: 'SNES' };
  }
  if (emu === 'genesis' || emu === 'megadriv' || emu === 'gen' || ext === 'gen' || ext === 'md') {
    return { system: 'genesis', core: 'segaMD', systemLabel: 'Sega Genesis' };
  }
  if (emu === '32x' || emu === 'sega32x' || ext === '32x') {
    return { system: 'genesis', core: 'sega32x', systemLabel: 'Sega 32X' };
  }
  if (emu === 'gba' || ext === 'gba') {
    return { system: 'gba', core: 'gba', systemLabel: 'Game Boy Advance' };
  }
  if (emu === 'gb' || emu === 'gbc' || emu === 'gameboy' || ext === 'gb' || ext === 'gbc') {
    return { system: 'gb', core: 'gb', systemLabel: 'Game Boy' };
  }
  if (emu === 'a2600' || emu === 'atari2600' || ext === 'a26' || col.includes('atari_2600')) {
    return { system: 'atari2600', core: 'atari2600', systemLabel: 'Atari 2600' };
  }
  if (emu === 'a7800' || emu === 'atari7800' || ext === 'a78') {
    return { system: 'atari2600', core: 'atari7800', systemLabel: 'Atari 7800' };
  }
  if (emu === 'gamegear' || emu === 'gg' || ext === 'gg') {
    return { system: 'gamegear', core: 'segaGG', systemLabel: 'Game Gear' };
  }
  if (emu === 'sms' || emu === 'mastersystem' || ext === 'sms') {
    return { system: 'sms', core: 'segaMS', systemLabel: 'Master System' };
  }
  if (emu === 'n64' || ext === 'z64' || ext === 'n64' || ext === 'v64') {
    return { system: 'n64', core: 'n64', systemLabel: 'Nintendo 64' };
  }
  if (emu === 'pce' || emu === 'tg16' || ext === 'pce') {
    return { system: 'pce', core: 'pce', systemLabel: 'PC Engine' };
  }
  if (emu === 'lynx' || ext === 'lnx') {
    return { system: 'lynx', core: 'lynx', systemLabel: 'Atari Lynx' };
  }
  if (emu === 'coleco' || ext === 'col') {
    return { system: 'coleco', core: 'coleco', systemLabel: 'ColecoVision' };
  }
  if (col.includes('internetarcade') || ext === 'zip') {
    return { system: 'arcade', core: 'mame2003_plus', systemLabel: 'Arcade' };
  }
  return { system: 'genesis', core: 'segaMD', systemLabel: 'Console ROM' };
}

function buildArchiveCatalogQuery(system: string, search: string): string {
  const parts: string[] = [];

  if (system === 'arcade') {
    parts.push('collection:internetarcade');
  } else if (system === 'atari2600') {
    parts.push('(collection:atari_2600_library OR (collection:consolelivingroom AND emulator:a2600))');
  } else if (system === 'nes') {
    parts.push('((collection:consolelivingroom AND (emulator:nes OR emulator_ext:nes)) OR (mediatype:software AND emulator_ext:nes))');
  } else if (system === 'snes') {
    parts.push('(collection:consolelivingroom AND (emulator:snes OR emulator_ext:(smc OR sfc)))');
  } else if (system === 'genesis') {
    parts.push('((collection:consolelivingroom OR collection:sega_genesis_library) AND (emulator:(genesis OR megadriv) OR emulator_ext:(bin OR gen OR md)))');
  } else if (system === 'gba') {
    parts.push('(mediatype:software AND (emulator:gba OR emulator_ext:gba))');
  } else if (system === 'gb') {
    parts.push('(mediatype:software AND (emulator:(gb OR gbc OR gameboy) OR emulator_ext:(gb OR gbc)))');
  } else if (system === 'gamegear') {
    parts.push('(collection:consolelivingroom AND emulator:gamegear)');
  } else if (system === 'sms') {
    parts.push('(collection:consolelivingroom AND emulator:sms)');
  } else if (system === 'n64') {
    parts.push('(mediatype:software AND (emulator:n64 OR emulator_ext:(z64 OR n64)))');
  } else {
    parts.push(
      '((collection:consolelivingroom AND emulator_ext:(nes OR smc OR sfc OR gba OR gbc OR gb OR bin OR gen OR md OR z64)) OR collection:internetarcade OR collection:atari_2600_library)'
    );
  }

  const trimmed = search.trim();
  if (trimmed) {
    const safeWords = trimmed
      .replace(/["'():\\]/g, ' ')
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 6);
    if (safeWords.length > 0) {
      parts.push(`title:(${safeWords.join(' AND ')})`);
    }
  }

  return parts.join(' AND ');
}

app.get('/api/games/catalog', async (req: Request, res: Response) => {
  try {
    const system = typeof req.query.system === 'string' ? req.query.system.trim().toLowerCase() : 'all';
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const page = Math.max(1, Math.min(200, Number(req.query.page) || 1));
    const limit = Math.max(12, Math.min(60, Number(req.query.limit) || 36));

    const cacheKey = `${system}|${q.toLowerCase()}|${page}|${limit}`;
    const cached = gamesCatalogCache.get(cacheKey);
    if (cached && Date.now() - cached.fetchedAt < 15 * 60 * 1000) {
      res.json({
        items: cached.items,
        total: cached.total,
        page,
        limit,
      });
      return;
    }

    const archiveQuery = buildArchiveCatalogQuery(system, q);
    const searchUrl = new URL('https://archive.org/advancedsearch.php');
    searchUrl.searchParams.set('q', archiveQuery);
    searchUrl.searchParams.append('fl[]', 'identifier');
    searchUrl.searchParams.append('fl[]', 'title');
    searchUrl.searchParams.append('fl[]', 'year');
    searchUrl.searchParams.append('fl[]', 'downloads');
    searchUrl.searchParams.append('fl[]', 'emulator');
    searchUrl.searchParams.append('fl[]', 'emulator_ext');
    searchUrl.searchParams.append('fl[]', 'collection');
    searchUrl.searchParams.append('sort[]', 'downloads desc');
    searchUrl.searchParams.set('rows', String(limit));
    searchUrl.searchParams.set('page', String(page));
    searchUrl.searchParams.set('output', 'json');

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12000);
    const upstream = await fetch(searchUrl.toString(), {
      headers: PLAYER_HEADERS,
      signal: controller.signal,
    });
    clearTimeout(timeout);

    if (!upstream.ok) {
      throw new Error(`Game catalog responded with HTTP ${upstream.status}`);
    }

    const data = (await upstream.json()) as {
      response?: {
        numFound?: number;
        docs?: Array<{
          identifier?: string;
          title?: string | string[];
          year?: string | number;
          downloads?: number;
          emulator?: string;
          emulator_ext?: string;
          collection?: string | string[];
        }>;
      };
    };

    const total = Number(data.response?.numFound || 0);
    const docs = data.response?.docs || [];
    const items: RetroGameCatalogItem[] = [];

    for (const doc of docs) {
      if (!doc.identifier) continue;
      const rawTitle = Array.isArray(doc.title) ? doc.title[0] : doc.title;
      const colStr = Array.isArray(doc.collection) ? doc.collection.join(',') : String(doc.collection || '');
      const mapped = mapArchiveEmulatorToCore(doc.emulator, doc.emulator_ext, colStr);
      items.push({
        identifier: doc.identifier,
        title: (rawTitle || doc.identifier).replace(/^Atari 2600:\s*/i, '').trim(),
        system: mapped.system,
        systemLabel: mapped.systemLabel,
        core: mapped.core,
        year: doc.year ? String(doc.year).slice(0, 4) : undefined,
        downloads: Number(doc.downloads || 0),
        thumbnail: `https://archive.org/services/img/${encodeURIComponent(doc.identifier)}`,
        collection: colStr.split(',')[0] || 'archive',
      });
    }

    if (gamesCatalogCache.size >= 60) {
      const oldestKey = gamesCatalogCache.keys().next().value;
      if (oldestKey) gamesCatalogCache.delete(oldestKey);
    }
    gamesCatalogCache.set(cacheKey, { fetchedAt: Date.now(), total, items });

    res.json({ items, total, page, limit });
  } catch (err) {
    res.status(502).json({
      error: err instanceof Error ? err.message : 'Could not load retro games catalog.',
      items: [],
      total: 0,
    });
  }
});

app.get('/api/games/resolve/:identifier', async (req: Request, res: Response) => {
  try {
    const identifier = String(req.params.identifier || '').trim();
    if (!identifier || !/^[a-zA-Z0-9._-]+$/.test(identifier)) {
      res.status(400).json({ error: 'Invalid game identifier.' });
      return;
    }

    const cached = gameResolveCache.get(identifier);
    if (cached && Date.now() - cached.fetchedAt < 30 * 60 * 1000) {
      res.json(cached.data);
      return;
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12000);
    const metaRes = await fetch(`https://archive.org/metadata/${encodeURIComponent(identifier)}`, {
      headers: PLAYER_HEADERS,
      signal: controller.signal,
    });
    clearTimeout(timeout);

    if (!metaRes.ok) {
      throw new Error(`Archive metadata returned HTTP ${metaRes.status}`);
    }

    const meta = (await metaRes.json()) as {
      metadata?: {
        title?: string | string[];
        emulator?: string;
        emulator_ext?: string;
        collection?: string | string[];
      };
      files?: Array<{ name?: string; size?: string | number; format?: string }>;
    };

    const romExtRegex = /\.(nes|sfc|smc|gba|gbc|gb|md|gen|32x|bin|a26|a78|z64|n64|v64|gg|sms|pce|col|lnx|zip)$/i;
    const files = (meta.files || []).filter(
      (f) =>
        f.name &&
        romExtRegex.test(f.name) &&
        !/_meta\.|_files\.|__ia_thumb|bios/i.test(f.name)
    );

    // Prefer uncompressed native ROMs first, then .zip
    files.sort((a, b) => {
      const aZip = /\.zip$/i.test(a.name || '') ? 1 : 0;
      const bZip = /\.zip$/i.test(b.name || '') ? 1 : 0;
      if (aZip !== bZip) return aZip - bZip;
      return (Number(b.size) || 0) - (Number(a.size) || 0);
    });

    const chosen = files[0];
    if (!chosen?.name) {
      res.status(404).json({ error: 'No playable ROM binary was found for this entry.' });
      return;
    }

    const fileExt = chosen.name.split('.').pop() || '';
    const colStr = Array.isArray(meta.metadata?.collection)
      ? meta.metadata.collection.join(',')
      : String(meta.metadata?.collection || '');
    const mapped = mapArchiveEmulatorToCore(
      meta.metadata?.emulator,
      fileExt === 'zip' ? meta.metadata?.emulator_ext || 'zip' : fileExt,
      colStr
    );

    const rawTitle = Array.isArray(meta.metadata?.title)
      ? meta.metadata?.title[0]
      : meta.metadata?.title;

    const payload: ResolvedRomPayload = {
      identifier,
      title: (rawTitle || identifier).trim(),
      core: mapped.core,
      systemLabel: SYSTEM_LABELS[mapped.core] || mapped.systemLabel,
      fileName: chosen.name,
      fileSize: Number(chosen.size || 0),
      romUrl: `/api/games/rom/${encodeURIComponent(identifier)}/${encodeURIComponent(chosen.name)}`,
    };

    if (gameResolveCache.size >= 300) {
      const oldestKey = gameResolveCache.keys().next().value;
      if (oldestKey) gameResolveCache.delete(oldestKey);
    }
    gameResolveCache.set(identifier, { fetchedAt: Date.now(), data: payload });

    res.json(payload);
  } catch (err) {
    res.status(502).json({
      error: err instanceof Error ? err.message : 'Failed to resolve game ROM.',
    });
  }
});

app.get('/api/games/rom/:identifier/:filename', async (req: Request, res: Response) => {
  try {
    const identifier = String(req.params.identifier || '').trim();
    const filename = String(req.params.filename || '').trim();
    if (!identifier || !filename || !/^[a-zA-Z0-9._-]+$/.test(identifier)) {
      res.status(400).send('Invalid ROM request');
      return;
    }

    const upstreamUrl = `https://archive.org/download/${encodeURIComponent(identifier)}/${encodeURIComponent(filename)}`;
    const headers: Record<string, string> = { ...PLAYER_HEADERS };
    if (typeof req.headers.range === 'string') {
      headers.Range = req.headers.range;
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 30000);
    const upstream = await fetch(upstreamUrl, {
      headers,
      redirect: 'follow',
      signal: controller.signal,
    });
    clearTimeout(timeout);

    if (!upstream.ok && upstream.status !== 206) {
      res.status(upstream.status).send(`ROM upstream error (${upstream.status})`);
      return;
    }

    res.status(upstream.status);
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Content-Type', upstream.headers.get('content-type') || 'application/octet-stream');
    const contentLen = upstream.headers.get('content-length');
    if (contentLen) res.setHeader('Content-Length', contentLen);
    const contentRange = upstream.headers.get('content-range');
    if (contentRange) res.setHeader('Content-Range', contentRange);
    const acceptRanges = upstream.headers.get('accept-ranges');
    if (acceptRanges) res.setHeader('Accept-Ranges', acceptRanges);
    res.setHeader('Cache-Control', 'public, max-age=3600');

    if (!upstream.body) {
      const buf = Buffer.from(await upstream.arrayBuffer());
      res.send(buf);
      return;
    }

    const reader = upstream.body.getReader();
    req.on('close', () => {
      reader.cancel().catch(() => {});
    });
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) res.write(Buffer.from(value));
    }
    res.end();
  } catch (err) {
    if (!res.headersSent) {
      res.status(502).send(err instanceof Error ? err.message : 'Failed to stream ROM');
    }
  }
});

// Isolated EmulatorJS frame so WASM cores and phone controller postMessage events run cleanly
app.get('/emulator.html', (req: Request, res: Response) => {
  const core = typeof req.query.core === 'string' ? req.query.core.trim() : 'nes';
  const rom = typeof req.query.rom === 'string' ? req.query.rom.trim() : '';
  const title = typeof req.query.title === 'string' ? req.query.title.trim() : 'Coyb Retro Game';

  const safeCore = /^[a-zA-Z0-9_]+$/.test(core) ? core : 'nes';
  const safeRom =
    rom.startsWith('/api/games/rom/') || rom.startsWith('blob:') ? rom : '';

  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.send(`<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${title.replace(/[<>&"]/g, '')}</title>
  <style>
    html, body {
      margin: 0;
      padding: 0;
      width: 100%;
      height: 100%;
      background: #05080F;
      overflow: hidden;
      font-family: system-ui, sans-serif;
    }
    #game {
      width: 100%;
      height: 100%;
    }
  </style>
</head>
<body>
  <div id="game"></div>
  <script>
    window.EJS_player = '#game';
    window.EJS_core = ${JSON.stringify(safeCore)};
    window.EJS_gameUrl = ${JSON.stringify(safeRom)};
    window.EJS_gameName = ${JSON.stringify(title)};
    window.EJS_pathtodata = 'https://cdn.emulatorjs.org/stable/data/';
    window.EJS_startOnLoaded = true;
    window.EJS_color = '#2563EB';
    window.EJS_backgroundColor = '#05080F';
    window.EJS_AdUrl = '';
    window.EJS_onGameStart = function() {
      try {
        window.parent.postMessage({ source: 'coyb-emulator', status: 'started' }, '*');
      } catch {}
    };
    window.EJS_ready = function() {
      try {
        window.parent.postMessage({ source: 'coyb-emulator', status: 'ready' }, '*');
      } catch {}
    };

    const BUTTON_KEY_FALLBACK = {
      4: { key: 'ArrowUp', keyCode: 38 },
      5: { key: 'ArrowDown', keyCode: 40 },
      6: { key: 'ArrowLeft', keyCode: 37 },
      7: { key: 'ArrowRight', keyCode: 39 },
      8: { key: 'x', keyCode: 88 },
      0: { key: 'z', keyCode: 90 },
      9: { key: 's', keyCode: 83 },
      1: { key: 'a', keyCode: 65 },
      2: { key: 'Shift', keyCode: 16 },
      3: { key: 'Enter', keyCode: 13 },
      10: { key: 'q', keyCode: 81 },
      11: { key: 'e', keyCode: 69 },
    };

    window.addEventListener('message', function(ev) {
      const msg = ev.data;
      if (!msg || msg.source !== 'coyb-gamepad') return;
      const player = Number(msg.player) || 0;
      const buttonId = Number(msg.buttonId);
      const pressed = Boolean(msg.pressed);
      if (Number.isNaN(buttonId)) return;

      try {
        const emu = window.EJS_emulator;
        if (emu && emu.gameManager && typeof emu.gameManager.simulateInput === 'function') {
          emu.gameManager.simulateInput(player, buttonId, pressed ? 1 : 0);
          return;
        }
      } catch {}

      const fallback = BUTTON_KEY_FALLBACK[buttonId];
      if (fallback && player === 0) {
        const type = pressed ? 'keydown' : 'keyup';
        const evt = new KeyboardEvent(type, {
          key: fallback.key,
          keyCode: fallback.keyCode,
          which: fallback.keyCode,
          bubbles: true,
        });
        document.dispatchEvent(evt);
        window.dispatchEvent(evt);
      }
    });
  </script>
  <script src="https://cdn.emulatorjs.org/stable/data/loader.js"></script>
</body>
</html>`);
});

// ==================== Phone QR Gamepad Pairing Bridge ====================
interface PairedControllerInfo {
  controllerId: string;
  player: number;
  deviceName: string;
  lastSeen: number;
  ws?: WebSocket;
}

interface GamepadRoomState {
  hosts: Set<WebSocket>;
  sseHosts: Set<Response>;
  controllers: Map<string, PairedControllerInfo>;
}

const gamepadRooms = new Map<string, GamepadRoomState>();

function sanitizeRoomCode(raw: unknown): string {
  const clean = String(raw || '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 12);
  return clean.length >= 4 ? clean : '';
}

function getOrCreateRoom(roomCode: string): GamepadRoomState {
  let room = gamepadRooms.get(roomCode);
  if (!room) {
    room = { hosts: new Set(), sseHosts: new Set(), controllers: new Map() };
    gamepadRooms.set(roomCode, room);
  }
  return room;
}

function broadcastToRoomHosts(roomCode: string, payload: Record<string, unknown>): void {
  const room = gamepadRooms.get(roomCode);
  if (!room) return;
  const serialized = JSON.stringify(payload);
  for (const ws of room.hosts) {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(serialized);
    }
  }
  for (const sseRes of room.sseHosts) {
    try {
      sseRes.write(`data: ${serialized}\n\n`);
    } catch {
      room.sseHosts.delete(sseRes);
    }
  }
}

function broadcastRoomPresence(roomCode: string): void {
  const room = gamepadRooms.get(roomCode);
  if (!room) return;
  const list = Array.from(room.controllers.values()).map((c) => ({
    controllerId: c.controllerId,
    player: c.player,
    deviceName: c.deviceName,
  }));
  broadcastToRoomHosts(roomCode, { type: 'room:state', controllers: list });

  if (
    room.hosts.size === 0 &&
    room.sseHosts.size === 0 &&
    room.controllers.size === 0
  ) {
    gamepadRooms.delete(roomCode);
  }
}

app.get('/api/gamepad/events', (req: Request, res: Response) => {
  const roomCode = sanitizeRoomCode(req.query.room);
  if (!roomCode) {
    res.status(400).json({ error: 'Valid room code is required.' });
    return;
  }

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  const room = getOrCreateRoom(roomCode);
  room.sseHosts.add(res);

  const initialList = Array.from(room.controllers.values()).map((c) => ({
    controllerId: c.controllerId,
    player: c.player,
    deviceName: c.deviceName,
  }));
  res.write(`data: ${JSON.stringify({ type: 'room:state', controllers: initialList })}\n\n`);

  const keepAlive = setInterval(() => {
    try {
      res.write(': ping\n\n');
    } catch {
      clearInterval(keepAlive);
    }
  }, 20000);

  req.on('close', () => {
    clearInterval(keepAlive);
    room.sseHosts.delete(res);
    broadcastRoomPresence(roomCode);
  });
});

app.post('/api/gamepad/input', (req: Request, res: Response) => {
  const { room: rawRoom, controllerId, player, deviceName, buttonId, pressed, action } =
    req.body ?? {};
  const roomCode = sanitizeRoomCode(rawRoom);
  if (!roomCode || !controllerId) {
    res.status(400).json({ error: 'Room code and controllerId are required.' });
    return;
  }

  const room = getOrCreateRoom(roomCode);
  const cid = String(controllerId).slice(0, 64);

  if (action === 'leave') {
    room.controllers.delete(cid);
    broadcastRoomPresence(roomCode);
    res.json({ ok: true });
    return;
  }

  const existing = room.controllers.get(cid);
  const resolvedPlayer = Math.max(0, Math.min(3, Number(player ?? existing?.player ?? 0)));
  const resolvedName = String(deviceName || existing?.deviceName || 'Phone Pad').slice(0, 32);

  if (!existing || existing.player !== resolvedPlayer) {
    room.controllers.set(cid, {
      controllerId: cid,
      player: resolvedPlayer,
      deviceName: resolvedName,
      lastSeen: Date.now(),
      ws: existing?.ws,
    });
    broadcastRoomPresence(roomCode);
  } else {
    existing.lastSeen = Date.now();
  }

  if (typeof buttonId === 'number') {
    broadcastToRoomHosts(roomCode, {
      type: 'input',
      controllerId: cid,
      player: resolvedPlayer,
      buttonId,
      pressed: Boolean(pressed),
    });
  }

  res.json({ ok: true });
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    if (!process.env.DISABLE_HMR) {
      process.env.DISABLE_HMR = 'true';
    }
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, watch: null },
      appType: 'spa',
    });

    app.get('/@vite/client', async (_req, res, next) => {
      try {
        const result = await vite.transformRequest('/@vite/client');
        if (!result?.code) {
          next();
          return;
        }
        const safeCode = result.code
          .replace(
            'transport.connect(createHMRHandler(handleMessage));',
            '/* HMR WebSocket disabled */'
          )
          .replace(
            'else throw new SendBeforeConnectError("send was called before connect");',
            'else return;'
          )
          .replace(
            'else throw new SendBeforeConnectError("invoke was called before connect");',
            'else return;'
          );
        res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
        res.send(safeCode);
      } catch {
        next();
      }
    });

    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(
      express.static(distDir, {
        setHeaders: (res, filePath) => {
          res.setHeader('Access-Control-Allow-Origin', '*');
          if (filePath.endsWith('.webmanifest') || filePath.endsWith('.json')) {
            res.setHeader('Content-Type', 'application/manifest+json');
          } else if (filePath.endsWith('.png')) {
            res.setHeader('Content-Type', 'image/png');
          } else if (filePath.endsWith('.svg')) {
            res.setHeader('Content-Type', 'image/svg+xml');
          }
        },
      })
    );
    app.get('*', (_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  const httpServer = http.createServer(app);
  const wss = new WebSocketServer({ noServer: true });

  httpServer.on('upgrade', (request, socket, head) => {
    try {
      const parsed = new URL(request.url || '/', 'http://localhost');
      if (parsed.pathname !== '/ws/gamepad') {
        socket.destroy();
        return;
      }
      wss.handleUpgrade(request, socket, head, (ws) => {
        wss.emit('connection', ws, request, parsed);
      });
    } catch {
      socket.destroy();
    }
  });

  wss.on('connection', (ws: WebSocket, _req: http.IncomingMessage, parsedUrl?: URL) => {
    const urlObj = parsedUrl || new URL(_req.url || '/', 'http://localhost');
    const roomCode = sanitizeRoomCode(urlObj.searchParams.get('room'));
    const role = urlObj.searchParams.get('role') === 'controller' ? 'controller' : 'host';
    const controllerId =
      urlObj.searchParams.get('cid') || `pad-${Math.random().toString(36).slice(2, 8)}`;
    const player = Math.max(0, Math.min(3, Number(urlObj.searchParams.get('player')) || 0));
    const deviceName = (urlObj.searchParams.get('name') || 'Phone Pad').slice(0, 32);

    if (!roomCode) {
      ws.close(1008, 'Invalid room');
      return;
    }

    const room = getOrCreateRoom(roomCode);

    if (role === 'host') {
      room.hosts.add(ws);
      broadcastRoomPresence(roomCode);
      ws.on('close', () => {
        room.hosts.delete(ws);
        broadcastRoomPresence(roomCode);
      });
    } else {
      room.controllers.set(controllerId, {
        controllerId,
        player,
        deviceName,
        lastSeen: Date.now(),
        ws,
      });
      broadcastRoomPresence(roomCode);

      ws.on('message', (raw) => {
        try {
          const msg = JSON.parse(raw.toString()) as {
            type?: string;
            buttonId?: number;
            pressed?: boolean;
            player?: number;
            deviceName?: string;
          };
          const ctrl = room.controllers.get(controllerId);
          if (ctrl) {
            ctrl.lastSeen = Date.now();
            if (typeof msg.player === 'number') {
              const nextP = Math.max(0, Math.min(3, msg.player));
              if (nextP !== ctrl.player) {
                ctrl.player = nextP;
                broadcastRoomPresence(roomCode);
              }
            }
          }
          if (msg.type === 'input' && typeof msg.buttonId === 'number') {
            broadcastToRoomHosts(roomCode, {
              type: 'input',
              controllerId,
              player: ctrl?.player ?? player,
              buttonId: msg.buttonId,
              pressed: Boolean(msg.pressed),
            });
          }
        } catch {
          // Ignore malformed controller payloads
        }
      });

      ws.on('close', () => {
        room.controllers.delete(controllerId);
        broadcastRoomPresence(roomCode);
      });
    }
  });

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Coyb IPTV server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
