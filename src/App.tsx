import { useCallback, useEffect, useState } from 'react';
import {
  ActiveMediaPlayback,
  AppSection,
  LiveChannel,
  PlayerSettings,
  PlaylistAccount,
  PlaylistLibraryData,
  SeriesEpisode,
  SeriesShow,
  VodMovie,
  WatchHistoryItem,
} from './types/iptv';
import {
  deleteLibraryCache,
  loadAccounts,
  loadActivePlaylistId,
  loadFavorites,
  loadLibraryCache,
  loadSettings,
  loadWatchHistory,
  saveAccounts,
  saveActivePlaylistId,
  saveFavorites,
  saveLibraryCache,
  saveSettings,
  saveWatchHistory,
} from './utils/storage';
import { authenticateAndFetchXtream } from './utils/xtreamClient';
import { parseM3uPlaylist } from './utils/m3uParser';
import { buildPublicDemoPlaylist } from './utils/demoPlaylist';
import { TopBar } from './components/TopBar';
import { HomeHub } from './components/HomeHub';
import { PlaylistManager } from './components/PlaylistManager';
import { LiveTvView } from './components/LiveTvView';
import { VodMoviesView } from './components/VodMoviesView';
import { SeriesView } from './components/SeriesView';
import { FavoritesView } from './components/FavoritesView';
import { SettingsView } from './components/SettingsView';
import { VideoPlayer } from './components/VideoPlayer';
import { AppBuilderView } from './components/AppBuilderView';
import { useOnlineStatus } from './hooks/usePWAInstall';

