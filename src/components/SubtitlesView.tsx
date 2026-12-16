import React, { useMemo, useRef, useState } from 'react';
import {
  Captions,
  Check,
  Clock,
  Loader2,
  Play,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  ActiveSubtitleTrack,
  PlayerSettings,
  PlaylistLibraryData,
  SubtitleCue,
  SubtitleTrackOption,
  WatchHistoryItem,
} from '../types/iptv';
import { SUPPORTED_LANGUAGES } from '../utils/languageFilter';
import {
  formatSubtitleTime,
  parseSubtitleContent,
} from '../utils/subtitleParser';

interface SubtitlesViewProps {
  library: PlaylistLibraryData | null;
  history: WatchHistoryItem[];
  settings: PlayerSettings;
  activeSubtitle: ActiveSubtitleTrack | null;
  onUpdateSubtitle: (next: ActiveSubtitleTrack | null) => void;
  onUpdateSettings: (next: PlayerSettings) => void;
  onResumeHistory: (item: WatchHistoryItem) => void;
}

function parseMinutesSecondsInput(raw: string): number | null {
  const clean = raw.trim();
  if (!clean) return null;
  const parts = clean.split(':').map((p) => Number(p));
  if (parts.some((n) => Number.isNaN(n) || n < 0)) return null;
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  if (parts.length === 1) return parts[0];
  return null;
}

