import React, { useMemo, useState } from 'react';
import {
  Clapperboard,
  Clock,
  ExternalLink,
  Film,
  Heart,
  Mic2,
  Play,
  Radio,
  RotateCcw,
  Search,
  Sparkles,
  Star,
  Tv,
  X,
} from 'lucide-react';
import { LiveChannel, PlayerSettings, PlaylistLibraryData, VodMovie } from '../types/iptv';
import {
  CURATED_UK_ON_DEMAND,
  resolveUkLiveChannel,
  UK_LIVE_CHANNELS,
  UkLiveChannel,
  UkOnDemandShow,
  ukShowToPlayableMovie,
} from '../utils/ukPlayersCatalog';
import {
  CURATED_BRITISH_COMEDIANS,
  CURATED_BRITISH_SITCOMS,
  sitcomToPlayableMovie,
} from '../utils/britishComedyCatalog';
import { InlineTrailerPlayer } from './InlineTrailerPlayer';
import { MediaArtwork } from './MediaArtwork';
import { TrailerModal } from './TrailerModal';
import ukPlayersHeroImg from '../assets/images/uk_players_hero_1797238850538.jpg';

interface UkPlayersViewProps {
  library: PlaylistLibraryData | null;
  favorites: string[];
  settings: PlayerSettings;
  onToggleFavorite: (id: string) => void;
  onPlayMovie: (movie: VodMovie) => void;
  onPlayChannel: (channel: LiveChannel, expandTheater: boolean, list: LiveChannel[]) => void;
  onNavigateClassics?: () => void;
}

type ProviderTab = 'all' | 'bbc' | 'itv' | 'comedy';
type CategoryFilter =
  | 'all'
  | 'Drama'
  | 'Crime & Thriller'
  | 'Comedy'
  | 'Documentary'
  | 'Entertainment'
  | 'Sci-Fi';

