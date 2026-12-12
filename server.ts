import 'dotenv/config';
import express, { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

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

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(
      express.static(distDir, {
        setHeaders: (res, filePath) => {
          if (filePath.endsWith('.webmanifest')) {
            res.setHeader('Content-Type', 'application/manifest+json');
            res.setHeader('Access-Control-Allow-Origin', '*');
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

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Coyb IPTV server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
