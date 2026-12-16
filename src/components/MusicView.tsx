import React, { useMemo } from 'react';
import { Disc3, ExternalLink, Headphones, Music, Play, Radio, Youtube } from 'lucide-react';
import { LiveChannel, PlaylistLibraryData } from '../types/iptv';
import { MediaArtwork } from './MediaArtwork';

interface MusicViewProps {
  library: PlaylistLibraryData | null;
  onPlayChannel: (channel: LiveChannel, list: LiveChannel[]) => void;
}

interface MusicAppLink {
  id: string;
  name: string;
  subtitle: string;
  webUrl: string;
  appSchemeUrl: string;
  accentClass: string;
  iconBgClass: string;
  icon: React.ReactNode;
}

const MUSIC_APPS: MusicAppLink[] = [
  {
    id: 'spotify',
    name: 'Spotify',
    subtitle: 'Music, podcasts & playlists',
    webUrl: 'https://open.spotify.com',
    appSchemeUrl: 'spotify://',
    accentClass: 'hover:border-emerald-500/60',
    iconBgClass: 'bg-emerald-500/15 text-emerald-400',
    icon: <Disc3 className="h-7 w-7" />,
  },
  {
    id: 'youtube',
    name: 'YouTube',
    subtitle: 'Music videos, live sets & channels',
    webUrl: 'https://www.youtube.com',
    appSchemeUrl: 'vnd.youtube://',
    accentClass: 'hover:border-red-500/60',
    iconBgClass: 'bg-red-500/15 text-red-400',
    icon: <Youtube className="h-7 w-7" />,
  },
  {
    id: 'mixcloud',
    name: 'Mixcloud',
    subtitle: 'DJ mixes, radio shows & live streams',
    webUrl: 'https://www.mixcloud.com',
    appSchemeUrl: 'mixcloud://',
    accentClass: 'hover:border-sky-500/60',
    iconBgClass: 'bg-sky-500/15 text-sky-400',
    icon: <Radio className="h-7 w-7" />,
  },
  {
    id: 'soundcloud',
    name: 'SoundCloud',
    subtitle: 'Independent tracks, remixes & sets',
    webUrl: 'https://soundcloud.com',
    appSchemeUrl: 'soundcloud://',
    accentClass: 'hover:border-orange-500/60',
    iconBgClass: 'bg-orange-500/15 text-orange-400',
    icon: <Headphones className="h-7 w-7" />,
  },
];

export const MusicView: React.FC<MusicViewProps> = ({ library, onPlayChannel }) => {
  const playlistMusicChannels = useMemo(() => {
    if (!library) return [];
    const pattern =
      /\b(music|radio|fm|hits|jazz|rock|pop|hip.?hop|dj|lounge|classical|concert|mtv|vh1|vevo|audio|club|dance)\b/i;
    return library.liveChannels.filter(
      (ch) => pattern.test(ch.categoryName) || pattern.test(ch.name)
    );
  }, [library]);

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-8">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600/20 text-blue-400">
            <Music className="h-5 w-5" />
          </div>
          <div>
            <h1 className="font-display text-3xl font-bold tracking-tight text-white">
              Music &amp; Audio Apps
            </h1>
            <p className="text-sm text-slate-400">
              Launch Spotify, YouTube, Mixcloud, and SoundCloud directly from Coyb IPTV.
            </p>
          </div>
        </div>
      </div>

      {/* 4 Direct Music App Launchers */}
      <section aria-label="Music apps">
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {MUSIC_APPS.map((app) => (
            <div
              key={app.id}
              className={`flex flex-col justify-between rounded-2xl border border-white/10 bg-gradient-to-br from-[#141D33] to-[#0D1322] p-6 transition-colors ${app.accentClass}`}
            >
              <div>
                <div className="flex items-center justify-between">
                  <div
                    className={`flex h-12 w-12 items-center justify-center rounded-xl ${app.iconBgClass}`}
                  >
                    {app.icon}
                  </div>
                </div>
                <h2 className="mt-5 font-display text-2xl font-bold text-white">
                  {app.name}
                </h2>
                <p className="mt-1 text-sm text-slate-400">{app.subtitle}</p>
              </div>

              <div className="mt-6 flex flex-col gap-2">
                <a
                  href={app.webUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-500 whitespace-nowrap"
                >
                  <span>Open {app.name}</span>
                  <ExternalLink className="h-4 w-4" />
                </a>
                <a
                  href={app.appSchemeUrl}
                  className="inline-flex w-full items-center justify-center rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-xs font-medium text-slate-300 transition-colors hover:bg-white/10 hover:text-white whitespace-nowrap"
                >
                  Launch Native App Link
                </a>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Playlist Music & Radio Channels */}
      {playlistMusicChannels.length > 0 && (
        <section className="mt-10">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-xl font-semibold text-white">
              Music &amp; Radio Channels in Your Playlist
            </h2>
            <span className="font-mono text-xs text-slate-400 tabular-nums">
              {playlistMusicChannels.length} Channels
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {playlistMusicChannels.slice(0, 30).map((ch) => (
              <button
                key={ch.id}
                type="button"
                onClick={() => onPlayChannel(ch, playlistMusicChannels)}
                className="group flex items-center gap-3 rounded-xl border border-white/10 bg-[#0E1422] p-3 text-left transition-colors hover:border-blue-500/50 hover:bg-[#141D32]"
              >
                <div className="relative h-12 w-14 shrink-0 overflow-hidden rounded-lg bg-[#151E33]">
                  <MediaArtwork
                    src={ch.logo}
                    alt={ch.name}
                    variant="logo"
                    className="h-full w-full object-contain p-1"
                  />
                  <div className="absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 transition-opacity group-hover:opacity-100">
                    <Play className="h-4 w-4 fill-white text-white" />
                  </div>
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-medium text-white">
                    {ch.name}
                  </div>
                  <div className="truncate text-xs text-slate-400">
                    {ch.categoryName}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
