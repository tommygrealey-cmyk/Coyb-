import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  Globe,
  MapPin,
  Play,
  RefreshCw,
  Search,
  Trophy,
  Tv,
} from 'lucide-react';
import {
  LiveChannel,
  PlayerSettings,
  PlaylistLibraryData,
  SportsEventItem,
} from '../types/iptv';
import sportsStadiumImg from '../assets/images/sports_stadium_hero_1797231868806.jpg';
import boxingArenaImg from '../assets/images/boxing_arena_hero_1797231871301.jpg';

interface LiveSportsViewProps {
  library: PlaylistLibraryData | null;
  settings: PlayerSettings;
  onPlayChannel: (channel: LiveChannel, expandTheater: boolean, list: LiveChannel[]) => void;
  onOpenPlaylists: () => void;
}

type SportFilter = 'all' | 'football' | 'boxing' | 'mma' | 'us-sports';

const SPORT_TABS: Array<{ id: SportFilter; label: string }> = [
  { id: 'all', label: 'All Events' },
  { id: 'football', label: 'Football' },
  { id: 'boxing', label: 'Boxing' },
  { id: 'mma', label: 'UFC & MMA' },
  { id: 'us-sports', label: 'NFL, NBA & NHL' },
];

function formatEventDateTime(iso: string, timeFormat: '12h' | '24h'): string {
  const ts = Date.parse(iso);
  if (Number.isNaN(ts)) return iso;
  const d = new Date(ts);
  const datePart = d.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
  const timePart = d.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    hour12: timeFormat === '12h',
  });
  return `${datePart} · ${timePart}`;
}

function findMatchingIptvChannel(
  broadcasterName: string,
  channels: LiveChannel[]
): LiveChannel | null {
  if (!channels.length) return null;
  const tokens = broadcasterName
    .toLowerCase()
    .replace(/\([^)]*\)/g, ' ')
    .split(/[\/,&+]/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 3);

  for (const token of tokens) {
    // Strip generic filler words for sharper channel matching
    const core = token
      .replace(/\b(network|sports network|season pass|league pass|game pass|pass)\b/g, '')
      .trim();
    const query = core.length >= 3 ? core : token;
    const hit = channels.find((ch) => ch.name.toLowerCase().includes(query));
    if (hit) return hit;
  }
  return null;
}

