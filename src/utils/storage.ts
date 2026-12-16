import {
  PlayerSettings,
  PlaylistAccount,
  PlaylistLibraryData,
  WatchHistoryItem,
} from '../types/iptv';

const KEYS = {
  accounts: 'coyb_iptv_accounts_v1',
  activeId: 'coyb_iptv_active_playlist_v1',
  favorites: 'coyb_iptv_favorites_v1',
  history: 'coyb_iptv_history_v1',
  settings: 'coyb_iptv_settings_v1',
};

export const DEFAULT_SETTINGS: PlayerSettings = {
  aspectRatio: 'contain',
  useStreamProxy: false,
  xtreamLiveFormat: 'm3u8',
  autoPlayNextEpisode: true,
  showAdultCategories: false,
  parentalPin: '0000',
  timeFormat: '12h',
  preferredLanguage: 'all',
  preferredCountry: 'all',
  subtitleFontSize: 'medium',
};

export function loadAccounts(): PlaylistAccount[] {
  try {
    const raw = localStorage.getItem(KEYS.accounts);
    return raw ? (JSON.parse(raw) as PlaylistAccount[]) : [];
  } catch {
    return [];
  }
}

export function saveAccounts(accounts: PlaylistAccount[]): void {
  localStorage.setItem(KEYS.accounts, JSON.stringify(accounts));
}

export function loadActivePlaylistId(): string | null {
  return localStorage.getItem(KEYS.activeId);
}

export function saveActivePlaylistId(id: string | null): void {
  if (id) {
    localStorage.setItem(KEYS.activeId, id);
  } else {
    localStorage.removeItem(KEYS.activeId);
  }
}

export function loadFavorites(): string[] {
  try {
    const raw = localStorage.getItem(KEYS.favorites);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

export function saveFavorites(ids: string[]): void {
  localStorage.setItem(KEYS.favorites, JSON.stringify(ids));
}

export function loadWatchHistory(): WatchHistoryItem[] {
  try {
    const raw = localStorage.getItem(KEYS.history);
    return raw ? (JSON.parse(raw) as WatchHistoryItem[]) : [];
  } catch {
    return [];
  }
}

export function saveWatchHistory(items: WatchHistoryItem[]): void {
  localStorage.setItem(KEYS.history, JSON.stringify(items.slice(0, 40)));
}

export function loadSettings(): PlayerSettings {
  try {
    const raw = localStorage.getItem(KEYS.settings);
    if (!raw) return DEFAULT_SETTINGS;
    return {
      ...DEFAULT_SETTINGS,
      ...(JSON.parse(raw) as Partial<PlayerSettings>),
      // Always start locked on page load to protect under-18s
      showAdultCategories: false,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: PlayerSettings): void {
  localStorage.setItem(KEYS.settings, JSON.stringify(settings));
}

// IndexedDB cache for large channel/VOD/series libraries (supports 50,000+ channels)
const DB_NAME = 'coyb_iptv_cache';
const STORE_NAME = 'libraries';

function openCacheDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'playlistId' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveLibraryCache(library: PlaylistLibraryData): Promise<void> {
  try {
    const db = await openCacheDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(library);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Ignore IDB failures in private browsing modes
  }
}

export async function loadLibraryCache(playlistId: string): Promise<PlaylistLibraryData | null> {
  try {
    const db = await openCacheDb();
    const result = await new Promise<PlaylistLibraryData | null>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(playlistId);
      req.onsuccess = () => resolve((req.result as PlaylistLibraryData) || null);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return result;
  } catch {
    return null;
  }
}

export async function deleteLibraryCache(playlistId: string): Promise<void> {
  try {
    const db = await openCacheDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(playlistId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Ignore
  }
}

export async function getLibraryCacheCount(): Promise<number> {
  try {
    const db = await openCacheDb();
    const count = await new Promise<number>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).count();
      req.onsuccess = () => resolve(req.result || 0);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return count;
  } catch {
    return 0;
  }
}

export async function clearAllLibraryCaches(): Promise<number> {
  const prevCount = await getLibraryCacheCount();
  try {
    const db = await openCacheDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Ignore
  }
  return prevCount;
}

export async function clearAllAppCaches(): Promise<{
  librariesCleared: number;
  browserCachesCleared: number;
}> {
  const librariesCleared = await clearAllLibraryCaches();
  let browserCachesCleared = 0;

  try {
    if (typeof window !== 'undefined' && 'caches' in window) {
      const cacheKeys = await window.caches.keys();
      await Promise.all(cacheKeys.map((k) => window.caches.delete(k)));
      browserCachesCleared = cacheKeys.length;
    }
  } catch {
    // Ignore CacheStorage restrictions
  }

  try {
    await fetch('/api/cache/clear', { method: 'POST' });
  } catch {
    // Ignore offline server cache clear failure
  }

  return { librariesCleared, browserCachesCleared };
}
