import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, Gamepad2, Vibrate } from 'lucide-react';

interface MobileGamepadViewProps {
  roomCode: string;
  onExit: () => void;
}

// EmulatorJS RetroPad IDs
const BTN = {
  B: 0,
  Y: 1,
  SELECT: 2,
  START: 3,
  UP: 4,
  DOWN: 5,
  LEFT: 6,
  RIGHT: 7,
  A: 8,
  X: 9,
  L: 10,
  R: 11,
} as const;

export const MobileGamepadView: React.FC<MobileGamepadViewProps> = ({
  roomCode,
  onExit,
}) => {
  const [player, setPlayer] = useState(0);
  const [haptics, setHaptics] = useState(true);
  const [transportMode, setTransportMode] = useState<'ws' | 'http' | 'connecting'>('connecting');
  const [pressedMap, setPressedMap] = useState<Record<number, boolean>>({});

  const wsRef = useRef<WebSocket | null>(null);
  const wsOpenRef = useRef(false);
  const activeButtonsRef = useRef<Set<number>>(new Set());
  const dpadRef = useRef<HTMLDivElement | null>(null);
  const dpadPointerIdRef = useRef<number | null>(null);
  const dpadDirsRef = useRef<number[]>([]);
  const controllerIdRef = useRef<string>(
    `pad-${Math.random().toString(36).slice(2, 9)}`
  );

  const deviceName =
    typeof navigator !== 'undefined' && /iphone|ipad/i.test(navigator.userAgent)
      ? 'iPhone Pad'
      : typeof navigator !== 'undefined' && /android/i.test(navigator.userAgent)
        ? 'Android Pad'
        : 'Touch Pad';

  const sendInput = useCallback(
    (buttonId: number, pressed: boolean) => {
      const wasPressed = activeButtonsRef.current.has(buttonId);
      if (wasPressed === pressed) return;
      if (pressed) {
        activeButtonsRef.current.add(buttonId);
        if (haptics && typeof navigator !== 'undefined' && 'vibrate' in navigator) {
          try {
            navigator.vibrate(12);
          } catch {
            // Ignore vibration unsupported
          }
        }
      } else {
        activeButtonsRef.current.delete(buttonId);
      }

      setPressedMap((prev) => ({ ...prev, [buttonId]: pressed }));

      const ws = wsRef.current;
      if (ws && wsOpenRef.current && ws.readyState === WebSocket.OPEN) {
        ws.send(
          JSON.stringify({
            type: 'input',
            player,
            buttonId,
            pressed,
          })
        );
        return;
      }

      fetch('/api/gamepad/input', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          room: roomCode,
          controllerId: controllerIdRef.current,
          player,
          deviceName,
          buttonId,
          pressed,
        }),
      }).catch(() => {});
    },
    [haptics, player, roomCode, deviceName]
  );

  // Connect WebSocket (with HTTP fallback heartbeat)
  useEffect(() => {
    let disposed = false;
    let reconnectTimer: number | null = null;
    const cid = controllerIdRef.current;

    const registerHttpPresence = () => {
      fetch('/api/gamepad/input', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          room: roomCode,
          controllerId: cid,
          player,
          deviceName,
        }),
      })
        .then((r) => {
          if (r.ok && !disposed && !wsOpenRef.current) {
            setTransportMode('http');
          }
        })
        .catch(() => {});
    };

    const connect = () => {
      if (disposed) return;
      setTransportMode('connecting');
      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const url = `${proto}//${window.location.host}/ws/gamepad?room=${encodeURIComponent(
        roomCode
      )}&role=controller&cid=${encodeURIComponent(cid)}&player=${player}&name=${encodeURIComponent(
        deviceName
      )}`;

      try {
        const ws = new WebSocket(url);
        wsRef.current = ws;

        const guard = window.setTimeout(() => {
          if (!wsOpenRef.current && !disposed) {
            registerHttpPresence();
          }
        }, 1800);

        ws.onopen = () => {
          window.clearTimeout(guard);
          wsOpenRef.current = true;
          if (!disposed) setTransportMode('ws');
        };

        ws.onerror = () => {
          window.clearTimeout(guard);
          wsOpenRef.current = false;
          if (!disposed) registerHttpPresence();
        };

        ws.onclose = () => {
          window.clearTimeout(guard);
          wsOpenRef.current = false;
          if (!disposed) {
            registerHttpPresence();
            reconnectTimer = window.setTimeout(connect, 3000);
          }
        };
      } catch {
        registerHttpPresence();
      }
    };

    connect();

    return () => {
      disposed = true;
      if (reconnectTimer) window.clearTimeout(reconnectTimer);
      wsRef.current?.close();
      fetch('/api/gamepad/input', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        keepalive: true,
        body: JSON.stringify({
          room: roomCode,
          controllerId: cid,
          action: 'leave',
        }),
      }).catch(() => {});
    };
  }, [roomCode, player, deviceName]);

  // Notify player change immediately over open socket
  useEffect(() => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'player', player }));
    }
  }, [player]);

  // 8-way D-Pad touch tracking so thumb slides smoothly across directions
  const updateDpadFromPointer = (clientX: number, clientY: number) => {
    const el = dpadRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = (clientX - cx) / (rect.width / 2);
    const dy = (clientY - cy) / (rect.height / 2);

    const nextDirs: number[] = [];
    if (dy < -0.24) nextDirs.push(BTN.UP);
    if (dy > 0.24) nextDirs.push(BTN.DOWN);
    if (dx < -0.24) nextDirs.push(BTN.LEFT);
    if (dx > 0.24) nextDirs.push(BTN.RIGHT);

    const prevDirs = dpadDirsRef.current;
    for (const d of prevDirs) {
      if (!nextDirs.includes(d)) sendInput(d, false);
    }
    for (const d of nextDirs) {
      if (!prevDirs.includes(d)) sendInput(d, true);
    }
    dpadDirsRef.current = nextDirs;
  };

  const releaseDpad = () => {
    dpadPointerIdRef.current = null;
    for (const d of dpadDirsRef.current) {
      sendInput(d, false);
    }
    dpadDirsRef.current = [];
  };

  const makeButtonProps = (buttonId: number) => ({
    onPointerDown: (e: React.PointerEvent) => {
      e.preventDefault();
      (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
      sendInput(buttonId, true);
    },
    onPointerUp: (e: React.PointerEvent) => {
      e.preventDefault();
      sendInput(buttonId, false);
    },
    onPointerCancel: () => sendInput(buttonId, false),
    onLostPointerCapture: () => sendInput(buttonId, false),
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
  });

  return (
    <div className="flex h-[100dvh] w-screen flex-col justify-between overflow-hidden bg-[#090D16] text-white touch-none select-none">
      {/* Compact Top Bar */}
      <header className="flex h-12 shrink-0 items-center justify-between border-b border-white/10 bg-[#0D1322] px-3 sm:px-5">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onExit}
            className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg border border-white/10 bg-white/5 text-slate-300 hover:text-white"
            aria-label="Exit phone controller"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div className="flex items-center gap-1.5">
            <Gamepad2 className="h-4 w-4 text-blue-400" />
            <span className="font-display text-sm font-bold tracking-tight">COYB PAD</span>
          </div>
          <span className="font-mono text-xs text-slate-400">#{roomCode}</span>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 rounded-lg border border-white/10 bg-[#090D16] p-0.5">
            {[0, 1].map((idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setPlayer(idx)}
                className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                  player === idx
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                P{idx + 1}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setHaptics((v) => !v)}
            className={`inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg border px-2 text-xs ${
              haptics
                ? 'border-blue-500/40 bg-blue-600/20 text-blue-300'
                : 'border-white/10 bg-white/5 text-slate-500'
            }`}
            aria-label="Toggle vibration"
          >
            <Vibrate className="h-4 w-4" />
          </button>

          <div className="flex items-center gap-1.5 pl-1 text-xs">
            <span
              className={`h-2 w-2 rounded-full ${
                transportMode === 'ws'
                  ? 'bg-emerald-400'
                  : transportMode === 'http'
                    ? 'bg-blue-400'
                    : 'bg-amber-400'
              }`}
            />
            <span className="hidden sm:inline text-slate-300">
              {transportMode === 'ws'
                ? 'Live'
                : transportMode === 'http'
                  ? 'Synced'
                  : 'Linking'}
            </span>
          </div>
        </div>
      </header>

      {/* Shoulder Triggers Row (L / R) */}
      <div className="flex items-center justify-between px-4 pt-3 sm:px-8">
        <button
          type="button"
          {...makeButtonProps(BTN.L)}
          className={`flex h-12 w-28 sm:w-36 items-center justify-center rounded-xl border font-display text-sm font-bold tracking-wider transition-transform ${
            pressedMap[BTN.L]
              ? 'scale-95 border-blue-400 bg-blue-600 text-white shadow-lg shadow-blue-600/30'
              : 'border-white/15 bg-[#141D32] text-slate-200'
          }`}
        >
          L
        </button>

        <button
          type="button"
          {...makeButtonProps(BTN.R)}
          className={`flex h-12 w-28 sm:w-36 items-center justify-center rounded-xl border font-display text-sm font-bold tracking-wider transition-transform ${
            pressedMap[BTN.R]
              ? 'scale-95 border-blue-400 bg-blue-600 text-white shadow-lg shadow-blue-600/30'
              : 'border-white/15 bg-[#141D32] text-slate-200'
          }`}
        >
          R
        </button>
      </div>

      {/* Main Controller Deck (Thumb Zones) */}
      <div className="flex flex-1 flex-col justify-center px-4 py-4 sm:px-8">
        <div className="mx-auto flex w-full max-w-3xl items-center justify-between gap-4">
          {/* Left Thumb Zone: 8-Way D-Pad */}
          <div
            ref={dpadRef}
            onPointerDown={(e) => {
              e.preventDefault();
              dpadPointerIdRef.current = e.pointerId;
              (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
              updateDpadFromPointer(e.clientX, e.clientY);
            }}
            onPointerMove={(e) => {
              if (dpadPointerIdRef.current === e.pointerId) {
                updateDpadFromPointer(e.clientX, e.clientY);
              }
            }}
            onPointerUp={(e) => {
              if (dpadPointerIdRef.current === e.pointerId) releaseDpad();
            }}
            onPointerCancel={releaseDpad}
            onLostPointerCapture={releaseDpad}
            onContextMenu={(e) => e.preventDefault()}
            className="relative h-44 w-44 sm:h-52 sm:w-52 shrink-0 rounded-full border border-white/10 bg-[#101728]/80 p-3 shadow-inner"
            aria-label="Directional Pad"
          >
            {/* Up */}
            <div
              className={`absolute left-1/2 top-2.5 flex h-14 w-14 -translate-x-1/2 items-center justify-center rounded-t-xl border text-xs font-bold transition-colors ${
                pressedMap[BTN.UP]
                  ? 'border-blue-400 bg-blue-600 text-white'
                  : 'border-white/15 bg-[#18233C] text-slate-300'
              }`}
            >
              ▲
            </div>
            {/* Down */}
            <div
              className={`absolute bottom-2.5 left-1/2 flex h-14 w-14 -translate-x-1/2 items-center justify-center rounded-b-xl border text-xs font-bold transition-colors ${
                pressedMap[BTN.DOWN]
                  ? 'border-blue-400 bg-blue-600 text-white'
                  : 'border-white/15 bg-[#18233C] text-slate-300'
              }`}
            >
              ▼
            </div>
            {/* Left */}
            <div
              className={`absolute left-2.5 top-1/2 flex h-14 w-14 -translate-y-1/2 items-center justify-center rounded-l-xl border text-xs font-bold transition-colors ${
                pressedMap[BTN.LEFT]
                  ? 'border-blue-400 bg-blue-600 text-white'
                  : 'border-white/15 bg-[#18233C] text-slate-300'
              }`}
            >
              ◀
            </div>
            {/* Right */}
            <div
              className={`absolute right-2.5 top-1/2 flex h-14 w-14 -translate-y-1/2 items-center justify-center rounded-r-xl border text-xs font-bold transition-colors ${
                pressedMap[BTN.RIGHT]
                  ? 'border-blue-400 bg-blue-600 text-white'
                  : 'border-white/15 bg-[#18233C] text-slate-300'
              }`}
            >
              ▶
            </div>
            {/* Center hub */}
            <div className="absolute left-1/2 top-1/2 h-14 w-14 -translate-x-1/2 -translate-y-1/2 rounded-md bg-[#18233C]" />
          </div>

          {/* Center Menu Controls (Desktop / Landscape) */}
          <div className="hidden sm:flex flex-col items-center gap-3">
            <button
              type="button"
              {...makeButtonProps(BTN.SELECT)}
              className={`min-h-[44px] w-24 rounded-full border text-xs font-bold tracking-wider transition-transform ${
                pressedMap[BTN.SELECT]
                  ? 'scale-95 border-blue-400 bg-blue-600 text-white'
                  : 'border-white/15 bg-[#151E33] text-slate-300'
              }`}
            >
              SELECT
            </button>
            <button
              type="button"
              {...makeButtonProps(BTN.START)}
              className={`min-h-[44px] w-24 rounded-full border text-xs font-bold tracking-wider transition-transform ${
                pressedMap[BTN.START]
                  ? 'scale-95 border-emerald-400 bg-emerald-600 text-white'
                  : 'border-white/15 bg-[#151E33] text-slate-300'
              }`}
            >
              START
            </button>
          </div>

          {/* Right Thumb Zone: A / B / X / Y Diamond */}
          <div className="relative h-44 w-44 sm:h-52 sm:w-52 shrink-0 rounded-full border border-white/10 bg-[#101728]/80">
            {/* X (Top) */}
            <button
              type="button"
              {...makeButtonProps(BTN.X)}
              className={`absolute left-1/2 top-2.5 flex h-14 w-14 sm:h-16 sm:w-16 -translate-x-1/2 items-center justify-center rounded-full border font-display text-lg font-bold transition-transform ${
                pressedMap[BTN.X]
                  ? 'scale-90 border-sky-300 bg-sky-500 text-white'
                  : 'border-sky-400/35 bg-[#162744] text-sky-200'
              }`}
            >
              X
            </button>
            {/* Y (Left) */}
            <button
              type="button"
              {...makeButtonProps(BTN.Y)}
              className={`absolute left-2.5 top-1/2 flex h-14 w-14 sm:h-16 sm:w-16 -translate-y-1/2 items-center justify-center rounded-full border font-display text-lg font-bold transition-transform ${
                pressedMap[BTN.Y]
                  ? 'scale-90 border-emerald-300 bg-emerald-500 text-white'
                  : 'border-emerald-400/35 bg-[#14292B] text-emerald-200'
              }`}
            >
              Y
            </button>
            {/* A (Right) */}
            <button
              type="button"
              {...makeButtonProps(BTN.A)}
              className={`absolute right-2.5 top-1/2 flex h-14 w-14 sm:h-16 sm:w-16 -translate-y-1/2 items-center justify-center rounded-full border font-display text-lg font-bold transition-transform ${
                pressedMap[BTN.A]
                  ? 'scale-90 border-rose-300 bg-rose-500 text-white'
                  : 'border-rose-400/40 bg-[#2E1727] text-rose-200'
              }`}
            >
              A
            </button>
            {/* B (Bottom) */}
            <button
              type="button"
              {...makeButtonProps(BTN.B)}
              className={`absolute bottom-2.5 left-1/2 flex h-14 w-14 sm:h-16 sm:w-16 -translate-x-1/2 items-center justify-center rounded-full border font-display text-lg font-bold transition-transform ${
                pressedMap[BTN.B]
                  ? 'scale-90 border-amber-300 bg-amber-500 text-white'
                  : 'border-amber-400/40 bg-[#2C2115] text-amber-200'
              }`}
            >
              B
            </button>
          </div>
        </div>
      </div>

      {/* Bottom Select / Start Bar on narrow portrait screens */}
      <footer className="flex sm:hidden items-center justify-center gap-4 border-t border-white/10 bg-[#0D1322] px-4 py-3">
        <button
          type="button"
          {...makeButtonProps(BTN.SELECT)}
          className={`min-h-[44px] flex-1 max-w-[140px] rounded-full border text-xs font-bold tracking-wider ${
            pressedMap[BTN.SELECT]
              ? 'border-blue-400 bg-blue-600 text-white'
              : 'border-white/15 bg-[#151E33] text-slate-300'
          }`}
        >
          SELECT
        </button>
        <button
          type="button"
          {...makeButtonProps(BTN.START)}
          className={`min-h-[44px] flex-1 max-w-[140px] rounded-full border text-xs font-bold tracking-wider ${
            pressedMap[BTN.START]
              ? 'border-emerald-400 bg-emerald-600 text-white'
              : 'border-white/15 bg-[#151E33] text-slate-300'
          }`}
        >
          START
        </button>
      </footer>
    </div>
  );
};
