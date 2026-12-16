import React, { useCallback, useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  FolderOpen,
  Gamepad2,
  Loader2,
  Maximize2,
  QrCode,
  RefreshCw,
  Search,
  Smartphone,
  Upload,
  X,
} from 'lucide-react';
import {
  PairedControllerInfo,
  RetroGameCatalogItem,
  ResolvedRomPayload,
} from '../types/iptv';

const SYSTEMS: Array<{ id: string; label: string }> = [
  { id: 'all', label: 'All Systems' },
  { id: 'arcade', label: 'Arcade' },
  { id: 'nes', label: 'NES' },
  { id: 'snes', label: 'SNES' },
  { id: 'genesis', label: 'Sega Genesis' },
  { id: 'gba', label: 'GBA' },
  { id: 'gb', label: 'Game Boy' },
  { id: 'atari2600', label: 'Atari 2600' },
  { id: 'n64', label: 'Nintendo 64' },
  { id: 'gamegear', label: 'Game Gear' },
];

const CORE_OPTIONS: Array<{ id: string; label: string }> = [
  { id: 'mame2003_plus', label: 'Arcade (MAME 2003+)' },
  { id: 'fbneo', label: 'Arcade (FBNeo)' },
  { id: 'nes', label: 'Nintendo (NES)' },
  { id: 'snes', label: 'Super Nintendo (SNES)' },
  { id: 'segaMD', label: 'Sega Genesis / MD' },
  { id: 'gba', label: 'Game Boy Advance' },
  { id: 'gb', label: 'Game Boy / Color' },
  { id: 'atari2600', label: 'Atari 2600' },
  { id: 'n64', label: 'Nintendo 64' },
  { id: 'segaGG', label: 'Sega Game Gear' },
  { id: 'segaMS', label: 'Sega Master System' },
];

function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 6; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

function detectCoreFromFilename(name: string): string {
  const ext = name.split('.').pop()?.toLowerCase() || '';
  if (ext === 'nes') return 'nes';
  if (ext === 'sfc' || ext === 'smc') return 'snes';
  if (ext === 'gba') return 'gba';
  if (ext === 'gb' || ext === 'gbc') return 'gb';
  if (ext === 'gen' || ext === 'md' || ext === 'bin') return 'segaMD';
  if (ext === 'a26') return 'atari2600';
  if (ext === 'z64' || ext === 'n64' || ext === 'v64') return 'n64';
  if (ext === 'gg') return 'segaGG';
  if (ext === 'sms') return 'segaMS';
  return 'mame2003_plus';
}

const BUTTON_NAMES: Record<number, string> = {
  0: 'B',
  1: 'Y',
  2: 'SELECT',
  3: 'START',
  4: 'UP',
  5: 'DOWN',
  6: 'LEFT',
  7: 'RIGHT',
  8: 'A',
  9: 'X',
  10: 'L',
  11: 'R',
};

