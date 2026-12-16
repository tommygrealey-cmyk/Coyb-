import React, { useMemo, useState } from 'react';
import JSZip from 'jszip';
import {
  AlertTriangle,
  Check,
  Copy,
  Download,
  ExternalLink,
  PackageCheck,
  Smartphone,
  Tv,
} from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

const DEFAULT_SHARED_URL =
  'https://ais-pre-5rmkegn5drg5suuzxx5rf6-70896090555.asia-east1.run.app';

export const AppBuilderView: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();

  const [appName, setAppName] = useState('Coyb IPTV');
  const [packageId, setPackageId] = useState('com.coybiptv.player');
  const [hostedUrl, setHostedUrl] = useState(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('coyb_deployed_url');
      if (stored && stored.startsWith('https://')) return stored;
      if (window.location.origin.startsWith('https://')) {
        return window.location.origin.includes('-dev-')
          ? DEFAULT_SHARED_URL
          : window.location.origin;
      }
    }
    return DEFAULT_SHARED_URL;
  });
  const [preloadM3uUrl, setPreloadM3uUrl] = useState('');
  const [isGeneratingZip, setIsGeneratingZip] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const [checkingPwa, setCheckingPwa] = useState(false);
  const [pwaCheckResult, setPwaCheckResult] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  const isAiStudioUrl = useMemo(() => {
    const raw = hostedUrl.trim().toLowerCase();
    return (
      raw.includes('.run.app') ||
      raw.includes('ais-pre-') ||
      raw.includes('ais-dev-')
    );
  }, [hostedUrl]);

  const handleUrlChange = (val: string) => {
    setHostedUrl(val);
    setPwaCheckResult(null);
    if (typeof window !== 'undefined') {
      localStorage.setItem('coyb_deployed_url', val.trim());
    }
  };

  const handleCheckPwaUrl = async () => {
    if (isAiStudioUrl) {
      setPwaCheckResult({
        ok: false,
        message:
          'AI Studio preview links block external automated scans (403 Forbidden). Enter your live Render URL (e.g. https://your-app.onrender.com) above to scan!',
      });
      return;
    }
    setCheckingPwa(true);
    setPwaCheckResult(null);
    try {
      const res = await fetch('/api/check-pwa', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: hostedUrl.trim() || DEFAULT_SHARED_URL }),
      });
      const data = await res.json();
      setPwaCheckResult({ ok: Boolean(data.ok), message: data.message });
    } catch {
      setPwaCheckResult({ ok: false, message: 'Unable to check URL right now.' });
    } finally {
      setCheckingPwa(false);
    }
  };

  const finalLaunchUrl = useMemo(() => {
    const base = hostedUrl.trim().replace(/\/+$/, '') || DEFAULT_SHARED_URL;
    if (!preloadM3uUrl.trim()) return base;
    try {
      const u = new URL(base);
      u.searchParams.set('m3u', preloadM3uUrl.trim());
      return u.toString();
    } catch {
      return base;
    }
  }, [hostedUrl, preloadM3uUrl]);

  const pwabuilderUrl = `https://www.pwabuilder.com/reportcard?site=${encodeURIComponent(
    finalLaunchUrl
  )}`;

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(finalLaunchUrl);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handleDownloadAndroidWrapperZip = async () => {
    setIsGeneratingZip(true);
    try {
      const zip = new JSZip();
      const safeName = appName.trim() || 'Coyb IPTV';
      const safePkg =
        packageId.trim().replace(/[^a-zA-Z0-9._]/g, '') || 'com.coybiptv.player';

      zip.file(
        'package.json',
        JSON.stringify(
          {
            name: safeName.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
            version: '1.0.0',
            private: true,
            scripts: {
              'cap:sync': 'npx cap sync android',
              'cap:open': 'npx cap open android',
            },
            dependencies: {
              '@capacitor/core': '^6.0.0',
              '@capacitor/android': '^6.0.0',
            },
            devDependencies: {
              '@capacitor/cli': '^6.0.0',
            },
          },
          null,
          2
        )
      );

      zip.file(
        'capacitor.config.json',
        JSON.stringify(
          {
            appId: safePkg,
            appName: safeName,
            webDir: 'www',
            server: {
              url: finalLaunchUrl,
              cleartext: true,
              allowNavigation: ['*'],
            },
            android: {
              allowMixedContent: true,
            },
          },
          null,
          2
        )
      );

      zip.file(
        'www/index.html',
        `<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <meta http-equiv="refresh" content="0; url=${finalLaunchUrl}" />
    <title>${safeName}</title>
  </head>
  <body style="background:#090D16;color:#fff;font-family:sans-serif;display:flex;align-items:center;justify-content:center;height:100vh;margin:0;">
    Loading ${safeName}...
  </body>
</html>
`
      );

      zip.file(
        'BUILD_APK_INSTRUCTIONS.txt',
        `${safeName} — Android / Fire TV APK Builder Package
===================================================

Target App URL: ${finalLaunchUrl}
Android Package ID: ${safePkg}

Option 1 (Fastest — No Android Studio Needed):
1. Open ${pwabuilderUrl}
2. Click "Package for Stores" -> "Android" -> "Generate Package".
3. Download the generated .apk file inside the zip.

Option 2 (Compile Locally with Capacitor + Android Studio):
1. Install Node.js and Android Studio on your computer.
2. Unzip this folder and run in terminal:
     npm install
     npx cap add android
     npx cap open android
3. In Android Studio, click Build > Build Bundle(s) / APK(s) > Build APK(s).
4. Your app-debug.apk / app-release.apk will be created in:
     android/app/build/outputs/apk/

How to get a Fire TV / Android TV Downloader App Code:
1. Upload the .apk file to GitHub Releases or any direct-download HTTPS host.
2. Paste the direct .apk link into https://go.aftvnews.com to get your short numeric code.
3. Enter that numeric code inside the Downloader app on your TV.
`
      );

      const blob = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${safeName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-android-apk-kit.zip`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } finally {
      setIsGeneratingZip(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-8">
        <h1 className="font-display text-3xl font-bold tracking-tight text-white">
          App &amp; APK Builder
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Add your hosted link and optional default M3U playlist to install Coyb IPTV directly or generate a downloadable Android APK package.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left: Link & App Configuration */}
        <section className="lg:col-span-6 rounded-2xl border border-white/10 bg-[#0F1524] p-6 space-y-4">
          <h2 className="font-display text-lg font-semibold text-white">
            1. Configure Your App Link
          </h2>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-300">
                App Name
              </label>
              <input
                type="text"
                value={appName}
                onChange={(e) => setAppName(e.target.value)}
                className="w-full rounded-lg border border-white/15 bg-[#090D16] px-3.5 py-2 text-sm text-white focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-300">
                Android Package ID
              </label>
              <input
                type="text"
                value={packageId}
                onChange={(e) => setPackageId(e.target.value)}
                className="w-full rounded-lg border border-white/15 bg-[#090D16] px-3.5 py-2 font-mono text-sm text-white focus:border-blue-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="block text-sm font-medium text-slate-300">
                Public Deployed App URL
              </label>
              <button
                type="button"
                onClick={handleCheckPwaUrl}
                disabled={checkingPwa}
                className="text-xs font-medium text-blue-400 hover:text-blue-300 disabled:opacity-50"
              >
                {checkingPwa ? 'Checking...' : 'Test for PWABuilder'}
              </button>
            </div>
            <input
              id="public-deployed-url-input"
              type="url"
              value={hostedUrl}
              onChange={(e) => handleUrlChange(e.target.value)}
              placeholder="https://your-service.onrender.com"
              className="w-full rounded-lg border border-white/15 bg-[#090D16] px-3.5 py-2.5 font-mono text-xs text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
            />
            {isAiStudioUrl && (
              <div className="mt-2.5 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-200">
                <div className="flex items-center gap-1.5 font-semibold text-amber-300">
                  <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400" />
                  <span>Do NOT use this .run.app link in PWABuilder</span>
                </div>
                <p className="mt-1 text-slate-300 leading-relaxed">
                  Google blocks <span className="font-mono text-amber-200">ais-pre-...run.app</span> with <strong>403 Forbidden</strong>. Instead: open your <strong>Render Dashboard</strong>, copy your live <span className="font-mono text-amber-200">https://your-app.onrender.com</span> link, and paste it into the box above (or open App &amp; APK Builder directly on your Render site).
                </p>
              </div>
            )}
            {pwaCheckResult && (
              <p
                className={`mt-1.5 text-xs ${
                  pwaCheckResult.ok ? 'text-emerald-400' : 'text-amber-300'
                }`}
              >
                {pwaCheckResult.message}
              </p>
            )}
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-300">
              Pre-Load M3U Playlist URL (Optional)
            </label>
            <input
              type="url"
              value={preloadM3uUrl}
              onChange={(e) => setPreloadM3uUrl(e.target.value)}
              placeholder="https://example.com/playlist.m3u"
              className="w-full rounded-lg border border-white/15 bg-[#090D16] px-3.5 py-2.5 font-mono text-xs text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
            />
            <p className="mt-1.5 text-xs text-slate-400">
              If provided, opening the generated app automatically imports this M3U playlist.
            </p>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#090D16] p-3.5">
            <div className="mb-1.5 flex items-center justify-between">
              <span className="text-xs font-medium text-slate-400">
                Final App Launch URL
              </span>
              <button
                type="button"
                onClick={handleCopyLink}
                className="inline-flex items-center gap-1 text-xs font-medium text-blue-400 hover:text-blue-300"
              >
                {copiedUrl ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>Copy Link</span>
                  </>
                )}
              </button>
            </div>
            <div className="break-all font-mono text-xs text-slate-200">
              {finalLaunchUrl}
            </div>
          </div>
        </section>

        {/* Right: Build / Install / Download Actions */}
        <section className="lg:col-span-6 space-y-4">
          {/* Card 1: Instant App Install (PWA) */}
          <div className="rounded-2xl border border-white/10 bg-[#0F1524] p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="font-display text-lg font-semibold text-white">
                  2. Install Directly on This Device
                </h2>
                <p className="mt-1 text-xs text-slate-400 leading-relaxed">
                  Coyb IPTV is a verified Progressive Web App. Install it as a standalone app with its own home-screen icon and no browser bar.
                </p>
              </div>
              <Smartphone className="h-6 w-6 shrink-0 text-blue-400" />
            </div>

            <div className="mt-4">
              {isInstalled ? (
                <div className="inline-flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-2 text-xs font-semibold text-emerald-300">
                  <PackageCheck className="h-4 w-4" />
                  <span>Already Running as Installed App</span>
                </div>
              ) : isInstallable ? (
                <button
                  type="button"
                  onClick={install}
                  className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-500"
                >
                  <Download className="h-4 w-4" />
                  <span>Install Coyb IPTV App Now</span>
                </button>
              ) : isIOS ? (
                <button
                  type="button"
                  onClick={() => setShowIOSGuide((prev) => !prev)}
                  className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-500"
                >
                  <span>How to Install on iPhone / iPad</span>
                </button>
              ) : (
                <p className="text-xs text-slate-400">
                  Open the Final App Launch URL in Chrome, Edge, or Android Chrome (outside the AI Studio preview frame) and click the browser Install App icon in the address bar.
                </p>
              )}

              {showIOSGuide && (
                <div className="mt-3 rounded-lg border border-white/10 bg-[#090D16] p-3 text-xs text-slate-300">
                  1. Open the Shared App URL in Safari. 2. Tap Share. 3. Tap Add to Home Screen.
                </div>
              )}
            </div>
          </div>

          {/* Card 2: Generate Real APK via PWABuilder or Download Android Studio Kit */}
          <div className="rounded-2xl border border-white/10 bg-[#0F1524] p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="font-display text-lg font-semibold text-white">
                  3. Create Android &amp; Fire TV APK
                </h2>
                <p className="mt-1 text-xs text-slate-400 leading-relaxed">
                  Package your Shared App URL into an installable <span className="font-mono text-slate-300">.apk</span> file using PWABuilder (cloud APK generator) or download the pre-configured Android wrapper kit.
                </p>
              </div>
              <Tv className="h-6 w-6 shrink-0 text-blue-400" />
            </div>

            <div className="mt-4 flex flex-wrap gap-3">
              {isAiStudioUrl ? (
                <button
                  type="button"
                  onClick={() => {
                    const input = document.getElementById('public-deployed-url-input') as HTMLInputElement | null;
                    input?.focus();
                    input?.select();
                    setPwaCheckResult({
                      ok: false,
                      message:
                        'Stopped before opening PWABuilder: AI Studio links (.run.app) always fail with 403 Forbidden. Paste your https://your-app.onrender.com link above first, OR open your Render link directly in a new tab and click App & APK Builder there.',
                    });
                  }}
                  className="inline-flex items-center gap-2 rounded-lg bg-amber-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-amber-500 whitespace-nowrap transition-colors"
                >
                  <AlertTriangle className="h-4 w-4" />
                  <span>Paste Your Render URL Above First</span>
                </button>
              ) : (
                <a
                  href={pwabuilderUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-500 whitespace-nowrap transition-colors"
                >
                  <ExternalLink className="h-4 w-4" />
                  <span>Generate .APK with PWABuilder</span>
                </a>
              )}

              <button
                type="button"
                onClick={handleDownloadAndroidWrapperZip}
                disabled={isGeneratingZip}
                className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-medium text-slate-200 hover:bg-white/10 disabled:opacity-50 whitespace-nowrap"
              >
                <Download className="h-4 w-4" />
                <span>
                  {isGeneratingZip ? 'Packaging Zip...' : 'Download Android APK Kit (.zip)'}
                </span>
              </button>
            </div>

            <div className="mt-5 border-t border-white/10 pt-4 text-xs text-slate-400 space-y-1.5">
              <div className="font-semibold text-slate-200">
                Getting a Downloader App Code for Firestick / Android TV:
              </div>
              <p>1. Generate your <span className="font-mono">.apk</span> via PWABuilder or Android Studio from the downloaded kit.</p>
              <p>2. Upload the <span className="font-mono">.apk</span> to GitHub Releases or any direct file link.</p>
              <p>3. Paste that <span className="font-mono">.apk</span> link at <span className="font-mono text-slate-300">go.aftvnews.com</span> to get your numeric Downloader code.</p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
