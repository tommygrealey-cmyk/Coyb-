import React, { useEffect, useState } from 'react';
import { Database, Lock, Settings, Trash2 } from 'lucide-react';
import { PlayerSettings } from '../types/iptv';
import { getLibraryCacheCount } from '../utils/storage';

interface SettingsViewProps {
  settings: PlayerSettings;
  historyCount: number;
  onUpdateSettings: (next: PlayerSettings) => void;
  onOpenAdultSection: () => void;
  onClearHistory: () => void;
  onClearCache: () => Promise<{
    librariesCleared: number;
    browserCachesCleared: number;
  }>;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  historyCount,
  onUpdateSettings,
  onOpenAdultSection,
  onClearHistory,
  onClearCache,
}) => {
  const [pinInput, setPinInput] = useState('');
  const [currentPinForChange, setCurrentPinForChange] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);
  const [pinSuccess, setPinSuccess] = useState<string | null>(null);
  const [newPin, setNewPin] = useState('');

  const [cachedLibrariesCount, setCachedLibrariesCount] = useState(0);
  const [isClearingCache, setIsClearingCache] = useState(false);
  const [storageFeedback, setStorageFeedback] = useState<string | null>(null);

  useEffect(() => {
    getLibraryCacheCount().then(setCachedLibrariesCount).catch(() => {});
  }, []);

  const handleToggleAdult = () => {
    setPinSuccess(null);
    if (settings.showAdultCategories) {
      onUpdateSettings({ ...settings, showAdultCategories: false });
      return;
    }
    if (pinInput !== settings.parentalPin) {
      setPinError('Incorrect PIN (default is 0000).');
      return;
    }
    setPinError(null);
    setPinInput('');
    onUpdateSettings({ ...settings, showAdultCategories: true });
  };

  const handleSavePin = (e: React.FormEvent) => {
    e.preventDefault();
    setPinSuccess(null);
    if (currentPinForChange !== settings.parentalPin) {
      setPinError('Enter your current PIN first to set a new PIN.');
      return;
    }
    if (!/^\d{4}$/.test(newPin)) {
      setPinError('New PIN must be 4 digits.');
      return;
    }
    setPinError(null);
    onUpdateSettings({ ...settings, parentalPin: newPin });
    setCurrentPinForChange('');
    setNewPin('');
    setPinSuccess('Parental PIN updated.');
  };

  const handleClearHistoryClick = () => {
    onClearHistory();
    setStorageFeedback('Watch history cleared.');
  };

  const handleClearCacheClick = async () => {
    setIsClearingCache(true);
    setStorageFeedback(null);
    try {
      const result = await onClearCache();
      setCachedLibrariesCount(0);
      setStorageFeedback(
        `Cache cleared (${result.librariesCleared} playlist ${
          result.librariesCleared === 1 ? 'library' : 'libraries'
        }, ${result.browserCachesCleared} browser ${
          result.browserCachesCleared === 1 ? 'cache' : 'caches'
        }, and EPG/sports/games caches).`
      );
    } finally {
      setIsClearingCache(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-8 flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600/20 text-blue-400">
          <Settings className="h-5 w-5" />
        </div>
        <div>
          <h1 className="font-display text-3xl font-bold text-white">Player Settings</h1>
          <p className="text-sm text-slate-400">
            Configure stream proxy, video aspect ratio, parental controls, and storage.
          </p>
        </div>
      </div>

      <div className="space-y-6">
        {/* Playback & Proxy */}
        <section className="rounded-2xl border border-white/10 bg-[#0E1422] p-6 space-y-5">
          <h2 className="font-display text-lg font-semibold text-white">
            Stream & Video Engine
          </h2>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="text-sm font-medium text-white">Default Aspect Ratio</div>
              <div className="text-xs text-slate-400">
                Choose how streams scale inside the video frame.
              </div>
            </div>
            <select
              value={settings.aspectRatio}
              onChange={(e) =>
                onUpdateSettings({
                  ...settings,
                  aspectRatio: e.target.value as 'contain' | 'cover' | 'fill',
                })
              }
              className="rounded-lg border border-white/15 bg-[#090D16] px-3 py-2 text-sm text-white focus:border-blue-500 focus:outline-none"
            >
              <option value="contain">Original Fit (Contain)</option>
              <option value="cover">Zoom Fill (Cover)</option>
              <option value="fill">Stretch 16:9</option>
            </select>
          </div>

          <div className="border-t border-white/10 pt-5 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="text-sm font-medium text-white">
                Always Proxy Streams via Server
              </div>
              <div className="text-xs text-slate-400">
                Routes HTTP/CORS-blocked IPTV feeds through Coyb IPTV&apos;s built-in proxy.
              </div>
            </div>
            <button
              type="button"
              onClick={() =>
                onUpdateSettings({
                  ...settings,
                  useStreamProxy: !settings.useStreamProxy,
                })
              }
              className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                settings.useStreamProxy
                  ? 'bg-blue-600 text-white'
                  : 'border border-white/15 bg-[#090D16] text-slate-300'
              }`}
            >
              {settings.useStreamProxy ? 'Enabled' : 'Auto (On Error)'}
            </button>
          </div>

          <div className="border-t border-white/10 pt-5 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="text-sm font-medium text-white">
                Xtream Live Stream Format
              </div>
              <div className="text-xs text-slate-400">
                HLS (.m3u8) offers the highest compatibility across web browsers.
              </div>
            </div>
            <select
              value={settings.xtreamLiveFormat}
              onChange={(e) =>
                onUpdateSettings({
                  ...settings,
                  xtreamLiveFormat: e.target.value as 'm3u8' | 'ts',
                })
              }
              className="rounded-lg border border-white/15 bg-[#090D16] px-3 py-2 text-sm text-white focus:border-blue-500 focus:outline-none"
            >
              <option value="m3u8">HLS (.m3u8) — Recommended</option>
              <option value="ts">MPEG-TS (.ts)</option>
            </select>
          </div>

          <div className="border-t border-white/10 pt-5 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="text-sm font-medium text-white">Time Format</div>
              <div className="text-xs text-slate-400">
                Clock format displayed in the Home Hub and EPG schedule.
              </div>
            </div>
            <select
              value={settings.timeFormat}
              onChange={(e) =>
                onUpdateSettings({
                  ...settings,
                  timeFormat: e.target.value as '12h' | '24h',
                })
              }
              className="rounded-lg border border-white/15 bg-[#090D16] px-3 py-2 text-sm text-white focus:border-blue-500 focus:outline-none"
            >
              <option value="12h">12-Hour (AM/PM)</option>
              <option value="24h">24-Hour</option>
            </select>
          </div>
        </section>

        {/* History & Cache Management */}
        <section className="rounded-2xl border border-white/10 bg-[#0E1422] p-6 space-y-5">
          <div className="flex items-center gap-2">
            <Database className="h-4 w-4 text-blue-400" />
            <h2 className="font-display text-lg font-semibold text-white">
              History &amp; Cache
            </h2>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="text-sm font-medium text-white">Watch History</div>
              <div className="text-xs text-slate-400 tabular-nums">
                {historyCount} recently watched {historyCount === 1 ? 'item' : 'items'} saved on this device.
              </div>
            </div>
            <button
              type="button"
              onClick={handleClearHistoryClick}
              disabled={historyCount === 0}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-white/15 bg-[#090D16] px-4 py-2 text-xs font-semibold text-slate-200 transition-colors hover:bg-white/5 disabled:opacity-45 whitespace-nowrap"
            >
              <Trash2 className="h-3.5 w-3.5 text-rose-400" />
              <span>Clear History</span>
            </button>
          </div>

          <div className="border-t border-white/10 pt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="text-sm font-medium text-white">App &amp; EPG Cache</div>
              <div className="text-xs text-slate-400 tabular-nums">
                {cachedLibrariesCount} cached playlist {cachedLibrariesCount === 1 ? 'library' : 'libraries'} plus EPG, sports, and browser caches. Saved accounts &amp; PIN are kept.
              </div>
            </div>
            <button
              type="button"
              onClick={handleClearCacheClick}
              disabled={isClearingCache}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-white/15 bg-[#090D16] px-4 py-2 text-xs font-semibold text-slate-200 transition-colors hover:bg-white/5 disabled:opacity-45 whitespace-nowrap"
            >
              <Database className="h-3.5 w-3.5 text-blue-400" />
              <span>{isClearingCache ? 'Clearing...' : 'Clear Cache'}</span>
            </button>
          </div>

          {storageFeedback && (
            <p className="text-xs text-emerald-400">{storageFeedback}</p>
          )}
        </section>

        {/* Parental Control */}
        <section className="rounded-2xl border border-white/10 bg-[#0E1422] p-6 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Lock className="h-4 w-4 text-rose-400" />
              <h2 className="font-display text-lg font-semibold text-white">
                Parental Controls &amp; 18+ Section
              </h2>
            </div>
            <button
              type="button"
              onClick={onOpenAdultSection}
              className="rounded-lg border border-rose-500/40 bg-rose-500/15 px-3 py-1.5 text-xs font-semibold text-rose-200 hover:bg-rose-500/25 whitespace-nowrap"
            >
              Open 18+ Section
            </button>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="text-sm font-medium text-white">
                Show 18+ Categories Inside Main Tabs
              </div>
              <div className="text-xs text-slate-400">
                Currently {settings.showAdultCategories ? 'unlocked for this session' : 'hidden from Live TV, Movies & Series'}.
              </div>
            </div>
            <div className="flex items-center gap-2">
              {!settings.showAdultCategories && (
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  value={pinInput}
                  onChange={(e) => setPinInput(e.target.value.replace(/\D/g, ''))}
                  placeholder="PIN"
                  className="w-20 rounded-lg border border-white/15 bg-[#090D16] px-3 py-2 text-center font-mono text-sm text-white focus:border-blue-500 focus:outline-none"
                />
              )}
              <button
                type="button"
                onClick={handleToggleAdult}
                className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500 whitespace-nowrap"
              >
                {settings.showAdultCategories ? 'Lock Now' : 'Unlock'}
              </button>
            </div>
          </div>

          <form
            onSubmit={handleSavePin}
            className="border-t border-white/10 pt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="text-xs text-slate-400">
              Change 4-digit Parental PIN (default is 0000)
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="password"
                inputMode="numeric"
                maxLength={4}
                value={currentPinForChange}
                onChange={(e) => setCurrentPinForChange(e.target.value.replace(/\D/g, ''))}
                placeholder="Current"
                className="w-24 rounded-lg border border-white/15 bg-[#090D16] px-3 py-1.5 text-center font-mono text-sm text-white focus:border-blue-500 focus:outline-none"
              />
              <input
                type="password"
                inputMode="numeric"
                maxLength={4}
                value={newPin}
                onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ''))}
                placeholder="New PIN"
                className="w-24 rounded-lg border border-white/15 bg-[#090D16] px-3 py-1.5 text-center font-mono text-sm text-white focus:border-blue-500 focus:outline-none"
              />
              <button
                type="submit"
                className="rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-white hover:bg-white/10"
              >
                Update PIN
              </button>
            </div>
          </form>

          {pinError && <p className="text-xs text-red-400">{pinError}</p>}
          {pinSuccess && <p className="text-xs text-emerald-400">{pinSuccess}</p>}
        </section>
      </div>
    </div>
  );
};