export const LiveSportsView: React.FC<LiveSportsViewProps> = ({
  library,
  settings,
  onPlayChannel,
  onOpenPlaylists,
}) => {
  const [events, setEvents] = useState<SportsEventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);
  const [sportFilter, setSportFilter] = useState<SportFilter>('all');
  const [countryFilter, setCountryFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const loadSports = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/sports');
      const data = (await res.json()) as {
        events?: SportsEventItem[];
        updatedAt?: string;
        error?: string;
      };
      if (!res.ok) {
        throw new Error(data.error || 'Could not load sports schedule.');
      }
      setEvents(Array.isArray(data.events) ? data.events : []);
      setUpdatedAt(data.updatedAt || null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load live sports.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSports();
  }, [loadSports]);

  const availableCountries = useMemo(() => {
    const set = new Set<string>();
    events.forEach((ev) => {
      ev.broadcasts.forEach((b) => {
        if (b.country) set.add(b.country);
      });
    });
    const priority = ['United Kingdom', 'United States', 'Canada', 'MENA', 'Australia'];
    const rest = Array.from(set)
      .filter((c) => !priority.includes(c))
      .sort();
    return [...priority.filter((c) => set.has(c)), ...rest];
  }, [events]);

  const filteredEvents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return events.filter((ev) => {
      if (sportFilter === 'football' && ev.sport !== 'football') return false;
      if (sportFilter === 'boxing' && ev.sport !== 'boxing') return false;
      if (sportFilter === 'mma' && ev.sport !== 'mma') return false;
      if (
        sportFilter === 'us-sports' &&
        ev.sport !== 'nfl' &&
        ev.sport !== 'nba' &&
        ev.sport !== 'nhl'
      ) {
        return false;
      }

      if (countryFilter !== 'all') {
        const hasCountry = ev.broadcasts.some((b) => b.country === countryFilter);
        if (!hasCountry) return false;
      }

      if (q) {
        const hay = `${ev.title} ${ev.league} ${ev.venue || ''} ${ev.broadcasts
          .map((b) => `${b.channel} ${b.country}`)
          .join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }

      return true;
    });
  }, [events, sportFilter, countryFilter, searchQuery]);

  const liveChannels = useMemo(() => library?.liveChannels || [], [library]);

  const heroImage =
    sportFilter === 'boxing' || sportFilter === 'mma'
      ? boxingArenaImg
      : sportsStadiumImg;

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-7 sm:px-6 lg:px-8">
      {/* Visual Stadium & Arena Hero Header */}
      <div className="relative mb-6 flex flex-col gap-4 overflow-hidden rounded-2xl border border-white/10 bg-[#0E1422] p-6 sm:p-7 lg:flex-row lg:items-end lg:justify-between">
        <img
          src={heroImage}
          alt={
            sportFilter === 'boxing' || sportFilter === 'mma'
              ? 'Championship boxing ring under arena spotlights'
              : 'Floodlit football stadium at night'
          }
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-45 transition-opacity duration-300"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#090D16] via-[#090D16]/80 to-[#090D16]/40" />

        <div className="relative z-10">
          <div className="flex items-center gap-2 text-sm font-medium text-amber-300">
            <Trophy className="h-4 w-4" />
            <span>Live &amp; Upcoming Fixtures</span>
          </div>
          <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-white">
            Live Sports &amp; TV Guide
          </h1>
          <p className="mt-1 text-sm text-slate-300 max-w-2xl">
            Upcoming Football, Boxing, UFC, and major leagues with TV broadcast channels by country.
          </p>
        </div>

        <div className="relative z-10 flex flex-wrap items-center gap-3">
          {updatedAt && (
            <span className="font-mono text-xs text-slate-300 tabular-nums">
              Updated{' '}
              {new Date(updatedAt).toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
                hour12: settings.timeFormat === '12h',
              })}
            </span>
          )}
          <button
            type="button"
            onClick={loadSports}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-lg border border-white/20 bg-[#090D16]/80 px-4 py-2 text-sm font-medium text-white backdrop-blur-sm hover:bg-[#172038] disabled:opacity-50 whitespace-nowrap"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh Schedule</span>
          </button>
        </div>
      </div>

      {/* Filters Row */}
      <div className="mb-6 flex flex-col gap-3 rounded-xl border border-white/10 bg-[#0E1422] p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          {SPORT_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSportFilter(tab.id)}
              className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                sportFilter === tab.id
                  ? 'bg-blue-600 text-white'
                  : 'bg-[#090D16] text-slate-300 hover:bg-white/5 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <div className="relative min-w-[210px]">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search team, fighter, channel..."
              className="w-full rounded-lg border border-white/10 bg-[#090D16] py-2 pl-9 pr-3 text-xs text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-2">
            <Globe className="h-4 w-4 text-slate-400 shrink-0" />
            <select
              value={countryFilter}
              onChange={(e) => setCountryFilter(e.target.value)}
              aria-label="Filter by broadcast country"
              className="rounded-lg border border-white/10 bg-[#090D16] px-3 py-2 text-xs font-medium text-white focus:border-blue-500 focus:outline-none"
            >
              <option value="all">All Countries</option>
              {availableCountries.map((country) => (
                <option key={country} value={country}>
                  {country}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Events Content */}
      {loading && events.length === 0 ? (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-44 rounded-xl border border-white/10 bg-[#0E1422] animate-pulse"
            />
          ))}
        </div>
      ) : error ? (
        <div className="rounded-xl border border-red-500/30 bg-red-950/30 p-6 text-center">
          <p className="text-sm text-red-200">{error}</p>
          <button
            type="button"
            onClick={loadSports}
            className="mt-4 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500"
          >
            Try Again
          </button>
        </div>
      ) : filteredEvents.length === 0 ? (
        <div className="rounded-xl border border-white/10 bg-[#0E1422] px-6 py-14 text-center">
          <Trophy className="mx-auto h-10 w-10 text-slate-500" />
          <p className="mt-3 text-sm font-medium text-white">
            No matching fixtures found.
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Try switching the sport tab or resetting the country filter.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {filteredEvents.map((ev) => {
            const visibleBroadcasts =
              countryFilter === 'all'
                ? ev.broadcasts
                : ev.broadcasts.filter((b) => b.country === countryFilter);

            // Find first matching IPTV channel in user's playlist
            let matchedChannel: LiveChannel | null = null;
            for (const b of visibleBroadcasts) {
              const found = findMatchingIptvChannel(b.channel, liveChannels);
              if (found) {
                matchedChannel = found;
                break;
              }
            }

            return (
              <article
                key={ev.id}
                className="flex flex-col justify-between rounded-xl border border-white/10 bg-[#0E1422] p-5 transition-colors hover:border-blue-500/40"
              >
                <div>
                  {/* Event Meta Header */}
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex flex-wrap items-center gap-2 text-slate-300">
                      <span className="font-semibold uppercase tracking-wide text-blue-400">
                        {ev.league}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 font-mono text-slate-300 tabular-nums">
                        <Calendar className="h-3.5 w-3.5 text-slate-400" />
                        {formatEventDateTime(ev.startTimeIso, settings.timeFormat)}
                      </span>
                    </div>

                    <span
                      className={`font-mono text-xs font-semibold uppercase tabular-nums ${
                        ev.status === 'live'
                          ? 'text-emerald-400'
                          : ev.status === 'finished'
                            ? 'text-slate-400'
                            : 'text-amber-300'
                      }`}
                    >
                      {ev.status === 'live' ? `LIVE · ${ev.statusText}` : ev.statusText}
                    </span>
                  </div>

                  {/* Matchup / Fight Title */}
                  <div className="mt-3 flex items-baseline justify-between gap-4">
                    <h2 className="font-display text-lg font-bold text-white leading-snug">
                      {ev.title}
                    </h2>
                    {(ev.status === 'live' || ev.status === 'finished') &&
                      ev.homeScore !== undefined &&
                      ev.awayScore !== undefined && (
                        <span className="font-mono text-lg font-bold text-white tabular-nums shrink-0">
                          {ev.awayScore} - {ev.homeScore}
                        </span>
                      )}
                  </div>

                  {ev.venue && (
                    <div className="mt-1.5 flex items-center gap-1.5 text-xs text-slate-400">
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-500" />
                      <span className="truncate">{ev.venue}</span>
                    </div>
                  )}

                  {/* TV Channels & Countries Breakdown */}
                  <div className="mt-4 border-t border-white/10 pt-3">
                    <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-slate-300">
                      <Tv className="h-3.5 w-3.5 text-blue-400" />
                      <span>Where to Watch (Channel &amp; Country)</span>
                    </div>

                    <div className="divide-y divide-white/5 rounded-lg border border-white/10 bg-[#090D16]">
                      {visibleBroadcasts.slice(0, 6).map((b, idx) => {
                        const chHit = findMatchingIptvChannel(b.channel, liveChannels);
                        return (
                          <div
                            key={`${b.country}-${b.channel}-${idx}`}
                            className="flex items-center justify-between gap-3 px-3 py-2 text-xs"
                          >
                            <div className="min-w-0 flex items-center gap-2">
                              <span className="font-medium text-slate-400 w-28 shrink-0 truncate">
                                {b.country}
                              </span>
                              <span className="truncate font-semibold text-white">
                                {b.channel}
                              </span>
                            </div>

                            {chHit && (
                              <button
                                type="button"
                                onClick={() => onPlayChannel(chHit, true, liveChannels)}
                                className="inline-flex items-center gap-1 rounded bg-blue-600/20 px-2.5 py-1 text-[11px] font-semibold text-blue-300 hover:bg-blue-600 hover:text-white shrink-0 transition-colors"
                              >
                                <Play className="h-3 w-3 fill-current" />
                                <span className="max-w-[130px] truncate">{chHit.name}</span>
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Quick Watch Footer */}
                <div className="mt-3 flex items-center justify-between gap-3 pt-1">
                  {matchedChannel ? (
                    <button
                      type="button"
                      onClick={() => onPlayChannel(matchedChannel!, true, liveChannels)}
                      className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-500"
                    >
                      <Play className="h-3.5 w-3.5 fill-white" />
                      <span>Watch on {matchedChannel.name}</span>
                    </button>
                  ) : liveChannels.length === 0 ? (
                    <button
                      type="button"
                      onClick={onOpenPlaylists}
                      className="text-xs font-medium text-blue-400 hover:text-blue-300"
                    >
                      Add a playlist to match &amp; launch channels directly →
                    </button>
                  ) : (
                    <span className="text-xs text-slate-500">
                      Search your Live TV list for one of the channels above to stream.
                    </span>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
