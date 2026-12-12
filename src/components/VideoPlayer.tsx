import React, { useCallback, useEffect, useRef, useState } from 'react';
import Hls from 'hls.js';
import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Maximize2,
  Minimize2,
  Pause,
  PictureInPicture2,
  Play,
  RefreshCw,
  Shield,
  SkipForward,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { ActiveMediaPlayback, PlayerSettings } from '../types/iptv';

interface VideoPlayerProps {
  media: ActiveMediaPlayback;
  settings: PlayerSettings;
  isFullscreenOverlay?: boolean;
  onExpandTheater?: () => void;
  onClose?: () => void;
  onChannelStep?: (delta: number) => void;
}

function formatSeconds(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = Math.floor(sec % 60);
  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  return `${m}:${String(s).padStart(2, '0')}`;
}

export const VideoPlayer: React.FC<VideoPlayerProps> = ({
  media,
  settings,
  isFullscreenOverlay = false,
  onExpandTheater,
  onClose,
  onChannelStep,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const hlsRef = useRef<Hls | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(true);
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolume] = useState(0.9);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [aspectRatio, setAspectRatio] = useState<'contain' | 'cover' | 'fill'>(
    settings.aspectRatio
  );
  const [useProxy, setUseProxy] = useState<boolean>(() => {
    if (settings.useStreamProxy) return true;
    // Automatically proxy insecure HTTP streams when hosted on HTTPS to prevent mixed-content blocks
    if (
      typeof window !== 'undefined' &&
      window.location.protocol === 'https:' &&
      media.streamUrl.startsWith('http://')
    ) {
      return true;
    }
    return false;
  });
  const [useFallbackUrl, setUseFallbackUrl] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);
  const [isBrowserFullscreen, setIsBrowserFullscreen] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const hideTimerRef = useRef<number | null>(null);

  // Sync proxy preference when media changes
  useEffect(() => {
    setErrorText(null);
    setUseFallbackUrl(false);
    const needsMixedContentProxy =
      typeof window !== 'undefined' &&
      window.location.protocol === 'https:' &&
      media.streamUrl.startsWith('http://');
    setUseProxy(settings.useStreamProxy || needsMixedContentProxy);
  }, [media.id, media.streamUrl, settings.useStreamProxy]);

  const rawSourceUrl =
    useFallbackUrl && media.fallbackUrl ? media.fallbackUrl : media.streamUrl;

  const effectiveUrl = useProxy
    ? `/api/proxy/stream?url=${encodeURIComponent(rawSourceUrl)}`
    : rawSourceUrl;

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    setIsBuffering(true);
    setErrorText(null);

    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }

    const lowerRaw = rawSourceUrl.toLowerCase();
    const looksHls =
      lowerRaw.includes('.m3u8') ||
      lowerRaw.includes('/live/') ||
      lowerRaw.includes('m3u8');

    const startNativePlayback = () => {
      video.src = effectiveUrl;
      video.play().catch(() => {
        setIsPlaying(false);
      });
    };

    if (looksHls && Hls.isSupported()) {
      const hls = new Hls({
        enableWorker: true,
        lowLatencyMode: media.kind === 'live',
        maxBufferLength: 30,
      });
      hlsRef.current = hls;
      hls.loadSource(effectiveUrl);
      hls.attachMedia(video);

      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        setIsBuffering(false);
        video.play().catch(() => {
          setIsPlaying(false);
        });
      });

      hls.on(Hls.Events.ERROR, (_evt, data) => {
        if (!data.fatal) return;
        if (data.type === Hls.ErrorTypes.NETWORK_ERROR) {
          if (!useProxy) {
            // Auto-retry via server proxy to bypass CORS
            setUseProxy(true);
            return;
          }
          if (!useFallbackUrl && media.fallbackUrl) {
            setUseFallbackUrl(true);
            return;
          }
          setErrorText(
            'Network error loading stream. The broadcast may be offline or geo-restricted.'
          );
          setIsBuffering(false);
        } else if (data.type === Hls.ErrorTypes.MEDIA_ERROR) {
          hls.recoverMediaError();
        } else {
          setErrorText('Stream format could not be decoded in this browser.');
          setIsBuffering(false);
        }
      });
    } else if (looksHls && video.canPlayType('application/vnd.apple.mpegurl')) {
      startNativePlayback();
    } else {
      startNativePlayback();
    }

    return () => {
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
    };
  }, [effectiveUrl, rawSourceUrl, media.kind, media.fallbackUrl, useProxy, useFallbackUrl]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.volume = volume;
    video.muted = isMuted;
  }, [volume, isMuted]);

  const togglePlay = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      video.play().catch(() => {});
    } else {
      video.pause();
    }
  }, []);

  const toggleBrowserFullscreen = useCallback(async () => {
    const el = containerRef.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      await el.requestFullscreen().catch(() => {});
      setIsBrowserFullscreen(true);
    } else {
      await document.exitFullscreen().catch(() => {});
      setIsBrowserFullscreen(false);
    }
  }, []);

  useEffect(() => {
    const onFsChange = () => {
      setIsBrowserFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Keyboard shortcuts when theater overlay is open
  useEffect(() => {
    if (!isFullscreenOverlay) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      if (e.key === 'Escape' && onClose) {
        onClose();
      } else if (e.key === ' ') {
        e.preventDefault();
        togglePlay();
      } else if (e.key.toLowerCase() === 'm') {
        setIsMuted((prev) => !prev);
      } else if (e.key.toLowerCase() === 'f') {
        toggleBrowserFullscreen();
      } else if (e.key === 'ArrowUp' && onChannelStep) {
        e.preventDefault();
        onChannelStep(-1);
      } else if (e.key === 'ArrowDown' && onChannelStep) {
        e.preventDefault();
        onChannelStep(1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isFullscreenOverlay, onClose, onChannelStep, togglePlay, toggleBrowserFullscreen]);

  const bumpControls = () => {
    setShowControls(true);
    if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
    hideTimerRef.current = window.setTimeout(() => {
      if (isPlaying) setShowControls(false);
    }, 3200);
  };

  const handlePip = async () => {
    const video = videoRef.current;
    if (!video || !document.pictureInPictureEnabled) return;
    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
      } else {
        await video.requestPictureInPicture();
      }
    } catch {
      // Ignore unsupported PiP errors
    }
  };

  const cycleAspectRatio = () => {
    setAspectRatio((prev) =>
      prev === 'contain' ? 'cover' : prev === 'cover' ? 'fill' : 'contain'
    );
  };

  const objectFitClass =
    aspectRatio === 'cover'
      ? 'object-cover'
      : aspectRatio === 'fill'
        ? 'object-fill'
        : 'object-contain';

  const isSeekable =
    media.kind !== 'live' && Number.isFinite(duration) && duration > 0;

  return (
    <div
      ref={containerRef}
      onMouseMove={bumpControls}
      onMouseLeave={() => isPlaying && setShowControls(false)}
      className={`relative overflow-hidden bg-black select-none ${
        isFullscreenOverlay
          ? 'fixed inset-0 z-50 flex flex-col justify-center'
          : 'aspect-video w-full rounded-xl border border-white/10'
      }`}
    >
      <video
        ref={videoRef}
        playsInline
        onClick={togglePlay}
        onPlay={() => {
          setIsPlaying(true);
          setIsBuffering(false);
        }}
        onPause={() => setIsPlaying(false)}
        onWaiting={() => setIsBuffering(true)}
        onCanPlay={() => setIsBuffering(false)}
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
        onDurationChange={(e) => setDuration(e.currentTarget.duration)}
        onEnded={() => {
          setIsPlaying(false);
          if (settings.autoPlayNextEpisode && media.onNextEpisode) {
            media.onNextEpisode();
          }
        }}
        onError={() => {
          if (!useProxy) {
            setUseProxy(true);
            return;
          }
          if (!useFallbackUrl && media.fallbackUrl) {
            setUseFallbackUrl(true);
            return;
          }
          setIsBuffering(false);
          setErrorText(
            'Unable to play this stream in browser. Try switching Xtream Live Format in Settings or testing another channel.'
          );
        }}
        className={`h-full w-full cursor-pointer ${objectFitClass}`}
      />

      {/* Buffering Spinner */}
      {isBuffering && !errorText && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/35">
          <div className="flex items-center gap-2.5 rounded-lg bg-[#0A0E18]/90 px-4 py-2 text-xs font-medium text-slate-200 border border-white/10">
            <RefreshCw className="h-4 w-4 animate-spin text-blue-400" />
            <span>Loading stream...</span>
          </div>
        </div>
      )}

      {/* Error Recovery Overlay */}
      {errorText && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#080B12]/95 px-6 text-center">
          <AlertTriangle className="h-8 w-8 text-amber-400" />
          <p className="mt-3 max-w-md text-sm font-medium text-white">{errorText}</p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => {
                setErrorText(null);
                setUseProxy((prev) => !prev);
              }}
              className="rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-500"
            >
              {useProxy ? 'Retry Direct Connection' : 'Retry via Server Proxy'}
            </button>
            {isFullscreenOverlay && onClose && (
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-white/15 px-3.5 py-2 text-xs font-medium text-slate-300 hover:bg-white/10"
              >
                Close Player
              </button>
            )}
          </div>
        </div>
      )}

      {/* Top OSD Bar */}
      <div
        className={`pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between bg-gradient-to-b from-black/85 via-black/40 to-transparent p-4 transition-opacity duration-200 ${
          showControls || !isPlaying ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <div className="pointer-events-auto min-w-0 pr-4">
          <div className="truncate font-display text-base font-semibold text-white sm:text-lg">
            {media.title}
          </div>
          {media.subtitle && (
            <div className="truncate text-xs text-slate-300">{media.subtitle}</div>
          )}
        </div>

        <div className="pointer-events-auto flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setUseProxy((prev) => !prev)}
            title={useProxy ? 'Server proxy active (CORS bypass)' : 'Direct browser playback'}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              useProxy
                ? 'border-blue-500/50 bg-blue-600/25 text-blue-200'
                : 'border-white/15 bg-black/50 text-slate-300 hover:text-white'
            }`}
          >
            <Shield className="h-3.5 w-3.5" />
            <span>{useProxy ? 'Proxy On' : 'Direct'}</span>
          </button>

          {isFullscreenOverlay && onClose && (
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-white/15 bg-black/60 p-2 text-slate-200 hover:bg-white/15 hover:text-white"
              aria-label="Close theater player"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Bottom OSD Controls */}
      <div
        className={`absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/55 to-transparent px-4 pb-3 pt-8 transition-opacity duration-200 ${
          showControls || !isPlaying ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
      >
        {isSeekable && (
          <div className="mb-2.5 flex items-center gap-3">
            <span className="font-mono text-xs text-slate-300 tabular-nums">
              {formatSeconds(currentTime)}
            </span>
            <input
              type="range"
              min={0}
              max={duration}
              step={1}
              value={currentTime}
              onChange={(e) => {
                const next = Number(e.target.value);
                if (videoRef.current) videoRef.current.currentTime = next;
                setCurrentTime(next);
              }}
              aria-label="Seek position"
              className="h-1.5 flex-1 cursor-pointer appearance-none rounded-lg bg-white/25 accent-blue-500"
            />
            <span className="font-mono text-xs text-slate-300 tabular-nums">
              {formatSeconds(duration)}
            </span>
          </div>
        )}

        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={togglePlay}
              className="rounded-lg bg-white/10 p-2 text-white hover:bg-blue-600 transition-colors"
              aria-label={isPlaying ? 'Pause' : 'Play'}
            >
              {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            </button>

            {onChannelStep && (
              <>
                <button
                  type="button"
                  onClick={() => onChannelStep(-1)}
                  className="rounded-lg bg-white/10 p-2 text-slate-200 hover:bg-white/20"
                  title="Previous Channel"
                  aria-label="Previous Channel"
                >
                  <ChevronUp className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onChannelStep(1)}
                  className="rounded-lg bg-white/10 p-2 text-slate-200 hover:bg-white/20"
                  title="Next Channel"
                  aria-label="Next Channel"
                >
                  <ChevronDown className="h-4 w-4" />
                </button>
              </>
            )}

            {media.onNextEpisode && (
              <button
                type="button"
                onClick={media.onNextEpisode}
                className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-blue-600"
              >
                <SkipForward className="h-3.5 w-3.5" />
                <span>Next Episode</span>
              </button>
            )}

            <div className="ml-1 flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsMuted((prev) => !prev)}
                className="rounded-lg p-1.5 text-slate-200 hover:bg-white/10"
                aria-label={isMuted ? 'Unmute' : 'Mute'}
              >
                {isMuted || volume === 0 ? (
                  <VolumeX className="h-4 w-4" />
                ) : (
                  <Volume2 className="h-4 w-4" />
                )}
              </button>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={isMuted ? 0 : volume}
                onChange={(e) => {
                  setVolume(Number(e.target.value));
                  if (isMuted) setIsMuted(false);
                }}
                aria-label="Volume"
                className="hidden sm:block h-1 w-20 cursor-pointer appearance-none rounded bg-white/25 accent-blue-500"
              />
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={cycleAspectRatio}
              className="rounded-lg border border-white/15 bg-black/40 px-2.5 py-1 text-xs font-medium text-slate-200 hover:bg-white/15 whitespace-nowrap"
              title="Cycle video aspect fit"
            >
              {aspectRatio === 'contain'
                ? 'Fit'
                : aspectRatio === 'cover'
                  ? 'Zoom'
                  : '16:9 Fill'}
            </button>

            <button
              type="button"
              onClick={handlePip}
              className="hidden sm:inline-flex rounded-lg p-2 text-slate-200 hover:bg-white/10"
              title="Picture-in-Picture"
              aria-label="Picture in Picture"
            >
              <PictureInPicture2 className="h-4 w-4" />
            </button>

            {!isFullscreenOverlay && onExpandTheater ? (
              <button
                type="button"
                onClick={onExpandTheater}
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-500 whitespace-nowrap"
              >
                <Maximize2 className="h-3.5 w-3.5" />
                <span>Theater</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={toggleBrowserFullscreen}
                className="rounded-lg bg-white/10 p-2 text-slate-200 hover:bg-white/20"
                title={isBrowserFullscreen ? 'Exit Fullscreen' : 'Browser Fullscreen'}
                aria-label="Toggle Fullscreen"
              >
                {isBrowserFullscreen ? (
                  <Minimize2 className="h-4 w-4" />
                ) : (
                  <Maximize2 className="h-4 w-4" />
                )}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