export const SubtitlesView: React.FC<SubtitlesViewProps> = ({
  library,
  history,
  settings,
  activeSubtitle,
  onUpdateSubtitle,
  onUpdateSettings,
  onResumeHistory,
}) => {
  const [searchTitle, setSearchTitle] = useState(
    () => activeSubtitle?.title || history[0]?.title || ''
  );
  const [mediaType, setMediaType] = useState<'movie' | 'series'>('movie');
  const [season, setSeason] = useState(1);
  const [episode, setEpisode] = useState(1);
  const [subLang, setSubLang] = useState(
    settings.preferredLanguage === 'all' ? 'en' : settings.preferredLanguage
  );

  const [isSearching, setIsSearching] = useState(false);
  const [isLoadingTrack, setIsLoadingTrack] = useState<string | null>(null);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [matchedTitle, setMatchedTitle] = useState<string | null>(null);
  const [tracks, setTracks] = useState<SubtitleTrackOption[]>([]);

  const [cueFilter, setCueFilter] = useState('');
  const [spokenTimeInputs, setSpokenTimeInputs] = useState<Record<number, string>>({});
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const quickTitles = useMemo(() => {
    const items: Array<{ label: string; type: 'movie' | 'series'; historyItem?: WatchHistoryItem }> = [];
    const seen = new Set<string>();
    for (const h of history) {
      if (h.kind === 'movie' || h.kind === 'series') {
        const clean = h.title.split('—')[0].split('·')[0].trim();
        if (clean && !seen.has(clean.toLowerCase())) {
          seen.add(clean.toLowerCase());
          items.push({ label: clean, type: h.kind, historyItem: h });
        }
      }
      if (items.length >= 6) break;
    }
    if (items.length < 6 && library) {
      for (const m of library.movies.slice(0, 6)) {
        if (!seen.has(m.name.toLowerCase())) {
          seen.add(m.name.toLowerCase());
          items.push({ label: m.name, type: 'movie' });
        }
        if (items.length >= 8) break;
      }
    }
    return items;
  }, [history, library]);

  const handleSearch = async (e?: React.FormEvent, overrideTitle?: string, overrideType?: 'movie' | 'series') => {
    e?.preventDefault();
    const targetTitle = (overrideTitle ?? searchTitle).trim();
    const targetType = overrideType ?? mediaType;
    if (!targetTitle) return;

    setIsSearching(true);
    setSearchError(null);
    try {
      const params = new URLSearchParams({
        title: targetTitle,
        type: targetType,
        lang: subLang,
      });
      if (targetType === 'series') {
        params.set('season', String(season));
        params.set('episode', String(episode));
      }
      const res = await fetch(`/api/subtitles/search?${params.toString()}`);
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'Could not search subtitles.');
      }
      setMatchedTitle(data.matchedTitle || targetTitle);
      setTracks(Array.isArray(data.tracks) ? data.tracks : []);
      if (!data.tracks || data.tracks.length === 0) {
        setSearchError('No subtitle tracks matched that title yet. Try shortening the title or uploading a local .SRT / .VTT file.');
      }
    } catch (err) {
      setSearchError(err instanceof Error ? err.message : 'Subtitle lookup failed.');
      setTracks([]);
    } finally {
      setIsSearching(false);
    }
  };

  const handleSelectTrack = async (track: SubtitleTrackOption) => {
    setIsLoadingTrack(track.id);
    setSearchError(null);
    try {
      const res = await fetch('/api/subtitles/fetch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: track.downloadUrl }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'Could not download subtitle track.');
      }
      const cues = parseSubtitleContent(data.content || '');
      if (cues.length === 0) {
        throw new Error('This subtitle file contained no readable dialogue cues.');
      }
      onUpdateSubtitle({
        id: track.id,
        title: matchedTitle || searchTitle || track.fileName,
        langLabel: track.langLabel,
        fileName: track.fileName,
        cues,
        offsetSec: 0,
        fpsScale: 1,
      });
    } catch (err) {
      setSearchError(err instanceof Error ? err.message : 'Failed to load subtitle track.');
    } finally {
      setIsLoadingTrack(null);
    }
  };

  const handleUploadFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const cues = parseSubtitleContent(text);
      if (cues.length === 0) {
        setSearchError('Could not parse cues from that subtitle file. Please choose a valid .srt or .vtt file.');
        return;
      }
      setSearchError(null);
      onUpdateSubtitle({
        id: `local-${Date.now()}`,
        title: searchTitle || file.name.replace(/\.[^.]+$/, ''),
        langLabel: 'Custom File',
        fileName: file.name,
        cues,
        offsetSec: 0,
        fpsScale: 1,
      });
    } finally {
      e.target.value = '';
    }
  };

  const updateOffset = (nextOffset: number) => {
    if (!activeSubtitle) return;
    const clamped = Math.max(-30, Math.min(30, Number(nextOffset.toFixed(2))));
    onUpdateSubtitle({ ...activeSubtitle, offsetSec: clamped });
  };

  const updateFpsScale = (fpsScale: number) => {
    if (!activeSubtitle) return;
    onUpdateSubtitle({ ...activeSubtitle, fpsScale });
  };

  const handleAlignCueToSpokenTime = (cue: SubtitleCue) => {
    if (!activeSubtitle) return;
    const raw = spokenTimeInputs[cue.id] || '';
    const spokenSec = parseMinutesSecondsInput(raw);
    if (spokenSec === null) return;
    const scaledStart = cue.startSec * activeSubtitle.fpsScale;
    const newOffset = Number((spokenSec - scaledStart).toFixed(2));
    onUpdateSubtitle({ ...activeSubtitle, offsetSec: newOffset });
  };

  const visibleCues = useMemo(() => {
    if (!activeSubtitle) return [];
    const q = cueFilter.trim().toLowerCase();
    const list = q
      ? activeSubtitle.cues.filter((c) => c.text.toLowerCase().includes(q))
      : activeSubtitle.cues;
    return list.slice(0, 60);
  }, [activeSubtitle, cueFilter]);

  const matchingHistoryItem = useMemo(() => {
    if (!activeSubtitle) return history.find((h) => h.kind === 'movie' || h.kind === 'series') || null;
    const target = activeSubtitle.title.toLowerCase().split('(')[0].trim();
    return (
      history.find((h) => h.title.toLowerCase().includes(target)) ||
      history.find((h) => h.kind === 'movie' || h.kind === 'series') ||
      null
    );
  }, [activeSubtitle, history]);

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600/20 text-blue-400">
            <Captions className="h-6 w-6" />
          </div>
          <div>
            <h1 className="font-display text-3xl font-bold text-white">
              Subtitles &amp; Dialogue Sync
            </h1>
            <p className="text-sm text-slate-400">
              Find subtitles in your preferred language and calibrate them millisecond-for-millisecond to match the talking.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <input
            ref={fileInputRef}
            type="file"
            accept=".srt,.vtt,.txt"
            onChange={handleUploadFile}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-[#0E1422] px-4 py-2 text-sm font-medium text-slate-200 hover:bg-white/5 whitespace-nowrap"
          >
            <Upload className="h-4 w-4 text-blue-400" />
            <span>Load .SRT / .VTT</span>
          </button>

          {activeSubtitle && matchingHistoryItem && (
            <button
              type="button"
              onClick={() => onResumeHistory(matchingHistoryItem)}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-500 whitespace-nowrap"
            >
              <Play className="h-4 w-4 fill-white" />
              <span>Watch With Subtitles</span>
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Search & Track Picker */}
        <section className="space-y-5 lg:col-span-5">
          <div className="rounded-2xl border border-white/10 bg-[#0E1422] p-5 space-y-4">
            <h2 className="font-display text-lg font-semibold text-white">
              1. Choose Movie or Series Subtitles
            </h2>

            {quickTitles.length > 0 && (
              <div>
                <div className="mb-2 text-xs font-medium text-slate-400">
                  Quick Pick from Recent / Library
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {quickTitles.map((qt) => (
                    <button
                      key={qt.label}
                      type="button"
                      onClick={() => {
                        setSearchTitle(qt.label);
                        setMediaType(qt.type);
                        handleSearch(undefined, qt.label, qt.type);
                      }}
                      className="rounded-lg border border-white/10 bg-[#090D16] px-2.5 py-1 text-xs text-slate-300 hover:border-blue-500/50 hover:text-white truncate max-w-[180px]"
                    >
                      {qt.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <form onSubmit={handleSearch} className="space-y-3">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchTitle}
                  onChange={(e) => setSearchTitle(e.target.value)}
                  placeholder="Enter movie or TV series title..."
                  className="w-full rounded-xl border border-white/15 bg-[#090D16] py-2.5 pl-9 pr-3 text-sm text-white placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <select
                  value={mediaType}
                  onChange={(e) => setMediaType(e.target.value as 'movie' | 'series')}
                  aria-label="Title type"
                  className="rounded-lg border border-white/15 bg-[#090D16] px-3 py-2 text-xs font-medium text-white focus:border-blue-500 focus:outline-none"
                >
                  <option value="movie">Movie</option>
                  <option value="series">TV Series</option>
                </select>

                <select
                  value={subLang}
                  onChange={(e) => setSubLang(e.target.value)}
                  aria-label="Subtitle language"
                  className="rounded-lg border border-white/15 bg-[#090D16] px-3 py-2 text-xs font-medium text-white focus:border-blue-500 focus:outline-none"
                >
                  {SUPPORTED_LANGUAGES.map((lang) => (
                    <option key={lang.code} value={lang.code}>
                      {lang.label}
                    </option>
                  ))}
                </select>
              </div>

              {mediaType === 'series' && (
                <div className="grid grid-cols-2 gap-3">
                  <label className="flex items-center justify-between rounded-lg border border-white/10 bg-[#090D16] px-3 py-2 text-xs text-slate-300">
                    <span>Season</span>
                    <input
                      type="number"
                      min={1}
                      max={99}
                      value={season}
                      onChange={(e) => setSeason(Math.max(1, Number(e.target.value) || 1))}
                      className="w-14 bg-transparent text-right font-mono text-white focus:outline-none"
                    />
                  </label>
                  <label className="flex items-center justify-between rounded-lg border border-white/10 bg-[#090D16] px-3 py-2 text-xs text-slate-300">
                    <span>Episode</span>
                    <input
                      type="number"
                      min={1}
                      max={999}
                      value={episode}
                      onChange={(e) => setEpisode(Math.max(1, Number(e.target.value) || 1))}
                      className="w-14 bg-transparent text-right font-mono text-white focus:outline-none"
                    />
                  </label>
                </div>
              )}

              <button
                type="submit"
                disabled={isSearching || !searchTitle.trim()}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-500 disabled:opacity-50"
              >
                {isSearching ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Searching Subtitles...</span>
                  </>
                ) : (
                  <span>Search Subtitle Tracks</span>
                )}
              </button>
            </form>

            {searchError && (
              <p className="rounded-lg border border-amber-500/30 bg-amber-950/30 px-3 py-2 text-xs text-amber-200">
                {searchError}
              </p>
            )}
          </div>

          {/* Results Track List */}
          <div className="rounded-2xl border border-white/10 bg-[#0E1422] p-5">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="font-display text-sm font-semibold text-white">
                {matchedTitle ? `Available Tracks for ${matchedTitle}` : 'Subtitle Tracks'}
              </h3>
              <span className="font-mono text-xs text-slate-400 tabular-nums">
                {tracks.length} tracks
              </span>
            </div>

            {tracks.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-400">
                Search for a movie or episode above to list synchronized subtitle files across releases and languages.
              </p>
            ) : (
              <div className="max-h-[420px] space-y-2 overflow-y-auto pr-1">
                {tracks.map((track) => {
                  const isActive = activeSubtitle?.id === track.id;
                  const loading = isLoadingTrack === track.id;
                  return (
                    <div
                      key={track.id}
                      className={`flex items-center justify-between gap-3 rounded-xl border p-3 transition-colors ${
                        isActive
                          ? 'border-blue-500 bg-blue-600/15'
                          : 'border-white/10 bg-[#090D16] hover:border-white/25'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-xs font-semibold text-white">
                          {track.fileName}
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-400 tabular-nums">
                          <span className="text-blue-300 font-medium">{track.langLabel}</span>
                          {track.releaseFormat && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>{track.releaseFormat}</span>
                            </>
                          )}
                          {track.fps && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>{track.fps} fps</span>
                            </>
                          )}
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={loading}
                        onClick={() => handleSelectTrack(track)}
                        className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 ${
                          isActive
                            ? 'bg-emerald-600 text-white'
                            : 'bg-blue-600 text-white hover:bg-blue-500'
                        }`}
                      >
                        {loading ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : isActive ? (
                          <>
                            <Check className="h-3.5 w-3.5" />
                            <span>Active</span>
                          </>
                        ) : (
                          <span>Select</span>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* Right: Sync With Talking Calibration */}
        <section className="rounded-2xl border border-white/10 bg-[#0E1422] p-6 lg:col-span-7">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-4">
            <div className="flex items-center gap-2.5">
              <SlidersHorizontal className="h-5 w-5 text-blue-400" />
              <div>
                <h2 className="font-display text-lg font-semibold text-white">
                  2. Sync Subtitles With Talking
                </h2>
                <p className="text-xs text-slate-400">
                  {activeSubtitle
                    ? `${activeSubtitle.fileName} · ${activeSubtitle.langLabel} · ${activeSubtitle.cues.length.toLocaleString()} dialogue cues`
                    : 'Select a subtitle track or upload an .SRT file to calibrate speech timing.'}
                </p>
              </div>
            </div>

            {activeSubtitle && (
              <button
                type="button"
                onClick={() => onUpdateSubtitle(null)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-3 py-1.5 text-xs font-medium text-slate-300 hover:bg-white/5 hover:text-white"
              >
                <Trash2 className="h-3.5 w-3.5 text-rose-400" />
                <span>Turn Off</span>
              </button>
            )}
          </div>

          {!activeSubtitle ? (
            <div className="flex min-h-[360px] flex-col items-center justify-center text-center px-6">
              <Captions className="h-12 w-12 text-slate-500" />
              <p className="mt-3 text-sm font-medium text-white">No Subtitle Track Loaded</p>
              <p className="mt-1 max-w-md text-xs text-slate-400">
                Pick a subtitle track on the left (or open the CC menu directly inside any video player) to keep words synced with the actors&apos; speech.
              </p>
            </div>
          ) : (
            <div className="mt-5 space-y-6">
              {/* Millisecond Offset Calibration */}
              <div className="rounded-xl border border-white/10 bg-[#090D16] p-4 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-sm font-semibold text-white">Speech Delay / Advance Offset</div>
                    <div className="text-xs text-slate-400">
                      Negative moves text earlier; positive delays text so it waits for speech.
                    </div>
                  </div>
                  <div className="font-mono text-2xl font-bold text-blue-400 tabular-nums">
                    {activeSubtitle.offsetSec >= 0 ? `+${activeSubtitle.offsetSec.toFixed(1)}s` : `${activeSubtitle.offsetSec.toFixed(1)}s`}
                  </div>
                </div>

                <input
                  type="range"
                  min={-10}
                  max={10}
                  step={0.1}
                  value={Math.max(-10, Math.min(10, activeSubtitle.offsetSec))}
                  onChange={(e) => updateOffset(Number(e.target.value))}
                  aria-label="Subtitle timing offset"
                  className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-white/15 accent-blue-500"
                />

                <div className="flex flex-wrap items-center gap-2">
                  {[-1.0, -0.5, -0.1].map((delta) => (
                    <button
                      key={delta}
                      type="button"
                      onClick={() => updateOffset(activeSubtitle.offsetSec + delta)}
                      className="rounded-lg border border-white/15 bg-[#0E1422] px-3 py-1.5 font-mono text-xs font-medium text-slate-200 hover:bg-white/10"
                    >
                      {delta}s
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => updateOffset(0)}
                    className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-[#0E1422] px-3 py-1.5 text-xs font-medium text-slate-300 hover:bg-white/10"
                  >
                    <RotateCcw className="h-3 w-3" />
                    <span>0.0s</span>
                  </button>
                  {[0.1, 0.5, 1.0].map((delta) => (
                    <button
                      key={delta}
                      type="button"
                      onClick={() => updateOffset(activeSubtitle.offsetSec + delta)}
                      className="rounded-lg border border-white/15 bg-[#0E1422] px-3 py-1.5 font-mono text-xs font-medium text-slate-200 hover:bg-white/10"
                    >
                      +{delta}s
                    </button>
                  ))}
                </div>
              </div>

              {/* FPS Drift & Appearance */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-white/10 bg-[#090D16] p-4">
                  <div className="text-xs font-semibold text-white">Fix Gradual Drift (FPS Match)</div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {[
                      { label: 'Native 1.0x', scale: 1 },
                      { label: '23.976→25', scale: 25 / 23.976 },
                      { label: '25→23.976', scale: 23.976 / 25 },
                    ].map((preset) => (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => updateFpsScale(preset.scale)}
                        className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                          Math.abs(activeSubtitle.fpsScale - preset.scale) < 0.002
                            ? 'bg-blue-600 text-white'
                            : 'border border-white/10 bg-[#0E1422] text-slate-300 hover:text-white'
                        }`}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="rounded-xl border border-white/10 bg-[#090D16] p-4">
                  <div className="text-xs font-semibold text-white">Subtitle Text Size</div>
                  <div className="mt-2 flex gap-1.5">
                    {(['small', 'medium', 'large'] as const).map((sz) => (
                      <button
                        key={sz}
                        type="button"
                        onClick={() =>
                          onUpdateSettings({ ...settings, subtitleFontSize: sz })
                        }
                        className={`flex-1 rounded-lg px-3 py-1.5 text-xs font-medium capitalize transition-colors ${
                          settings.subtitleFontSize === sz
                            ? 'bg-blue-600 text-white'
                            : 'border border-white/10 bg-[#0E1422] text-slate-300 hover:text-white'
                        }`}
                      >
                        {sz}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Dialogue Cue Snapping Timeline */}
              <div>
                <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h3 className="font-display text-sm font-semibold text-white">
                      Snap Any Spoken Line to Exact Video Timestamp
                    </h3>
                    <p className="text-xs text-slate-400">
                      Find a line you heard, enter the video time (MM:SS) when the actor spoke it, and align the entire file.
                    </p>
                  </div>
                  <input
                    type="search"
                    value={cueFilter}
                    onChange={(e) => setCueFilter(e.target.value)}
                    placeholder="Filter spoken words..."
                    className="rounded-lg border border-white/15 bg-[#090D16] px-3 py-1.5 text-xs text-white placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
                  />
                </div>

                <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
                  {visibleCues.map((cue) => {
                    const adjustedStart = Math.max(
                      0,
                      cue.startSec * activeSubtitle.fpsScale + activeSubtitle.offsetSec
                    );
                    return (
                      <div
                        key={cue.id}
                        className="flex flex-col gap-2 rounded-xl border border-white/10 bg-[#090D16] p-3 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 font-mono text-[11px] text-blue-400 tabular-nums">
                            <Clock className="h-3 w-3 shrink-0" />
                            <span>{formatSubtitleTime(adjustedStart)}</span>
                          </div>
                          <p className="mt-1 text-xs leading-relaxed text-slate-100 whitespace-pre-line">
                            {cue.text}
                          </p>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <input
                            type="text"
                            value={spokenTimeInputs[cue.id] || ''}
                            onChange={(e) =>
                              setSpokenTimeInputs((prev) => ({
                                ...prev,
                                [cue.id]: e.target.value,
                              }))
                            }
                            placeholder="MM:SS"
                            className="w-16 rounded-lg border border-white/15 bg-[#0E1422] px-2 py-1 text-center font-mono text-xs text-white focus:border-blue-500 focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => handleAlignCueToSpokenTime(cue)}
                            className="rounded-lg bg-blue-600/20 px-2.5 py-1 text-xs font-medium text-blue-300 hover:bg-blue-600 hover:text-white whitespace-nowrap"
                          >
                            Sync Line
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