export const UkPlayersView: React.FC<UkPlayersViewProps> = ({
  library,
  favorites,
  settings,
  onToggleFavorite,
  onPlayMovie,
  onPlayChannel,
  onNavigateClassics,
}) => {
  const [providerTab, setProviderTab] = useState<ProviderTab>('all');
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'rating' | 'alpha' | 'newest'>('rating');

  // Selected Show for Details Modal
  const [detailShow, setDetailShow] = useState<UkOnDemandShow | null>(null);

  // Fullscreen trailer modal state
  const [trailerModal, setTrailerModal] = useState<{
    title: string;
    youtubeId?: string;
  } | null>(null);

  // Filtered Live UK Channels
  const filteredLiveChannels = useMemo(() => {
    if (providerTab === 'bbc') {
      return UK_LIVE_CHANNELS.filter((c) => c.provider === 'bbc');
    }
    if (providerTab === 'itv') {
      return UK_LIVE_CHANNELS.filter((c) => c.provider === 'itv');
    }
    return UK_LIVE_CHANNELS;
  }, [providerTab]);

  // Filtered UK On-Demand Shows
  const filteredShows = useMemo(() => {
    return CURATED_UK_ON_DEMAND.filter((s) => {
      if (providerTab === 'bbc' && s.provider !== 'bbc') return false;
      if (providerTab === 'itv' && s.provider !== 'itv') return false;
      if (categoryFilter !== 'all' && s.category !== categoryFilter) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchTitle = s.title.toLowerCase().includes(q);
        const matchCast = s.cast.some((c) => c.toLowerCase().includes(q));
        const matchCreator = s.creator.toLowerCase().includes(q);
        const matchSyn = s.synopsis.toLowerCase().includes(q);
        if (!matchTitle && !matchCast && !matchCreator && !matchSyn) return false;
      }
      return true;
    }).sort((a, b) => {
      if (sortBy === 'rating') return b.rating - a.rating;
      if (sortBy === 'alpha') return a.title.localeCompare(b.title);
      const aYr = parseInt(a.years.slice(0, 4), 10) || 0;
      const bYr = parseInt(b.years.slice(0, 4), 10) || 0;
      return bYr - aYr;
    });
  }, [providerTab, categoryFilter, searchQuery, sortBy]);

  const bbcCount = useMemo(
    () => CURATED_UK_ON_DEMAND.filter((s) => s.provider === 'bbc').length,
    []
  );
  const itvCount = useMemo(
    () => CURATED_UK_ON_DEMAND.filter((s) => s.provider === 'itv').length,
    []
  );

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8">
      {/* BBC iPlayer & ITVX Cinematic Hero Header */}
      <section className="relative mb-8 overflow-hidden rounded-3xl border border-white/10 bg-[#090D16] shadow-2xl">
        <img
          src={ukPlayersHeroImg}
          alt="BBC iPlayer and ITVX modern television broadcasting lounge"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-45 mix-blend-luminosity filter contrast-125"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#090D16] via-[#090D16]/85 to-transparent" />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#090D16] via-transparent to-transparent" />

        <div className="relative z-10 max-w-2xl px-6 py-8 sm:px-10 sm:py-12">
          <div className="inline-flex items-center gap-2 rounded-full border border-pink-500/40 bg-pink-950/60 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-pink-300 backdrop-blur-md">
            <span>🇬🇧 UK On Demand &amp; Catch-Up</span>
            <span className="text-pink-500/60">•</span>
            <span>BBC iPlayer &amp; ITVX</span>
          </div>

          <h1 className="mt-3 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl lg:text-5xl">
            BBC iPlayer &amp; <span className="text-[#12D6DF]">ITVX Player</span>
          </h1>

          <p className="mt-2 text-sm leading-relaxed text-slate-300 sm:text-base">
            Stream the finest British television on-demand: award-winning crime dramas, landmark nature documentaries, hit box sets, and direct 1-click live streams for BBC One, BBC Two, ITV1, ITV2, and more.
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => {
                setProviderTab('all');
                setCategoryFilter('all');
              }}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-all ${
                providerTab === 'all'
                  ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/25'
                  : 'border border-white/15 bg-white/5 text-slate-200 hover:bg-white/10'
              }`}
            >
              <span>All UK On Demand ({CURATED_UK_ON_DEMAND.length})</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setProviderTab('bbc');
                setCategoryFilter('all');
              }}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-all ${
                providerTab === 'bbc'
                  ? 'bg-[#FF0055] text-white shadow-lg shadow-pink-600/30 font-bold'
                  : 'border border-pink-500/30 bg-pink-950/30 text-pink-200 hover:bg-pink-950/60'
              }`}
            >
              <span className="font-mono">BBC</span>
              <span>iPlayer ({bbcCount})</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setProviderTab('itv');
                setCategoryFilter('all');
              }}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-all ${
                providerTab === 'itv'
                  ? 'bg-[#12D6DF] text-slate-950 shadow-lg shadow-cyan-500/30 font-extrabold'
                  : 'border border-cyan-500/30 bg-cyan-950/30 text-cyan-200 hover:bg-cyan-950/60'
              }`}
            >
              <span className="font-mono font-black">itv</span>
              <span>ITVX ({itvCount})</span>
            </button>

            <button
              type="button"
              onClick={() => setProviderTab('comedy')}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-all ${
                providerTab === 'comedy'
                  ? 'bg-amber-500 text-slate-950 shadow-lg shadow-amber-500/25 font-bold'
                  : 'border border-amber-500/30 bg-amber-950/30 text-amber-200 hover:bg-amber-950/60'
              }`}
            >
              <Mic2 className="h-3.5 w-3.5" />
              <span>Sitcoms &amp; Comedians</span>
            </button>

            {onNavigateClassics && (
              <button
                type="button"
                onClick={onNavigateClassics}
                className="inline-flex items-center gap-1.5 rounded-xl border border-fuchsia-500/30 bg-fuchsia-950/30 px-3.5 py-2 text-xs font-medium text-fuchsia-200 hover:bg-fuchsia-950/60"
              >
                <Sparkles className="h-3.5 w-3.5 text-fuchsia-400" />
                <span>80s &amp; 90s Movies</span>
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Live UK Television Quick-Launch Rail */}
      {providerTab !== 'comedy' && (
        <section aria-label="Live UK Channels" className="mb-8">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="relative flex h-2.5 w-2.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-400 opacity-75" />
                <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-red-500" />
              </span>
              <h2 className="font-display text-base font-bold text-white">
                Live British Channels (Watch Now)
              </h2>
            </div>
            <span className="text-xs text-slate-400">
              1-Click Live TV Broadcast
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-5">
            {filteredLiveChannels.map((ch) => {
              const isBbc = ch.provider === 'bbc';
              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => {
                    const c = resolveUkLiveChannel(ch, library);
                    onPlayChannel(c, true, [c]);
                  }}
                  className={`group relative flex flex-col justify-between overflow-hidden rounded-2xl border p-3.5 text-left transition-all hover:-translate-y-0.5 hover:shadow-lg ${
                    isBbc
                      ? 'border-pink-500/30 bg-gradient-to-br from-[#1A0A14] to-[#0A0E18] hover:border-pink-400'
                      : 'border-cyan-500/30 bg-gradient-to-br from-[#06181C] to-[#0A0E18] hover:border-cyan-400'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span
                      className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider ${
                        isBbc
                          ? 'bg-pink-500/20 text-pink-300 border border-pink-500/40'
                          : 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                      }`}
                    >
                      {ch.badge}
                    </span>
                    <span className="font-mono text-[10px] text-slate-400 tabular-nums">
                      CH {ch.channelNumber}
                    </span>
                  </div>

                  <div className="my-3">
                    <h3 className="font-display text-sm font-bold text-white group-hover:text-amber-300">
                      {ch.name}
                    </h3>
                    <p className="mt-0.5 line-clamp-1 text-[11px] text-slate-400">
                      {ch.description}
                    </p>
                  </div>

                  <div className="flex items-center justify-between border-t border-white/10 pt-2">
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-400">
                      <Radio className="h-3 w-3" />
                      <span>On Air</span>
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 text-xs font-bold transition-transform group-hover:translate-x-0.5 ${
                        isBbc ? 'text-pink-400' : 'text-cyan-400'
                      }`}
                    >
                      <Play className="h-3 w-3 fill-current" />
                      <span>Play</span>
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Main Content Area */}
      {providerTab === 'comedy' ? (
        /* Comedy Sub-View: Sitcoms & Comedians */
        <div className="space-y-8">
          <div className="rounded-2xl border border-amber-500/30 bg-amber-950/20 p-5">
            <h2 className="font-display text-xl font-bold text-white flex items-center gap-2">
              <Mic2 className="h-5 w-5 text-amber-400" />
              <span>Classic British Sitcoms Vault (All in English)</span>
            </h2>
            <p className="mt-1 text-xs text-slate-300">
              Only Fools and Horses, Fawlty Towers, Blackadder, Father Ted, Mr. Bean, Red Dwarf, and more with verified trailers and full playback.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
            {CURATED_BRITISH_SITCOMS.map((sitcom) => (
              <article
                key={sitcom.id}
                className="group relative flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#0E1422] transition-all hover:border-amber-400/50"
              >
                <div
                  className="relative aspect-[2/3] w-full cursor-pointer overflow-hidden bg-slate-900"
                  onClick={() => onPlayMovie(sitcomToPlayableMovie(sitcom))}
                >
                  <MediaArtwork
                    src={sitcom.posterUrl}
                    alt={sitcom.title}
                    variant="poster"
                    className="h-full w-full object-cover transition-transform group-hover:scale-105"
                  />
                  <span className="absolute left-2 top-2 rounded bg-black/80 px-1.5 py-0.5 font-mono text-[10px] font-bold text-amber-300">
                    {sitcom.channel}
                  </span>
                  <span className="absolute right-2 top-2 flex items-center gap-1 rounded bg-black/80 px-1.5 py-0.5 font-mono text-[10px] text-amber-400">
                    <Star className="h-3 w-3 fill-amber-400" />
                    <span>{sitcom.rating}</span>
                  </span>
                </div>
                <div className="p-3">
                  <h4 className="font-display text-xs font-bold text-white line-clamp-1">
                    {sitcom.title}
                  </h4>
                  <p className="text-[10px] text-slate-400">{sitcom.years}</p>
                </div>
              </article>
            ))}
          </div>

          <div className="rounded-2xl border border-amber-500/30 bg-amber-950/20 p-5 mt-8">
            <h2 className="font-display text-xl font-bold text-white flex items-center gap-2">
              <Mic2 className="h-5 w-5 text-amber-400" />
              <span>British Stand-Up Comedians &amp; Arena Tours</span>
            </h2>
            <p className="mt-1 text-xs text-slate-300">
              Peter Kay, Billy Connolly, Lee Evans, Michael McIntyre, Ricky Gervais, and Sean Lock.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
            {CURATED_BRITISH_COMEDIANS.map((com) => {
              const topShow = com.shows[0];
              return (
                <article
                  key={com.id}
                  className="group relative flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#0E1422] transition-all hover:border-amber-400/50"
                >
                  <div
                    className="relative aspect-[2/3] w-full cursor-pointer overflow-hidden bg-slate-900"
                    onClick={() => {
                      if (topShow) {
                        onPlayMovie({
                          id: topShow.id,
                          name: `${com.name}: ${topShow.title}`,
                          streamUrl: topShow.streamUrl,
                          poster: topShow.posterUrl,
                          categoryId: 'british-comedians',
                          categoryName: 'British Comedians',
                          rating: String(topShow.rating),
                          year: String(topShow.year),
                          director: com.name,
                          cast: com.name,
                          plot: topShow.synopsis,
                          youtubeTrailer: topShow.trailerYoutubeId,
                        });
                      }
                    }}
                  >
                    <MediaArtwork
                      src={com.photoUrl}
                      alt={com.name}
                      variant="poster"
                      className="h-full w-full object-cover transition-transform group-hover:scale-105"
                    />
                    <span className="absolute left-2 top-2 rounded bg-black/80 px-1.5 py-0.5 font-display text-[10px] font-bold text-amber-300">
                      {com.name}
                    </span>
                  </div>
                  <div className="p-3">
                    <h4 className="font-display text-xs font-bold text-white line-clamp-1">
                      {topShow?.title || com.name}
                    </h4>
                    <p className="text-[10px] text-amber-300/80">{com.style}</p>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      ) : (
        /* On-Demand Shows & Box Sets Grid */
        <>
          {/* Controls: Search, Category Filters, Sort */}
          <div className="mb-6 space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              {/* Search */}
              <div className="relative flex-1 max-w-md">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search BBC iPlayer / ITVX titles, Peaky Blinders, Happy Valley..."
                  className="w-full rounded-xl border border-white/10 bg-[#0E1422] pl-10 pr-4 py-2.5 text-sm text-white placeholder-slate-500 focus:border-pink-500 focus:outline-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>

              {/* Sort By */}
              <div className="flex items-center gap-2 shrink-0">
                <span className="text-xs font-medium text-slate-400">Sort by:</span>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as any)}
                  aria-label="Sort UK on-demand"
                  className="rounded-lg border border-white/10 bg-[#0E1422] px-3 py-2 text-xs font-medium text-white focus:border-pink-500 focus:outline-none"
                >
                  <option value="rating">Highest Rated IMDb ★</option>
                  <option value="alpha">Title (A–Z)</option>
                  <option value="newest">Release Year</option>
                </select>
              </div>
            </div>

            {/* Category Filter Chips */}
            <div className="flex flex-wrap items-center gap-2 border-t border-white/10 pt-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 mr-1">
                Category:
              </span>
              {(
                [
                  'all',
                  'Drama',
                  'Crime & Thriller',
                  'Comedy',
                  'Documentary',
                  'Entertainment',
                  'Sci-Fi',
                ] as const
              ).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                    categoryFilter === cat
                      ? 'bg-blue-600 text-white font-semibold'
                      : 'bg-white/5 text-slate-300 hover:bg-white/10'
                  }`}
                >
                  {cat === 'all' ? 'All Categories' : cat}
                </button>
              ))}
            </div>
          </div>

          {/* Shows Grid */}
          {filteredShows.length === 0 ? (
            <div className="rounded-2xl border border-white/10 bg-[#0E1422] p-12 text-center">
              <Tv className="mx-auto h-12 w-12 text-slate-500" />
              <h3 className="mt-3 font-display text-lg font-bold text-white">
                No UK Shows Matched
              </h3>
              <p className="mt-1 text-sm text-slate-400">
                Try loosening your search or category filter to view the full UK on-demand library.
              </p>
              <button
                type="button"
                onClick={() => {
                  setCategoryFilter('all');
                  setSearchQuery('');
                  setProviderTab('all');
                }}
                className="mt-4 rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-500"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
              {filteredShows.map((show) => {
                const isBbc = show.provider === 'bbc';
                const isFav = favorites.includes(show.id);

                return (
                  <article
                    key={show.id}
                    className={`group relative flex flex-col overflow-hidden rounded-2xl border bg-[#0E1422] transition-all hover:shadow-xl ${
                      isBbc
                        ? 'border-pink-500/25 hover:border-pink-400/60 hover:shadow-pink-500/10'
                        : 'border-cyan-500/25 hover:border-cyan-400/60 hover:shadow-cyan-500/10'
                    }`}
                  >
                    {/* Poster Artwork */}
                    <div
                      className="relative aspect-[2/3] w-full cursor-pointer overflow-hidden bg-slate-900"
                      onClick={() => setDetailShow(show)}
                    >
                      <MediaArtwork
                        src={show.posterUrl}
                        alt={show.title}
                        variant="poster"
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />

                      {/* Provider Badge */}
                      <span
                        className={`absolute left-2.5 top-2.5 rounded-md px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider backdrop-blur-md ${
                          isBbc
                            ? 'bg-pink-950/80 text-pink-300 border border-pink-500/40'
                            : 'bg-cyan-950/80 text-cyan-300 border border-cyan-500/40'
                        }`}
                      >
                        {isBbc ? 'BBC iPlayer' : 'ITVX'}
                      </span>

                      {/* IMDb Rating Badge */}
                      <span className="absolute right-2.5 top-2.5 flex items-center gap-1 rounded-md border border-white/15 bg-black/75 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-amber-400 backdrop-blur-md tabular-nums">
                        <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                        <span>{show.rating.toFixed(1)}</span>
                      </span>

                      {/* Hover Overlay Play & Trailer */}
                      <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/65 p-3 opacity-0 transition-opacity duration-200 group-hover:opacity-100">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onPlayMovie(ukShowToPlayableMovie(show));
                          }}
                          className={`flex w-full items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-bold transition-transform hover:scale-105 active:scale-95 ${
                            isBbc
                              ? 'bg-[#FF0055] text-white'
                              : 'bg-[#12D6DF] text-slate-950'
                          }`}
                        >
                          <Play className="h-4 w-4 fill-current" />
                          <span>Play Show</span>
                        </button>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setTrailerModal({
                              title: `${show.title} (${show.years})`,
                              youtubeId: show.trailerYoutubeId,
                            });
                          }}
                          className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-white/20"
                        >
                          <Film className="h-3.5 w-3.5 text-amber-300" />
                          <span>Trailer</span>
                        </button>
                      </div>
                    </div>

                    {/* Metadata & Actions */}
                    <div className="flex flex-1 flex-col justify-between p-3">
                      <div>
                        <div className="flex items-center justify-between gap-1 text-[10px] text-slate-400 font-medium">
                          <span>{show.category}</span>
                          <span className="font-mono text-slate-400 text-[10px]">
                            {show.seasonsCount}S • {show.episodesCount}E
                          </span>
                        </div>
                        <h4
                          onClick={() => setDetailShow(show)}
                          className="mt-1 line-clamp-1 cursor-pointer font-display text-sm font-bold text-white hover:text-amber-300"
                        >
                          {show.title}
                        </h4>
                        <p className="mt-0.5 line-clamp-1 text-[11px] text-slate-400">
                          {show.cast.slice(0, 2).join(', ')}
                        </p>
                      </div>

                      <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-2 text-[11px]">
                        <span className="font-mono text-slate-400">{show.years}</span>
                        <button
                          type="button"
                          onClick={() => onToggleFavorite(show.id)}
                          aria-label={isFav ? 'Remove from favorites' : 'Add to favorites'}
                          className={`rounded-md p-1 transition-colors ${
                            isFav
                              ? 'text-rose-500 hover:text-rose-400'
                              : 'text-slate-400 hover:text-white'
                          }`}
                        >
                          <Heart
                            className={`h-4 w-4 ${isFav ? 'fill-rose-500' : ''}`}
                          />
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* Show Details Modal */}
      {detailShow && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md">
          <div className="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-white/20 bg-[#0B0F1A] p-6 shadow-2xl">
            <button
              type="button"
              onClick={() => setDetailShow(null)}
              className="absolute right-4 top-4 rounded-full border border-white/10 bg-white/5 p-2 text-slate-300 hover:bg-white/10 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="flex flex-col sm:flex-row gap-6">
              <div className="w-full sm:w-48 shrink-0">
                <MediaArtwork
                  src={detailShow.posterUrl}
                  alt={detailShow.title}
                  variant="poster"
                  className="aspect-[2/3] w-full rounded-2xl border border-white/10 object-cover shadow-xl"
                />
              </div>

              <div className="flex-1 space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded-md px-2.5 py-0.5 text-xs font-bold uppercase ${
                      detailShow.provider === 'bbc'
                        ? 'bg-pink-950/80 text-pink-300 border border-pink-500/40'
                        : 'bg-cyan-950/80 text-cyan-300 border border-cyan-500/40'
                    }`}
                  >
                    {detailShow.provider === 'bbc' ? 'BBC iPlayer' : 'ITVX'}
                  </span>
                  <span className="rounded-md border border-white/15 bg-white/5 px-2 py-0.5 text-xs font-mono text-slate-300">
                    {detailShow.years}
                  </span>
                  <span className="flex items-center gap-1 font-mono text-xs font-semibold text-amber-400">
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                    <span>{detailShow.rating.toFixed(1)} IMDb</span>
                  </span>
                  <span className="rounded-md bg-emerald-500/20 px-2 py-0.5 text-[11px] font-semibold text-emerald-300">
                    English Audio
                  </span>
                </div>

                <h3 className="font-display text-2xl font-bold text-white">
                  {detailShow.title}
                </h3>

                <p className="text-xs font-medium text-amber-300/90">
                  {detailShow.badge} • {detailShow.category}
                </p>

                <p className="text-xs leading-relaxed text-slate-300">
                  {detailShow.synopsis}
                </p>

                <div className="space-y-1 text-xs text-slate-400 border-t border-white/10 pt-2.5">
                  <p>
                    <strong className="text-slate-200">Starring:</strong>{' '}
                    {detailShow.cast.join(', ')}
                  </p>
                  <p>
                    <strong className="text-slate-200">Creator / Director:</strong>{' '}
                    {detailShow.creator}
                  </p>
                  <p>
                    <strong className="text-slate-200">Format:</strong>{' '}
                    {detailShow.seasonsCount} Seasons ({detailShow.episodesCount} Episodes)
                  </p>
                </div>

                {/* Inline Trailer Preview */}
                <div className="border-t border-white/10 pt-3">
                  <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-amber-300">
                    Official UK Trailer / Preview
                  </div>
                  <InlineTrailerPlayer
                    title={detailShow.title}
                    mediaType="series"
                    youtubeTrailer={detailShow.trailerYoutubeId}
                  />
                </div>

                <div className="flex flex-wrap gap-3 pt-3">
                  <button
                    type="button"
                    onClick={() => {
                      onPlayMovie(ukShowToPlayableMovie(detailShow));
                      setDetailShow(null);
                    }}
                    className={`inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold transition-transform hover:scale-105 active:scale-95 ${
                      detailShow.provider === 'bbc'
                        ? 'bg-[#FF0055] text-white shadow-lg shadow-pink-600/30'
                        : 'bg-[#12D6DF] text-slate-950 shadow-lg shadow-cyan-600/30'
                    }`}
                  >
                    <Play className="h-4 w-4 fill-current" />
                    <span>Play On Demand</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onToggleFavorite(detailShow.id)}
                    className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-medium text-white hover:bg-white/10"
                  >
                    <Heart
                      className={`h-4 w-4 ${
                        favorites.includes(detailShow.id) ? 'fill-rose-500 text-rose-500' : ''
                      }`}
                    />
                    <span>
                      {favorites.includes(detailShow.id) ? 'Favorited' : 'Add to Favorites'}
                    </span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Fullscreen Trailer Modal */}
      {trailerModal && (
        <TrailerModal
          title={trailerModal.title}
          mediaType="series"
          youtubeTrailer={trailerModal.youtubeId}
          onClose={() => setTrailerModal(null)}
        />
      )}
    </div>
  );
};