export default function App() {
  const [section, setSection] = useState<AppSection>('home');
  const [playlists, setPlaylists] = useState<PlaylistAccount[]>(() => loadAccounts());
  const [activePlaylistId, setActivePlaylistId] = useState<string | null>(() =>
    loadActivePlaylistId()
  );
  const [library, setLibrary] = useState<PlaylistLibraryData | null>(null);
  const [favorites, setFavorites] = useState<string[]>(() => loadFavorites());
  const [history, setHistory] = useState<WatchHistoryItem[]>(() => loadWatchHistory());
  const [settings, setSettings] = useState<PlayerSettings>(() => loadSettings());
  const [isBusy, setIsBusy] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [theaterMedia, setTheaterMedia] = useState<ActiveMediaPlayback | null>(null);
  const isOnline = useOnlineStatus();

  const activePlaylist =
    playlists.find((p) => p.id === activePlaylistId) || playlists[0] || null;

  // Load cached library whenever active playlist changes
  useEffect(() => {
    let cancelled = false;
    const hydrate = async () => {
      if (!activePlaylist) {
        setLibrary(null);
        return;
      }
      if (activePlaylist.id !== activePlaylistId) {
        setActivePlaylistId(activePlaylist.id);
        saveActivePlaylistId(activePlaylist.id);
      }

      if (activePlaylist.type === 'demo') {
        const demo = buildPublicDemoPlaylist();
        if (!cancelled) setLibrary(demo.library);
        return;
      }

      const cached = await loadLibraryCache(activePlaylist.id);
      if (!cancelled && cached) {
        setLibrary(cached);
      }
    };
    hydrate();
    return () => {
      cancelled = true;
    };
  }, [activePlaylist, activePlaylistId]);

  const recordHistory = useCallback(
    (entry: Omit<WatchHistoryItem, 'watchedAt'>) => {
      setHistory((prev) => {
        const filtered = prev.filter((item) => item.id !== entry.id);
        const next: WatchHistoryItem[] = [
          { ...entry, watchedAt: Date.now() },
          ...filtered,
        ].slice(0, 40);
        saveWatchHistory(next);
        return next;
      });
    },
    []
  );

  const handleToggleFavorite = useCallback((id: string) => {
    setFavorites((prev) => {
      const next = prev.includes(id)
        ? prev.filter((f) => f !== id)
        : [id, ...prev];
      saveFavorites(next);
      return next;
    });
  }, []);

  const handleUpdateSettings = useCallback((next: PlayerSettings) => {
    setSettings(next);
    saveSettings(next);
  }, []);

  const persistNewPlaylist = useCallback(
    async (account: PlaylistAccount, libData: PlaylistLibraryData) => {
      await saveLibraryCache(libData);
      setPlaylists((prev) => {
        const filtered = prev.filter((p) => p.id !== account.id);
        const next = [account, ...filtered];
        saveAccounts(next);
        return next;
      });
      setActivePlaylistId(account.id);
      saveActivePlaylistId(account.id);
      setLibrary(libData);
    },
    []
  );

  const handleAddXtream = async (payload: {
    name: string;
    serverUrl: string;
    username: string;
    password: string;
  }) => {
    setIsBusy(true);
    setErrorMessage(null);
    try {
      const id = `xtream-${Date.now()}`;
      const { userInfo, library: libData } = await authenticateAndFetchXtream(
        id,
        {
          serverUrl: payload.serverUrl,
          username: payload.username,
          password: payload.password,
        },
        settings.xtreamLiveFormat
      );

      const account: PlaylistAccount = {
        id,
        name: payload.name,
        type: 'xtream',
        serverUrl: payload.serverUrl,
        username: payload.username,
        password: payload.password,
        userInfo,
        addedAt: Date.now(),
        lastSyncedAt: Date.now(),
        counts: {
          live: libData.liveChannels.length,
          movies: libData.movies.length,
          series: libData.series.length,
        },
      };

      await persistNewPlaylist(account, libData);
      setSection('home');
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Failed to connect to Xtream server.'
      );
    } finally {
      setIsBusy(false);
    }
  };

  const handleAddM3uUrl = useCallback(async (payload: { name: string; url: string }) => {
    setIsBusy(true);
    setErrorMessage(null);
    try {
      const res = await fetch('/api/proxy/m3u', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: payload.url }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'Failed to fetch M3U playlist.');
      }

      const id = `m3u-${Date.now()}`;
      const libData = parseM3uPlaylist(id, data.content || '');
      if (libData.liveChannels.length === 0 && libData.movies.length === 0) {
        throw new Error('No playable stream URLs were found in this M3U playlist.');
      }

      const account: PlaylistAccount = {
        id,
        name: payload.name,
        type: 'm3u',
        m3uUrl: payload.url,
        addedAt: Date.now(),
        lastSyncedAt: Date.now(),
        counts: {
          live: libData.liveChannels.length,
          movies: libData.movies.length,
          series: libData.series.length,
        },
      };

      await persistNewPlaylist(account, libData);
      setSection('home');
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Failed to load M3U URL.'
      );
    } finally {
      setIsBusy(false);
    }
  }, [persistNewPlaylist]);

  // Auto-import playlist if launched with ?m3u=<url>
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const m3uParam = params.get('m3u');
    if (!m3uParam) return;
    const alreadySaved = playlists.some((p) => p.m3uUrl === m3uParam);
    if (!alreadySaved) {
      handleAddM3uUrl({ name: 'Preloaded M3U', url: m3uParam });
    }
    params.delete('m3u');
    const cleanUrl = `${window.location.pathname}${params.toString() ? `?${params.toString()}` : ''}`;
    window.history.replaceState({}, '', cleanUrl);
  }, [playlists, handleAddM3uUrl]);

  const handleAddM3uContent = async (payload: { name: string; content: string }) => {
    setIsBusy(true);
    setErrorMessage(null);
    try {
      const id = `m3u-${Date.now()}`;
      const libData = parseM3uPlaylist(id, payload.content);
      if (libData.liveChannels.length === 0 && libData.movies.length === 0) {
        throw new Error('No valid stream URLs found in the provided M3U content.');
      }

      const account: PlaylistAccount = {
        id,
        name: payload.name,
        type: 'm3u',
        addedAt: Date.now(),
        lastSyncedAt: Date.now(),
        counts: {
          live: libData.liveChannels.length,
          movies: libData.movies.length,
          series: libData.series.length,
        },
      };

      await persistNewPlaylist(account, libData);
      setSection('home');
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Failed to parse M3U content.'
      );
    } finally {
      setIsBusy(false);
    }
  };

  const handleLoadDemo = async () => {
    setIsBusy(true);
    setErrorMessage(null);
    try {
      const demo = buildPublicDemoPlaylist();
      await persistNewPlaylist(demo.account, demo.library);
      setSection('home');
    } finally {
      setIsBusy(false);
    }
  };

  const handleRefreshPlaylist = async (id: string) => {
    const target = playlists.find((p) => p.id === id);
    if (!target || target.type === 'demo') return;
    setIsBusy(true);
    setErrorMessage(null);
    try {
      if (
        target.type === 'xtream' &&
        target.serverUrl &&
        target.username &&
        target.password
      ) {
        const { userInfo, library: libData } = await authenticateAndFetchXtream(
          target.id,
          {
            serverUrl: target.serverUrl,
            username: target.username,
            password: target.password,
          },
          settings.xtreamLiveFormat
        );
        const updated: PlaylistAccount = {
          ...target,
          userInfo,
          lastSyncedAt: Date.now(),
          counts: {
            live: libData.liveChannels.length,
            movies: libData.movies.length,
            series: libData.series.length,
          },
        };
        await persistNewPlaylist(updated, libData);
      } else if (target.type === 'm3u' && target.m3uUrl) {
        const res = await fetch('/api/proxy/m3u', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ url: target.m3uUrl }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data?.error || 'Refresh failed.');
        const libData = parseM3uPlaylist(target.id, data.content || '');
        const updated: PlaylistAccount = {
          ...target,
          lastSyncedAt: Date.now(),
          counts: {
            live: libData.liveChannels.length,
            movies: libData.movies.length,
            series: libData.series.length,
          },
        };
        await persistNewPlaylist(updated, libData);
      }
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Failed to refresh playlist.'
      );
    } finally {
      setIsBusy(false);
    }
  };

  const handleDeletePlaylist = (id: string) => {
    deleteLibraryCache(id);
    setPlaylists((prev) => {
      const next = prev.filter((p) => p.id !== id);
      saveAccounts(next);
      if (activePlaylistId === id) {
        const fallback = next[0]?.id || null;
        setActivePlaylistId(fallback);
        saveActivePlaylistId(fallback);
      }
      return next;
    });
  };

  const handleSelectPlaylist = (id: string) => {
    setActivePlaylistId(id);
    saveActivePlaylistId(id);
  };

  const handlePlayChannel = (
    channel: LiveChannel,
    expandTheater: boolean,
    list: LiveChannel[]
  ) => {
    recordHistory({
      id: channel.id,
      kind: 'live',
      title: channel.name,
      subtitle: channel.categoryName,
      streamUrl: channel.streamUrl,
      fallbackUrl: channel.tsFallbackUrl,
      artwork: channel.logo,
      playlistId: activePlaylist?.id || '',
    });

    if (expandTheater) {
      const idx = list.findIndex((c) => c.id === channel.id);
      setTheaterMedia({
        id: channel.id,
        kind: 'live',
        title: channel.name,
        subtitle: channel.categoryName,
        streamUrl: channel.streamUrl,
        fallbackUrl: channel.tsFallbackUrl,
        artwork: channel.logo,
        channelList: list,
        channelIndex: idx >= 0 ? idx : 0,
      });
    }
  };

  const handlePlayMovie = (movie: VodMovie) => {
    recordHistory({
      id: movie.id,
      kind: 'movie',
      title: movie.name,
      subtitle: movie.categoryName,
      streamUrl: movie.streamUrl,
      artwork: movie.poster,
      playlistId: activePlaylist?.id || '',
    });
    setTheaterMedia({
      id: movie.id,
      kind: 'movie',
      title: movie.name,
      subtitle: movie.categoryName,
      streamUrl: movie.streamUrl,
      artwork: movie.poster,
    });
  };

  const handlePlayEpisode = (
    show: SeriesShow,
    episode: SeriesEpisode,
    seasonEpisodes: SeriesEpisode[]
  ) => {
    const epLabel = `S${String(episode.seasonNum).padStart(2, '0')}E${String(
      episode.episodeNum
    ).padStart(2, '0')}`;
    recordHistory({
      id: episode.id,
      kind: 'series',
      title: `${show.name} — ${epLabel}`,
      subtitle: episode.title,
      streamUrl: episode.streamUrl,
      artwork: episode.poster || show.cover,
      playlistId: activePlaylist?.id || '',
    });

    const currentIdx = seasonEpisodes.findIndex((e) => e.id === episode.id);
    const nextEp =
      currentIdx >= 0 && currentIdx + 1 < seasonEpisodes.length
        ? seasonEpisodes[currentIdx + 1]
        : null;

    setTheaterMedia({
      id: episode.id,
      kind: 'series',
      title: `${show.name} · ${epLabel}`,
      subtitle: episode.title,
      streamUrl: episode.streamUrl,
      artwork: episode.poster || show.cover,
      onNextEpisode: nextEp
        ? () => handlePlayEpisode(show, nextEp, seasonEpisodes)
        : undefined,
    });
  };

  const handleResumeHistory = (item: WatchHistoryItem) => {
    setTheaterMedia({
      id: item.id,
      kind: item.kind,
      title: item.title,
      subtitle: item.subtitle,
      streamUrl: item.streamUrl,
      fallbackUrl: item.fallbackUrl,
      artwork: item.artwork,
    });
  };

  const handleTheaterChannelStep = (delta: number) => {
    if (
      !theaterMedia ||
      theaterMedia.kind !== 'live' ||
      !theaterMedia.channelList ||
      theaterMedia.channelList.length === 0
    ) {
      return;
    }
    const list = theaterMedia.channelList;
    const currentIdx = theaterMedia.channelIndex ?? 0;
    const nextIdx = (currentIdx + delta + list.length) % list.length;
    const nextCh = list[nextIdx];
    handlePlayChannel(nextCh, true, list);
  };

  return (
    <div className="min-h-screen bg-[#090D16] text-slate-100">
      <TopBar
        activeSection={section}
        onNavigate={(next) => {
          setErrorMessage(null);
          setSection(next);
        }}
        onAddPlaylist={() => {
          setErrorMessage(null);
          setSection('playlists');
        }}
      />

      <main>
        {section === 'home' && (
          <HomeHub
            activePlaylist={activePlaylist}
            playlists={playlists}
            favoritesCount={favorites.length}
            history={history}
            settings={settings}
            isSyncing={isBusy}
            onNavigate={setSection}
            onSelectPlaylist={handleSelectPlaylist}
            onRefreshActive={() =>
              activePlaylist && handleRefreshPlaylist(activePlaylist.id)
            }
            onLoadDemo={handleLoadDemo}
            onResumeHistory={handleResumeHistory}
          />
        )}

        {section === 'live' && (
          <LiveTvView
            playlist={activePlaylist}
            library={library}
            favorites={favorites}
            settings={settings}
            onToggleFavorite={handleToggleFavorite}
            onPlayChannel={handlePlayChannel}
            onOpenPlaylists={() => setSection('playlists')}
          />
        )}

        {section === 'movies' && (
          <VodMoviesView
            playlist={activePlaylist}
            library={library}
            favorites={favorites}
            settings={settings}
            onToggleFavorite={handleToggleFavorite}
            onPlayMovie={handlePlayMovie}
            onOpenPlaylists={() => setSection('playlists')}
          />
        )}

        {section === 'series' && (
          <SeriesView
            playlist={activePlaylist}
            library={library}
            favorites={favorites}
            settings={settings}
            onToggleFavorite={handleToggleFavorite}
            onPlayEpisode={handlePlayEpisode}
            onOpenPlaylists={() => setSection('playlists')}
          />
        )}

        {section === 'playlists' && (
          <PlaylistManager
            playlists={playlists}
            activePlaylistId={activePlaylist?.id || null}
            isBusy={isBusy}
            errorMessage={errorMessage}
            onAddXtream={handleAddXtream}
            onAddM3uUrl={handleAddM3uUrl}
            onAddM3uContent={handleAddM3uContent}
            onLoadDemo={handleLoadDemo}
            onSelectPlaylist={handleSelectPlaylist}
            onRefreshPlaylist={handleRefreshPlaylist}
            onDeletePlaylist={handleDeletePlaylist}
          />
        )}

        {section === 'favorites' && (
          <FavoritesView
            library={library}
            favorites={favorites}
            history={history}
            onToggleFavorite={handleToggleFavorite}
            onPlayHistory={handleResumeHistory}
            onClearHistory={() => {
              setHistory([]);
              saveWatchHistory([]);
            }}
          />
        )}

        {section === 'settings' && (
          <SettingsView
            settings={settings}
            onUpdateSettings={handleUpdateSettings}
          />
        )}

        {section === 'app-builder' && <AppBuilderView />}
      </main>

      {!isOnline && (
        <div className="fixed bottom-4 left-4 z-50 rounded-lg border border-amber-500/40 bg-amber-950/90 px-3.5 py-2 text-xs font-medium text-amber-200 shadow-lg">
          Offline Mode — Cached playlists remain available.
        </div>
      )}

      {theaterMedia && (
        <VideoPlayer
          media={theaterMedia}
          settings={settings}
          isFullscreenOverlay
          onClose={() => setTheaterMedia(null)}
          onChannelStep={
            theaterMedia.kind === 'live' && theaterMedia.channelList
              ? handleTheaterChannelStep
              : undefined
          }
        />
      )}
    </div>
  );
}
