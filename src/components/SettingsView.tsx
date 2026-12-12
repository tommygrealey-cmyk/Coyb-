import React, { useState } from 'react';
import { Lock, Settings } from 'lucide-react';
import { PlayerSettings } from '../types/iptv';

interface SettingsViewProps {
  settings: PlayerSettings;
  onUpdateSettings: (next: PlayerSettings) => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  onUpdateSettings,
}) => {
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);
  const [newPin, setNewPin] = useState('');

  const handleToggleAdult = () => {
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
    if (!/^\d{4}$/.test(newPin)) {
      setPinError('PIN must be 4 digits.');
      return;
    }
    setPinError(null);
    onUpdateSettings({ ...settings, parentalPin: newPin });
    setNewPin('');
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
            Configure stream proxy, video aspect ratio, and parental controls.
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

        {/* Parental Control */}
        <section className="rounded-2xl border border-white/10 bg-[#0E1422] p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Lock className="h-4 w-4 text-blue-400" />
            <h2 className="font-display text-lg font-semibold text-white">
              Parental Controls
            </h2>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="text-sm font-medium text-white">Adult Categories</div>
              <div className="text-xs text-slate-400">
                Currently {settings.showAdultCategories ? 'visible' : 'hidden'}. Enter PIN (default 0000) to unlock.
              </div>
            </div>
            <div className="flex items-center gap-2">
              {!settings.showAdultCategories && (
                <input
                  type="password"
                  maxLength={4}
                  value={pinInput}
                  onChange={(e) => setPinInput(e.target.value)}
                  placeholder="PIN"
                  className="w-20 rounded-lg border border-white/15 bg-[#090D16] px-3 py-2 text-center font-mono text-sm text-white focus:border-blue-500 focus:outline-none"
                />
              )}
              <button
                type="button"
                onClick={handleToggleAdult}
                className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500 whitespace-nowrap"
              >
                {settings.showAdultCategories ? 'Lock Categories' : 'Unlock'}
              </button>
            </div>
          </div>

          <form
            onSubmit={handleSavePin}
            className="border-t border-white/10 pt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="text-xs text-slate-400">Change 4-digit Parental PIN</div>
            <div className="flex items-center gap-2">
              <input
                type="password"
                maxLength={4}
                value={newPin}
                onChange={(e) => setNewPin(e.target.value)}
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
        </section>
      </div>
    </div>
  );
};
