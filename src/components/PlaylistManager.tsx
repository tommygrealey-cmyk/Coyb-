import React, { useRef, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  FileUp,
  Globe,
  KeyRound,
  Link2,
  Play,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { PlaylistAccount } from '../types/iptv';

type AddMode = 'xtream' | 'm3u_url' | 'm3u_file';

interface PlaylistManagerProps {
  playlists: PlaylistAccount[];
  activePlaylistId: string | null;
  isBusy: boolean;
  errorMessage: string | null;
  onAddXtream: (payload: {
    name: string;
    serverUrl: string;
    username: string;
    password: string;
  }) => Promise<void>;
  onAddM3uUrl: (payload: { name: string; url: string; epgUrl?: string }) => Promise<void>;
  onAddM3uContent: (payload: { name: string; content: string }) => Promise<void>;
  onLoadDemo: () => Promise<void>;
  onSelectPlaylist: (id: string) => void;
  onRefreshPlaylist: (id: string) => Promise<void>;
  onDeletePlaylist: (id: string) => void;
}

export const PlaylistManager: React.FC<PlaylistManagerProps> = ({
  playlists,
  activePlaylistId,
  isBusy,
  errorMessage,
  onAddXtream,
  onAddM3uUrl,
  onAddM3uContent,
  onLoadDemo,
  onSelectPlaylist,
  onRefreshPlaylist,
  onDeletePlaylist,
}) => {
  const [mode, setMode] = useState<AddMode>('xtream');
  const [showPassword, setShowPassword] = useState(false);

  // Xtream form state
  const [xtreamName, setXtreamName] = useState('');
  const [serverUrl, setServerUrl] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  // M3U URL form state
  const [m3uName, setM3uName] = useState('');
  const [m3uUrl, setM3uUrl] = useState('');
  const [m3uEpgUrl, setM3uEpgUrl] = useState('');

  // M3U File / Raw Paste state
  const [fileName, setFileName] = useState('');
  const [rawM3uText, setRawM3uText] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleXtreamSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!serverUrl.trim() || !username.trim() || !password.trim()) return;
    await onAddXtream({
      name: xtreamName.trim() || `${username.trim()} Xtream`,
      serverUrl: serverUrl.trim(),
      username: username.trim(),
      password: password.trim(),
    });
    setXtreamName('');
    setServerUrl('');
    setUsername('');
    setPassword('');
  };

  const handleM3uUrlSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!m3uUrl.trim()) return;
    await onAddM3uUrl({
      name: m3uName.trim() || 'M3U Playlist',
      url: m3uUrl.trim(),
      epgUrl: m3uEpgUrl.trim() || undefined,
    });
    setM3uName('');
    setM3uUrl('');
    setM3uEpgUrl('');
  };

  const handleM3uTextSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rawM3uText.trim()) return;
    await onAddM3uContent({
      name: fileName.trim() || 'Imported M3U',
      content: rawM3uText,
    });
    setFileName('');
    setRawM3uText('');
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setFileName(file.name.replace(/\.(m3u8?|txt)$/i, ''));
    setRawM3uText(text);
  };

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-white">
            Playlists & Xtream Codes
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Add Xtream Codes API credentials, remote M3U/M3U8 URLs, or local playlist files.
          </p>
        </div>

        <button
          type="button"
          onClick={onLoadDemo}
          disabled={isBusy}
          className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-[#12192B] px-4 py-2.5 text-sm font-medium text-slate-200 transition-colors hover:bg-[#19233D] disabled:opacity-50 whitespace-nowrap shrink-0"
        >
          <Play className="h-4 w-4 text-blue-400" />
          <span>Load Public Demo Streams</span>
        </button>
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="mb-6 rounded-xl border border-red-500/40 bg-red-950/40 px-4 py-3 text-sm text-red-200"
        >
          {errorMessage}
        </div>
      )}

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left: Add Playlist Form */}
        <section className="lg:col-span-6 rounded-2xl border border-white/10 bg-[#0F1524] p-6">
          <div className="mb-6 flex flex-wrap gap-1 rounded-xl bg-[#090D16] p-1 border border-white/10">
            <button
              type="button"
              onClick={() => setMode('xtream')}
              className={`flex-1 inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
                mode === 'xtream'
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <KeyRound className="h-4 w-4" />
              <span>Xtream Codes</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('m3u_url')}
              className={`flex-1 inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
                mode === 'm3u_url'
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Link2 className="h-4 w-4" />
              <span>M3U URL</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('m3u_file')}
              className={`flex-1 inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
                mode === 'm3u_file'
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <FileUp className="h-4 w-4" />
              <span>File / Paste</span>
            </button>
          </div>

          {mode === 'xtream' && (
            <form onSubmit={handleXtreamSubmit} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-300">
                  Playlist Name
                </label>
                <input
                  type="text"
                  value={xtreamName}
                  onChange={(e) => setXtreamName(e.target.value)}
                  placeholder="e.g. Living Room TV"
                  className="w-full rounded-lg border border-white/15 bg-[#090D16] px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-300">
                  Server URL <span className="text-red-400">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={serverUrl}
                  onChange={(e) => setServerUrl(e.target.value)}
                  placeholder="http://example.com:8080"
                  className="w-full rounded-lg border border-white/15 bg-[#090D16] px-3.5 py-2.5 font-mono text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-300">
                    Username <span className="text-red-400">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Username"
                    className="w-full rounded-lg border border-white/15 bg-[#090D16] px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-300">
                    Password <span className="text-red-400">*</span>
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Password"
                      className="w-full rounded-lg border border-white/15 bg-[#090D16] px-3.5 py-2.5 pr-10 text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute inset-y-0 right-2 flex items-center px-1 text-slate-400 hover:text-white"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
              </div>

              <p className="text-xs text-slate-400 leading-relaxed">
                Credentials are saved locally in your browser. API requests route through the built-in server proxy so HTTP and CORS-restricted Xtream panels load smoothly.
              </p>

              <button
                type="submit"
                disabled={isBusy}
                className="w-full rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-500 disabled:opacity-50"
              >
                {isBusy ? 'Connecting & Fetching Channels...' : 'Connect Xtream Playlist'}
              </button>
            </form>
          )}

          {mode === 'm3u_url' && (
            <form onSubmit={handleM3uUrlSubmit} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-300">
                  Playlist Name
                </label>
                <input
                  type="text"
                  value={m3uName}
                  onChange={(e) => setM3uName(e.target.value)}
                  placeholder="e.g. Sports & News M3U"
                  className="w-full rounded-lg border border-white/15 bg-[#090D16] px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-300">
                  M3U / M3U8 URL <span className="text-red-400">*</span>
                </label>
                <input
                  type="url"
                  required
                  value={m3uUrl}
                  onChange={(e) => setM3uUrl(e.target.value)}
                  placeholder="https://example.com/playlist.m3u"
                  className="w-full rounded-lg border border-white/15 bg-[#090D16] px-3.5 py-2.5 font-mono text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-300">
                  EPG XMLTV URL (Optional)
                </label>
                <input
                  type="url"
                  value={m3uEpgUrl}
                  onChange={(e) => setM3uEpgUrl(e.target.value)}
                  placeholder="https://example.com/epg.xml.gz"
                  className="w-full rounded-lg border border-white/15 bg-[#090D16] px-3.5 py-2.5 font-mono text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
                />
              </div>

              <p className="text-xs text-slate-400 leading-relaxed">
                Supports standard #EXTM3U playlists with group-title, tvg-logo, and tvg-id attributes. VOD links (.mp4, .mkv) are automatically sorted into Movies.
              </p>

              <button
                type="submit"
                disabled={isBusy}
                className="w-full rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-500 disabled:opacity-50"
              >
                {isBusy ? 'Downloading & Parsing M3U...' : 'Import M3U URL'}
              </button>
            </form>
          )}

          {mode === 'm3u_file' && (
            <form onSubmit={handleM3uTextSubmit} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-300">
                  Playlist Name
                </label>
                <input
                  type="text"
                  value={fileName}
                  onChange={(e) => setFileName(e.target.value)}
                  placeholder="e.g. Custom M3U File"
                  className="w-full rounded-lg border border-white/15 bg-[#090D16] px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".m3u,.m3u8,.txt"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-white/20 bg-[#090D16] px-4 py-5 text-sm font-medium text-slate-300 transition-colors hover:border-blue-500/60 hover:text-white"
                >
                  <FileUp className="h-5 w-5 text-blue-400" />
                  <span>Choose .m3u or .m3u8 File from Device</span>
                </button>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-300">
                  Or Paste #EXTM3U Content
                </label>
                <textarea
                  rows={5}
                  value={rawM3uText}
                  onChange={(e) => setRawM3uText(e.target.value)}
                  placeholder="#EXTM3U&#10;#EXTINF:-1 group-title=&quot;News&quot;,Channel Name&#10;https://..."
                  className="w-full rounded-lg border border-white/15 bg-[#090D16] px-3.5 py-2.5 font-mono text-xs text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={isBusy || !rawM3uText.trim()}
                className="w-full rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-500 disabled:opacity-50"
              >
                Parse & Save Playlist
              </button>
            </form>
          )}
        </section>

        {/* Right: Saved Playlists */}
        <section className="lg:col-span-6 rounded-2xl border border-white/10 bg-[#0F1524] p-6">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-white">
              Saved Playlists
            </h2>
            <span className="font-mono text-xs text-slate-400 tabular-nums">
              {playlists.length} {playlists.length === 1 ? 'Playlist' : 'Playlists'}
            </span>
          </div>

          {playlists.length === 0 ? (
            <div className="flex min-h-[260px] flex-col items-center justify-center rounded-xl border border-dashed border-white/10 bg-[#0A0E19] px-6 text-center">
              <Globe className="h-8 w-8 text-slate-500" />
              <p className="mt-3 text-sm font-medium text-slate-200">
                No playlists added yet
              </p>
              <p className="mt-1 max-w-sm text-xs text-slate-400">
                Enter your Xtream Codes or M3U URL on the left, or load the public demo streams to explore Coyb IPTV.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {playlists.map((pl) => {
                const isActive = pl.id === activePlaylistId;
                return (
                  <div
                    key={pl.id}
                    className={`rounded-xl border p-4 transition-colors ${
                      isActive
                        ? 'border-blue-500/60 bg-[#141E36]'
                        : 'border-white/10 bg-[#0B101D] hover:border-white/20'
                    }`}
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <h3 className="truncate font-display text-base font-semibold text-white">
                            {pl.name}
                          </h3>
                          {isActive && (
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-blue-400 shrink-0">
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Active
                            </span>
                          )}
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-400 tabular-nums">
                          <span>
                            {pl.type === 'xtream'
                              ? 'Xtream Codes'
                              : pl.type === 'm3u'
                                ? 'M3U URL'
                                : 'Public Demo'}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{pl.counts.live} Live</span>
                          <span aria-hidden="true">·</span>
                          <span>{pl.counts.movies} Movies</span>
                          <span aria-hidden="true">·</span>
                          <span>{pl.counts.series} Series</span>
                        </div>
                        {pl.userInfo && (
                          <div className="mt-1 text-xs text-slate-500 tabular-nums">
                            User: {pl.userInfo.username}
                            {pl.userInfo.expDate ? ` · Expires ${pl.userInfo.expDate}` : ''}
                            {` · Status: ${pl.userInfo.status}`}
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {!isActive && (
                          <button
                            type="button"
                            onClick={() => onSelectPlaylist(pl.id)}
                            className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-500 whitespace-nowrap"
                          >
                            Use Playlist
                          </button>
                        )}
                        {pl.type !== 'demo' && (pl.type === 'xtream' || pl.m3uUrl) && (
                          <button
                            type="button"
                            onClick={() => onRefreshPlaylist(pl.id)}
                            disabled={isBusy}
                            title="Refresh channels"
                            className="rounded-lg border border-white/10 p-2 text-slate-300 hover:bg-white/5 hover:text-white disabled:opacity-50"
                          >
                            <RefreshCw className="h-4 w-4" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onDeletePlaylist(pl.id)}
                          title="Delete playlist"
                          className="rounded-lg border border-white/10 p-2 text-slate-400 hover:border-red-500/40 hover:bg-red-500/10 hover:text-red-300"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