export const GamesView: React.FC = () => {
  const [system, setSystem] = useState('all');
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [page, setPage] = useState(1);
  const [games, setGames] = useState<RetroGameCatalogItem[]>([]);
  const [totalGames, setTotalGames] = useState(0);
  const [isLoadingCatalog, setIsLoadingCatalog] = useState(true);
  const [catalogError, setCatalogError] = useState<string | null>(null);

  const [activeGame, setActiveGame] = useState<ResolvedRomPayload | null>(null);
  const [selectedCore, setSelectedCore] = useState('nes');
  const [isResolvingRom, setIsResolvingRom] = useState(false);
  const [romError, setRomError] = useState<string | null>(null);
  const [failedThumbs, setFailedThumbs] = useState<Record<string, boolean>>({});

  // Phone QR Pairing state
  const [roomCode, setRoomCode] = useState<string>(() => {
    const saved = sessionStorage.getItem('coyb_gamepad_room');
    if (saved && /^[A-Z0-9]{4,12}$/.test(saved)) return saved;
    const fresh = generateRoomCode();
    sessionStorage.setItem('coyb_gamepad_room', fresh);
    return fresh;
  });
  const [showQrModal, setShowQrModal] = useState(false);
  const [qrOrigin, setQrOrigin] = useState(() =>
    typeof window !== 'undefined' ? window.location.origin : ''
  );
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [pairedControllers, setPairedControllers] = useState<PairedControllerInfo[]>([]);
  const [lastButtonFlash, setLastButtonFlash] = useState<string | null>(null);
  const [pairTransport, setPairTransport] = useState<'ws' | 'sse' | 'connecting'>('connecting');

  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const localObjectUrlRef = useRef<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const flashTimerRef = useRef<number | null>(null);

  const controllerUrl = `${qrOrigin.replace(/\/+$/, '')}/?controller=${roomCode}`;

  // Debounce catalog search
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setPage(1);
      setDebouncedSearch(searchInput.trim());
    }, 320);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  // Fetch 1000s of games from catalog
  const fetchCatalog = useCallback(async () => {
    setIsLoadingCatalog(true);
    setCatalogError(null);
    try {
      const params = new URLSearchParams({
        system,
        q: debouncedSearch,
        page: String(page),
        limit: '36',
      });
      const res = await fetch(`/api/games/catalog?${params.toString()}`);
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'Could not load retro games.');
      }
      setGames(Array.isArray(data.items) ? data.items : []);
      setTotalGames(Number(data.total || 0));
    } catch (err) {
      setCatalogError(
        err instanceof Error ? err.message : 'Could not fetch retro game catalog.'
      );
    } finally {
      setIsLoadingCatalog(false);
    }
  }, [system, debouncedSearch, page]);

  useEffect(() => {
    fetchCatalog();
  }, [fetchCatalog]);

  // Generate QR code image whenever URL or modal opens
  useEffect(() => {
    let active = true;
    QRCode.toDataURL(controllerUrl, {
      width: 280,
      margin: 2,
      color: {
        dark: '#090D16',
        light: '#FFFFFF',
      },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [controllerUrl]);

  // Forward phone controller message into the EmulatorJS iframe
  const forwardGamepadMessage = useCallback(
    (msg: { type?: string; controllers?: PairedControllerInfo[]; player?: number; buttonId?: number; pressed?: boolean }) => {
      if (msg.type === 'room:state' && Array.isArray(msg.controllers)) {
        setPairedControllers(msg.controllers);
        return;
      }
      if (msg.type === 'input' && typeof msg.buttonId === 'number') {
        if (iframeRef.current?.contentWindow) {
          iframeRef.current.contentWindow.postMessage(
            {
              source: 'coyb-gamepad',
              player: msg.player ?? 0,
              buttonId: msg.buttonId,
              pressed: Boolean(msg.pressed),
            },
            '*'
          );
        }
        if (msg.pressed) {
          const btnName = BUTTON_NAMES[msg.buttonId] || `BTN ${msg.buttonId}`;
          setLastButtonFlash(`P${(msg.player ?? 0) + 1} · ${btnName}`);
          if (flashTimerRef.current) window.clearTimeout(flashTimerRef.current);
          flashTimerRef.current = window.setTimeout(() => setLastButtonFlash(null), 700);
        }
      }
    },
    []
  );

  // Connect real-time host pairing bridge (WebSocket primary + SSE fallback)
  useEffect(() => {
    let disposed = false;
    let ws: WebSocket | null = null;
    let sse: EventSource | null = null;
    let reconnectTimer: number | null = null;

    const startSseFallback = () => {
      if (disposed || sse) return;
      const es = new EventSource(`/api/gamepad/events?room=${encodeURIComponent(roomCode)}`);
      sse = es;
      es.onopen = () => {
        if (!disposed) setPairTransport('sse');
      };
      es.onmessage = (ev) => {
        try {
          forwardGamepadMessage(JSON.parse(ev.data));
        } catch {
          // Ignore malformed event
        }
      };
      es.onerror = () => {
        if (!disposed) setPairTransport('connecting');
      };
    };

    const connectWs = () => {
      if (disposed) return;
      setPairTransport('connecting');
      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${proto}//${window.location.host}/ws/gamepad?room=${encodeURIComponent(roomCode)}&role=host`;
      let opened = false;
      try {
        ws = new WebSocket(wsUrl);
      } catch {
        startSseFallback();
        return;
      }

      const fallbackGuard = window.setTimeout(() => {
        if (!opened && !disposed) {
          ws?.close();
          startSseFallback();
        }
      }, 2500);

      ws.onopen = () => {
        opened = true;
        window.clearTimeout(fallbackGuard);
        if (sse) {
          sse.close();
          sse = null;
        }
        if (!disposed) setPairTransport('ws');
      };

      ws.onmessage = (ev) => {
        try {
          forwardGamepadMessage(JSON.parse(ev.data));
        } catch {
          // Ignore
        }
      };

      ws.onerror = () => {
        window.clearTimeout(fallbackGuard);
        if (!opened) startSseFallback();
      };

      ws.onclose = () => {
        window.clearTimeout(fallbackGuard);
        if (disposed) return;
        if (!opened) {
          startSseFallback();
        } else {
          setPairTransport('connecting');
          reconnectTimer = window.setTimeout(connectWs, 2000);
        }
      };
    };

    connectWs();

    return () => {
      disposed = true;
      if (reconnectTimer) window.clearTimeout(reconnectTimer);
      ws?.close();
      sse?.close();
    };
  }, [roomCode, forwardGamepadMessage]);

  useEffect(() => {
    return () => {
      if (localObjectUrlRef.current) {
        URL.revokeObjectURL(localObjectUrlRef.current);
      }
      if (flashTimerRef.current) {
        window.clearTimeout(flashTimerRef.current);
      }
    };
  }, []);

  const handleLaunchCatalogGame = async (item: RetroGameCatalogItem) => {
    setIsResolvingRom(true);
    setRomError(null);
    try {
      const res = await fetch(`/api/games/resolve/${encodeURIComponent(item.identifier)}`);
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'Could not resolve game ROM.');
      }
      if (localObjectUrlRef.current) {
        URL.revokeObjectURL(localObjectUrlRef.current);
        localObjectUrlRef.current = null;
      }
      setActiveGame(data);
      setSelectedCore(data.core || item.core || 'nes');
    } catch (err) {
      setRomError(
        err instanceof Error ? err.message : 'Unable to launch this ROM.'
      );
    } finally {
      setIsResolvingRom(false);
    }
  };

  const handleLoadLocalRom = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (localObjectUrlRef.current) {
      URL.revokeObjectURL(localObjectUrlRef.current);
    }
    const blobUrl = URL.createObjectURL(file);
    localObjectUrlRef.current = blobUrl;
    const detectedCore = detectCoreFromFilename(file.name);
    setRomError(null);
    setActiveGame({
      identifier: `local-${Date.now()}`,
      title: file.name.replace(/\.[^.]+$/, ''),
      core: detectedCore,
      systemLabel: CORE_OPTIONS.find((c) => c.id === detectedCore)?.label || 'Custom ROM',
      fileName: file.name,
      fileSize: file.size,
      romUrl: blobUrl,
    });
    setSelectedCore(detectedCore);
    e.target.value = '';
  };

  const handleRegenerateRoom = () => {
    const fresh = generateRoomCode();
    sessionStorage.setItem('coyb_gamepad_room', fresh);
    setPairedControllers([]);
    setRoomCode(fresh);
  };

  const handleCopyControllerUrl = async () => {
    try {
      await navigator.clipboard.writeText(controllerUrl);
      setCopiedUrl(true);
      window.setTimeout(() => setCopiedUrl(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleFullscreen = () => {
    const el = stageRef.current;
    if (!el) return;
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else {
      el.requestFullscreen().catch(() => {});
    }
  };

  const totalPages = Math.max(1, Math.min(200, Math.ceil(totalGames / 36)));

  const emulatorIframeSrc = activeGame
    ? `/emulator.html?core=${encodeURIComponent(selectedCore)}&rom=${encodeURIComponent(activeGame.romUrl)}&title=${encodeURIComponent(activeGame.title)}`
    : '';

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 lg:px-8">
      {/* Header Row */}
      <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold text-white">
            Retro Games Emulator
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Play {totalGames > 0 ? totalGames.toLocaleString() : '22,000+'} arcade and console classics in your browser, or pair your phone via QR code as a wireless controller.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <input
            ref={fileInputRef}
            type="file"
            accept=".nes,.sfc,.smc,.gb,.gbc,.gba,.gen,.md,.bin,.a26,.a78,.z64,.n64,.gg,.sms,.zip"
            onChange={handleLoadLocalRom}
            className="hidden"
          />

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-[#0E1422] px-4 py-2 text-sm font-medium text-slate-200 transition-colors hover:bg-[#161F34] whitespace-nowrap shrink-0"
          >
            <Upload className="h-4 w-4 text-blue-400" />
            <span>Load Local ROM</span>
          </button>

          <button
            type="button"
            onClick={() => setShowQrModal(true)}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-500 whitespace-nowrap shrink-0"
          >
            <QrCode className="h-4 w-4" />
            <span>
              {pairedControllers.length > 0
                ? `Phone Paired (${pairedControllers.length})`
                : 'Pair Phone Controller'}
            </span>
          </button>
        </div>
      </div>

      {/* ROM Launch Status / Error */}
      {(isResolvingRom || romError) && (
        <div
          className={`mb-6 flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm ${
            romError
              ? 'border-red-500/40 bg-red-950/30 text-red-200'
              : 'border-blue-500/30 bg-blue-950/30 text-blue-200'
          }`}
        >
          <div className="flex items-center gap-2.5">
            {isResolvingRom && <Loader2 className="h-4 w-4 animate-spin text-blue-400" />}
            <span>{romError || 'Preparing ROM cartridge and emulator core...'}</span>
          </div>
          {romError && (
            <button
              type="button"
              onClick={() => setRomError(null)}
              className="rounded p-1 text-red-300 hover:bg-red-500/20"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      )}

      {/* Active Emulator Viewport */}
      {activeGame && (
        <section
          ref={stageRef}
          className="mb-8 overflow-hidden rounded-2xl border border-white/15 bg-[#060911]"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#0D1322] px-4 py-3">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-600/20 text-blue-400">
                <Gamepad2 className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <h2 className="truncate font-display text-base font-semibold text-white">
                  {activeGame.title}
                </h2>
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                  <span>{activeGame.systemLabel}</span>
                  <span aria-hidden="true">·</span>
                  <span className="truncate max-w-[220px]">{activeGame.fileName}</span>
                  {pairedControllers.length > 0 && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="text-emerald-400 font-medium">
                        {pairedControllers.length} Phone Pad Active
                      </span>
                    </>
                  )}
                  {lastButtonFlash && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono text-blue-300">{lastButtonFlash}</span>
                    </>
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <label className="flex items-center gap-2 text-xs text-slate-400">
                <span className="hidden sm:inline">Core</span>
                <select
                  value={selectedCore}
                  onChange={(e) => setSelectedCore(e.target.value)}
                  className="rounded-lg border border-white/15 bg-[#090D16] px-2.5 py-1.5 text-xs text-white focus:border-blue-500 focus:outline-none"
                >
                  {CORE_OPTIONS.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </label>

              <button
                type="button"
                onClick={() => setShowQrModal(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#090D16] px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/5 whitespace-nowrap"
              >
                <QrCode className="h-3.5 w-3.5 text-blue-400" />
                <span>Pair Phone</span>
              </button>

              <button
                type="button"
                onClick={handleFullscreen}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#090D16] px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/5 whitespace-nowrap"
              >
                <Maximize2 className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Fullscreen</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveGame(null)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-white hover:bg-white/10 whitespace-nowrap"
              >
                <X className="h-3.5 w-3.5" />
                <span>Close Game</span>
              </button>
            </div>
          </div>

          <div className="relative aspect-[16/10] w-full max-h-[72vh] bg-[#05080F]">
            <iframe
              ref={iframeRef}
              key={`${activeGame.identifier}-${selectedCore}`}
              src={emulatorIframeSrc}
              title={activeGame.title}
              allow="autoplay; fullscreen; gamepad"
              className="h-full w-full border-0"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 bg-[#0A0F1B] px-4 py-2.5 text-xs text-slate-400">
            <div>
              Keyboard: Arrows Move · Z = B · X = A · A = Y · S = X · Enter = Start · Shift = Select
            </div>
            <div className="font-mono text-slate-300">
              Room {roomCode} ·{' '}
              {pairedControllers.length > 0
                ? pairedControllers.map((c) => `P${c.player + 1}: ${c.deviceName}`).join(', ')
                : 'Scan QR to use phone as gamepad'}
            </div>
          </div>
        </section>
      )}

      {/* Search & Console System Filters */}
      <div className="mb-6 flex flex-col gap-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 max-w-xl">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search 22,000+ games (e.g. Sonic, Pac-Man, Street Fighter, Zelda)..."
              className="w-full rounded-xl border border-white/15 bg-[#0E1422] py-2.5 pl-10 pr-9 text-sm text-white placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => setSearchInput('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                aria-label="Clear search"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-3 text-xs text-slate-400 tabular-nums">
            <span>
              {totalGames > 0
                ? `${totalGames.toLocaleString()} games found`
                : isLoadingCatalog
                  ? 'Searching library...'
                  : '0 results'}
            </span>
            <button
              type="button"
              onClick={fetchCatalog}
              disabled={isLoadingCatalog}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#0E1422] px-3 py-1.5 text-xs font-medium text-slate-300 hover:text-white disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isLoadingCatalog ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {SYSTEMS.map((s) => {
            const active = system === s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  setSystem(s.id);
                  setPage(1);
                }}
                className={`rounded-lg px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-blue-600 text-white'
                    : 'border border-white/10 bg-[#0E1422] text-slate-300 hover:bg-[#151E32] hover:text-white'
                }`}
              >
                {s.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Games Grid */}
      {isLoadingCatalog ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          {Array.from({ length: 12 }).map((_, i) => (
            <div
              key={i}
              className="h-60 animate-pulse rounded-xl border border-white/10 bg-[#0E1422]"
            />
          ))}
        </div>
      ) : catalogError ? (
        <div className="flex min-h-[280px] flex-col items-center justify-center rounded-2xl border border-white/10 bg-[#0E1422] p-6 text-center">
          <Gamepad2 className="h-10 w-10 text-slate-500" />
          <p className="mt-3 text-sm font-medium text-white">{catalogError}</p>
          <button
            type="button"
            onClick={fetchCatalog}
            className="mt-4 rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-500"
          >
            Try Again
          </button>
        </div>
      ) : games.length === 0 ? (
        <div className="flex min-h-[260px] flex-col items-center justify-center rounded-2xl border border-white/10 bg-[#0E1422] p-6 text-center">
          <FolderOpen className="h-10 w-10 text-slate-500" />
          <p className="mt-3 text-sm font-medium text-white">No games matched your filter</p>
          <p className="mt-1 text-xs text-slate-400">
            Try another keyword or switch back to All Systems, or load your own ROM file above.
          </p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
            {games.map((game) => {
              const imgFailed = Boolean(failedThumbs[game.identifier]);
              const isPlaying = activeGame?.identifier === game.identifier;
              return (
                <button
                  key={game.identifier}
                  type="button"
                  onClick={() => handleLaunchCatalogGame(game)}
                  className={`group flex flex-col overflow-hidden rounded-xl border text-left transition-all duration-150 hover:-translate-y-0.5 ${
                    isPlaying
                      ? 'border-blue-500 bg-[#131D34]'
                      : 'border-white/10 bg-[#0E1422] hover:border-blue-500/60 hover:bg-[#131B2E]'
                  }`}
                >
                  <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#151E33]">
                    {!imgFailed ? (
                      <img
                        src={game.thumbnail}
                        alt={game.title}
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        onError={() =>
                          setFailedThumbs((prev) => ({ ...prev, [game.identifier]: true }))
                        }
                        className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#16233F] to-[#0B101D] p-3 text-center">
                        <Gamepad2 className="h-7 w-7 text-blue-400/70" />
                        <span className="mt-1.5 line-clamp-2 text-[11px] font-medium text-slate-300">
                          {game.systemLabel}
                        </span>
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent opacity-0 transition-opacity group-hover:opacity-100 flex items-end p-2.5">
                      <span className="text-xs font-semibold text-white">Play Now</span>
                    </div>
                  </div>

                  <div className="flex flex-1 flex-col justify-between p-3">
                    <div className="line-clamp-2 text-sm font-medium text-white leading-snug">
                      {game.title}
                    </div>
                    <div className="mt-2 flex items-center gap-1.5 text-xs text-slate-400 truncate">
                      <span className="truncate text-blue-300">{game.systemLabel}</span>
                      {game.year && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">{game.year}</span>
                        </>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="mt-8 flex items-center justify-center gap-3">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#0E1422] px-4 py-2 text-xs font-medium text-white hover:bg-white/5 disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" />
                <span>Previous</span>
              </button>
              <span className="font-mono text-xs text-slate-400 tabular-nums">
                Page {page} of {totalPages}
              </span>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#0E1422] px-4 py-2 text-xs font-medium text-white hover:bg-white/5 disabled:opacity-40"
              >
                <span>Next</span>
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </>
      )}

      {/* QR Code Mobile Controller Pairing Modal */}
      {showQrModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="qr-pair-title"
        >
          <div className="w-full max-w-lg rounded-2xl border border-white/15 bg-[#0E1422] p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600/20 text-blue-400">
                  <Smartphone className="h-5 w-5" />
                </div>
                <div>
                  <h2 id="qr-pair-title" className="font-display text-xl font-bold text-white">
                    Pair Phone Gamepad
                  </h2>
                  <p className="text-xs text-slate-400">
                    Scan this QR code with your phone camera to turn it into a wireless controller.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowQrModal(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
                aria-label="Close pairing dialog"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-[220px_1fr] sm:items-center">
              <div className="flex flex-col items-center justify-center rounded-xl bg-white p-3">
                {qrDataUrl ? (
                  <img
                    src={qrDataUrl}
                    alt={`Scan to pair phone controller to room ${roomCode}`}
                    className="h-48 w-48"
                  />
                ) : (
                  <div className="flex h-48 w-48 items-center justify-center text-xs text-slate-600">
                    Generating QR...
                  </div>
                )}
                <div className="mt-2 font-mono text-sm font-bold tracking-widest text-[#090D16]">
                  ROOM {roomCode}
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <div className="text-xs font-medium text-slate-300">Pairing Status</div>
                  <div className="mt-1 flex items-center gap-2 text-sm text-white">
                    <span
                      className={`h-2 w-2 rounded-full ${
                        pairedControllers.length > 0
                          ? 'bg-emerald-400'
                          : pairTransport !== 'connecting'
                            ? 'bg-blue-400'
                            : 'bg-amber-400'
                      }`}
                    />
                    <span>
                      {pairedControllers.length > 0
                        ? `${pairedControllers.length} phone connected (${pairedControllers.map((c) => `P${c.player + 1}`).join(', ')})`
                        : pairTransport === 'ws'
                          ? 'Ready for scan (WebSocket live)'
                          : pairTransport === 'sse'
                            ? 'Ready for scan (Live bridge active)'
                            : 'Connecting bridge...'}
                    </span>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300">
                    Host URL in QR Code
                  </label>
                  <input
                    type="url"
                    value={qrOrigin}
                    onChange={(e) => setQrOrigin(e.target.value)}
                    placeholder="https://coyb.onrender.com"
                    className="mt-1 w-full rounded-lg border border-white/15 bg-[#090D16] px-3 py-2 font-mono text-xs text-white focus:border-blue-500 focus:outline-none"
                  />
                  <p className="mt-1 text-[11px] text-slate-400">
                    If testing locally on Wi-Fi, swap localhost for your computer&apos;s LAN IP or your Render URL.
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handleCopyControllerUrl}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#090D16] px-3 py-2 text-xs font-medium text-slate-200 hover:bg-white/5"
                  >
                    {copiedUrl ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-400" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span>Copy Link</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={handleRegenerateRoom}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#090D16] px-3 py-2 text-xs font-medium text-slate-200 hover:bg-white/5"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    <span>New Code</span>
                  </button>

                  <a
                    href={controllerUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-2 text-xs font-medium text-white hover:bg-blue-500"
                  >
                    <Smartphone className="h-3.5 w-3.5" />
                    <span>Open Pad</span>
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
