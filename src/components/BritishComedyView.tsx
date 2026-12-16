import React, { useMemo, useState } from 'react';
import {
  Clapperboard,
  Clock,
  ExternalLink,
  Film,
  Heart,
  Mic2,
  Play,
  RotateCcw,
  Search,
  Sparkles,
  Star,
  Tv,
  X,
} from 'lucide-react';
import { PlayerSettings, PlaylistLibraryData, VodMovie } from '../types/iptv';
import {
  BritishComedianItem,
  BritishSitcomItem,
  ComedianSpecial,
  comedianSpecialToPlayableMovie,
  CURATED_BRITISH_COMEDIANS,
  extractBritishSitcomsFromLibrary,
  sitcomToPlayableMovie,
} from '../utils/britishComedyCatalog';
import { InlineTrailerPlayer } from './InlineTrailerPlayer';
import { MediaArtwork } from './MediaArtwork';
import { TrailerModal } from './TrailerModal';
import britishHeroImg from '../assets/images/british_comedy_hero_1797238528327.jpg';

interface BritishComedyViewProps {
  library: PlaylistLibraryData | null;
  favorites: string[];
  settings: PlayerSettings;
  onToggleFavorite: (id: string) => void;
  onPlayMovie: (movie: VodMovie) => void;
  onNavigateClassics?: () => void;
}

type MainTab = 'sitcoms' | 'comedians';
type DecadeFilter = 'all' | '70s' | '80s' | '90s' | '2000s';
type SitcomCategoryFilter = 'all' | 'Golden Sitcom' | 'Cult Comedy' | 'BBC Classics' | 'Channel 4';

export const BritishComedyView: React.FC<BritishComedyViewProps> = ({
  library,
  favorites,
  settings,
  onToggleFavorite,
  onPlayMovie,
  onNavigateClassics,
}) => {
  const [activeTab, setActiveTab] = useState<MainTab>('sitcoms');
  const [decadeFilter, setDecadeFilter] = useState<DecadeFilter>('all');
  const [categoryFilter, setCategoryFilter] = useState<SitcomCategoryFilter>('all');
  const [selectedComedianId, setSelectedComedianId] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'rating' | 'alpha' | 'newest'>('rating');

  // Selected Sitcom for Details Modal
  const [detailSitcom, setDetailSitcom] = useState<BritishSitcomItem | null>(null);

  // Selected Comedian Special for Details Modal
  const [detailShow, setDetailShow] = useState<{
    comedian: BritishComedianItem;
    show: ComedianSpecial;
  } | null>(null);

  // Fullscreen trailer modal state
  const [trailerModal, setTrailerModal] = useState<{
    title: string;
    youtubeId?: string;
  } | null>(null);

  // Combined sitcoms list
  const allSitcoms = useMemo(() => {
    return extractBritishSitcomsFromLibrary(library);
  }, [library]);

  // Filtered & sorted Sitcoms
  const filteredSitcoms = useMemo(() => {
    return allSitcoms
      .filter((s) => {
        if (decadeFilter !== 'all' && s.decade !== decadeFilter) return false;
        if (categoryFilter !== 'all' && s.category !== categoryFilter) return false;
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase().trim();
          const matchTitle = s.title.toLowerCase().includes(q);
          const matchStars = s.stars.some((star) => star.toLowerCase().includes(q));
          const matchCreator = s.creator.toLowerCase().includes(q);
          const matchChannel = s.channel.toLowerCase().includes(q);
          const matchSynopsis = s.synopsis.toLowerCase().includes(q);
          if (!matchTitle && !matchStars && !matchCreator && !matchChannel && !matchSynopsis) {
            return false;
          }
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'rating') return b.rating - a.rating;
        if (sortBy === 'alpha') return a.title.localeCompare(b.title);
        // newest
        const aYear = parseInt(a.years.slice(0, 4), 10) || 0;
        const bYear = parseInt(b.years.slice(0, 4), 10) || 0;
        return bYear - aYear;
      });
  }, [allSitcoms, decadeFilter, categoryFilter, searchQuery, sortBy]);

  // Flattened Comedian Shows for grid
  const filteredComedians = useMemo(() => {
    if (selectedComedianId === 'all') {
      return CURATED_BRITISH_COMEDIANS;
    }
    return CURATED_BRITISH_COMEDIANS.filter((c) => c.id === selectedComedianId);
  }, [selectedComedianId]);

  const allComedianShows = useMemo(() => {
    const list: Array<{ comedian: BritishComedianItem; show: ComedianSpecial }> = [];
    for (const c of filteredComedians) {
      for (const s of c.shows) {
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase().trim();
          const matchShowTitle = s.title.toLowerCase().includes(q);
          const matchComedian = c.name.toLowerCase().includes(q);
          const matchVenue = (s.venue || '').toLowerCase().includes(q);
          const matchSyn = s.synopsis.toLowerCase().includes(q);
          if (!matchShowTitle && !matchComedian && !matchVenue && !matchSyn) {
            continue;
          }
        }
        list.push({ comedian: c, show: s });
      }
    }
    return list.sort((a, b) => {
      if (sortBy === 'rating') return b.show.rating - a.show.rating;
      if (sortBy === 'alpha') return a.show.title.localeCompare(b.show.title);
      return b.show.year - a.show.year;
    });
  }, [filteredComedians, searchQuery, sortBy]);

  const activeComedianProfile = useMemo(() => {
    if (selectedComedianId === 'all') return null;
    return CURATED_BRITISH_COMEDIANS.find((c) => c.id === selectedComedianId) || null;
  }, [selectedComedianId]);

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8">
      {/* Hero Atmosphere Banner */}
      <section className="relative mb-8 overflow-hidden rounded-3xl border border-amber-500/25 bg-[#090D16] shadow-2xl">
        <img
          src={britishHeroImg}
          alt="British Comedy Lounge with vintage TV and stand-up microphone"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-40 mix-blend-luminosity filter contrast-125"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#090D16] via-[#090D16]/85 to-transparent" />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#090D16] via-transparent to-transparent" />

        <div className="relative z-10 max-w-2xl px-6 py-8 sm:px-10 sm:py-12">
          <div className="inline-flex items-center gap-2 rounded-full border border-amber-400/40 bg-amber-950/60 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-amber-300 backdrop-blur-md">
            <span>🇬🇧 All in English</span>
            <span className="text-amber-500/60">•</span>
            <span>British Comedy Vault</span>
          </div>

          <h1 className="mt-3 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl lg:text-5xl">
            Classic Sitcoms &amp; <span className="text-amber-400">British Stand-Up</span>
          </h1>

          <p className="mt-2 text-sm leading-relaxed text-slate-300 sm:text-base">
            From Del Boy and Basil Fawlty to Peter Kay and Billy Connolly—legendary British television sitcoms, iconic sketch shows, and arena stand-up tours, all in original English with verified trailers and instant playback.
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setActiveTab('sitcoms')}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all ${
                activeTab === 'sitcoms'
                  ? 'bg-amber-500 text-slate-950 shadow-lg shadow-amber-500/25 font-bold'
                  : 'border border-white/15 bg-white/5 text-slate-200 hover:bg-white/10'
              }`}
            >
              <Tv className="h-4 w-4" />
              <span>Classic Sitcoms ({allSitcoms.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('comedians')}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all ${
                activeTab === 'comedians'
                  ? 'bg-amber-500 text-slate-950 shadow-lg shadow-amber-500/25 font-bold'
                  : 'border border-white/15 bg-white/5 text-slate-200 hover:bg-white/10'
              }`}
            >
              <Mic2 className="h-4 w-4" />
              <span>Comedians &amp; Shows ({CURATED_BRITISH_COMEDIANS.length})</span>
            </button>

            {onNavigateClassics && (
              <button
                type="button"
                onClick={onNavigateClassics}
                className="inline-flex items-center gap-2 rounded-xl border border-fuchsia-500/40 bg-fuchsia-950/40 px-4 py-2.5 text-sm font-medium text-fuchsia-200 transition-colors hover:bg-fuchsia-950/70"
              >
                <Sparkles className="h-4 w-4 text-fuchsia-400" />
                <span>80s &amp; 90s Movies Vault</span>
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Controls Bar: Search, Filters, Sort */}
      <div className="mb-6 space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          {/* Search Input */}
          <div className="relative flex-1 max-w-md">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                activeTab === 'sitcoms'
                  ? 'Search sitcom, Del Boy, Fawlty, Blackadder...'
                  : 'Search comedian, tour, Peter Kay, Billy Connolly...'
              }
              className="w-full rounded-xl border border-white/10 bg-[#0E1422] pl-10 pr-4 py-2.5 text-sm text-white placeholder-slate-500 focus:border-amber-400 focus:outline-none"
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

          {/* Sort By Dropdown */}
          <div className="flex items-center gap-2 shrink-0">
            <span className="text-xs font-medium text-slate-400">Sort by:</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              aria-label="Sort British comedy"
              className="rounded-lg border border-white/10 bg-[#0E1422] px-3 py-2 text-xs font-medium text-white focus:border-amber-400 focus:outline-none"
            >
              <option value="rating">Highest Rated IMDb ★</option>
              <option value="alpha">Title (A–Z)</option>
              <option value="newest">Release Year</option>
            </select>
          </div>
        </div>

        {/* Sitcoms Filter Chips */}
        {activeTab === 'sitcoms' && (
          <div className="flex flex-wrap items-center gap-2 border-t border-white/10 pt-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-amber-300 mr-1">
              Decade:
            </span>
            {(
              [
                { id: 'all', label: 'All Eras' },
                { id: '70s', label: '70s Golden' },
                { id: '80s', label: '80s Classics' },
                { id: '90s', label: '90s Peak' },
                { id: '2000s', label: '2000s Modern' },
              ] as const
            ).map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => setDecadeFilter(d.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                  decadeFilter === d.id
                    ? 'bg-amber-500 text-slate-950 font-semibold'
                    : 'bg-white/5 text-slate-300 hover:bg-white/10'
                }`}
              >
                {d.label}
              </button>
            ))}

            <span className="text-xs font-semibold uppercase tracking-wider text-amber-300 ml-3 mr-1">
              Category:
            </span>
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'Golden Sitcom', label: 'Golden Sitcoms' },
                { id: 'BBC Classics', label: 'BBC One/Two' },
                { id: 'Channel 4', label: 'Channel 4' },
                { id: 'Cult Comedy', label: 'Cult & Alternative' },
              ] as const
            ).map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategoryFilter(cat.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                  categoryFilter === cat.id
                    ? 'bg-blue-600 text-white font-semibold'
                    : 'bg-white/5 text-slate-300 hover:bg-white/10'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        )}

        {/* Comedians Selector Rail */}
        {activeTab === 'comedians' && (
          <div className="flex items-center gap-2 overflow-x-auto pb-2 border-t border-white/10 pt-3 scrollbar-none">
            <button
              type="button"
              onClick={() => setSelectedComedianId('all')}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                selectedComedianId === 'all'
                  ? 'bg-amber-500 text-slate-950 font-bold'
                  : 'bg-white/5 text-slate-300 hover:bg-white/10'
              }`}
            >
              All Comedians ({CURATED_BRITISH_COMEDIANS.length})
            </button>
            {CURATED_BRITISH_COMEDIANS.map((com) => {
              const isSelected = selectedComedianId === com.id;
              return (
                <button
                  key={com.id}
                  type="button"
                  onClick={() => setSelectedComedianId(com.id)}
                  className={`flex items-center gap-2 rounded-xl px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                    isSelected
                      ? 'bg-amber-500 text-slate-950 font-bold shadow-md shadow-amber-500/20'
                      : 'border border-white/10 bg-[#0E1422] text-slate-300 hover:bg-white/10'
                  }`}
                >
                  <img
                    src={com.photoUrl}
                    alt={com.name}
                    className="h-5 w-5 rounded-full object-cover"
                    onError={(e) => {
                      (e.target as HTMLElement).style.display = 'none';
                    }}
                  />
                  <span>{com.name}</span>
                  <span className="font-mono text-[10px] opacity-75">
                    ({com.shows.length})
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Comedian Profile Card (when specific comedian selected) */}
      {activeTab === 'comedians' && activeComedianProfile && (
        <div className="mb-6 flex flex-col sm:flex-row items-start sm:items-center gap-4 rounded-2xl border border-amber-500/30 bg-amber-950/20 p-5">
          <img
            src={activeComedianProfile.photoUrl}
            alt={activeComedianProfile.name}
            className="h-20 w-20 rounded-2xl border border-amber-400/30 object-cover shadow-lg shrink-0"
          />
          <div className="flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-xl font-bold text-white">
                {activeComedianProfile.name}
              </h2>
              <span className="rounded bg-amber-500/20 px-2 py-0.5 text-xs font-semibold text-amber-300 border border-amber-500/30">
                {activeComedianProfile.born}
              </span>
            </div>
            <p className="mt-1 text-xs text-amber-200/90 font-medium">
              Style: {activeComedianProfile.style}
            </p>
            <p className="mt-1.5 text-xs text-slate-300 leading-relaxed max-w-3xl">
              {activeComedianProfile.bio}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setSelectedComedianId('all')}
            className="rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-slate-300 hover:bg-white/10 whitespace-nowrap self-start sm:self-center"
          >
            Show All Comedians
          </button>
        </div>
      )}

      {/* Grid: Sitcoms View */}
      {activeTab === 'sitcoms' && (
        <>
          {filteredSitcoms.length === 0 ? (
            <div className="rounded-2xl border border-white/10 bg-[#0E1422] p-12 text-center">
              <Tv className="mx-auto h-12 w-12 text-slate-500" />
              <h3 className="mt-3 font-display text-lg font-bold text-white">
                No Sitcoms Matched
              </h3>
              <p className="mt-1 text-sm text-slate-400">
                Try loosening your decade or category filter to browse the full British Sitcom vault.
              </p>
              <button
                type="button"
                onClick={() => {
                  setDecadeFilter('all');
                  setCategoryFilter('all');
                  setSearchQuery('');
                }}
                className="mt-4 rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400"
              >
                Reset Sitcom Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
              {filteredSitcoms.map((sitcom) => {
                const isFav = favorites.includes(sitcom.id);
                return (
                  <article
                    key={sitcom.id}
                    className="group relative flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#0E1422] transition-all hover:border-amber-400/50 hover:shadow-xl hover:shadow-amber-500/10"
                  >
                    {/* Poster Artwork */}
                    <div
                      className="relative aspect-[2/3] w-full cursor-pointer overflow-hidden bg-slate-900"
                      onClick={() => setDetailSitcom(sitcom)}
                    >
                      <MediaArtwork
                        src={sitcom.posterUrl}
                        alt={sitcom.title}
                        variant="poster"
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />

                      {/* Decade Badge */}
                      <span className="absolute left-2.5 top-2.5 rounded-md border border-amber-400/40 bg-black/75 px-2 py-0.5 font-mono text-[11px] font-bold text-amber-300 backdrop-blur-md">
                        {sitcom.decade}
                      </span>

                      {/* IMDb Rating Badge */}
                      <span className="absolute right-2.5 top-2.5 flex items-center gap-1 rounded-md border border-white/15 bg-black/75 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-amber-400 backdrop-blur-md tabular-nums">
                        <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                        <span>{sitcom.rating.toFixed(1)}</span>
                      </span>

                      {/* Hover Overlay Play & Trailer */}
                      <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/65 p-3 opacity-0 transition-opacity duration-200 group-hover:opacity-100">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onPlayMovie(sitcomToPlayableMovie(sitcom));
                          }}
                          className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-500 px-3 py-2 text-xs font-bold text-slate-950 transition-transform hover:scale-105 active:scale-95"
                        >
                          <Play className="h-4 w-4 fill-slate-950" />
                          <span>Play Sitcom</span>
                        </button>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setTrailerModal({
                              title: `${sitcom.title} (${sitcom.years})`,
                              youtubeId: sitcom.trailerYoutubeId,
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
                        <div className="flex items-center justify-between gap-1 text-[11px] text-amber-400/90 font-medium">
                          <span>{sitcom.channel}</span>
                          <span className="font-mono text-slate-400 text-[10px]">
                            {sitcom.seasonsCount}S • {sitcom.episodesCount}E
                          </span>
                        </div>
                        <h4
                          onClick={() => setDetailSitcom(sitcom)}
                          className="mt-1 line-clamp-1 cursor-pointer font-display text-sm font-bold text-white hover:text-amber-300"
                        >
                          {sitcom.title}
                        </h4>
                        <p className="mt-0.5 line-clamp-1 text-[11px] text-slate-400">
                          {sitcom.stars.slice(0, 2).join(', ')}
                        </p>
                      </div>

                      <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-2 text-[11px]">
                        <span className="font-mono text-slate-400">{sitcom.years}</span>
                        <button
                          type="button"
                          onClick={() => onToggleFavorite(sitcom.id)}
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

      {/* Grid: Comedians & Shows View */}
      {activeTab === 'comedians' && (
        <>
          {allComedianShows.length === 0 ? (
            <div className="rounded-2xl border border-white/10 bg-[#0E1422] p-12 text-center">
              <Mic2 className="mx-auto h-12 w-12 text-slate-500" />
              <h3 className="mt-3 font-display text-lg font-bold text-white">
                No Comedian Shows Found
              </h3>
              <p className="mt-1 text-sm text-slate-400">
                Try searching for a different comic or show name.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSelectedComedianId('all');
                  setSearchQuery('');
                }}
                className="mt-4 rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400"
              >
                Reset Comedian Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
              {allComedianShows.map(({ comedian, show }) => {
                const isFav = favorites.includes(show.id);
                return (
                  <article
                    key={show.id}
                    className="group relative flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#0E1422] transition-all hover:border-amber-400/50 hover:shadow-xl hover:shadow-amber-500/10"
                  >
                    {/* Show Poster */}
                    <div
                      className="relative aspect-[2/3] w-full cursor-pointer overflow-hidden bg-slate-900"
                      onClick={() => setDetailShow({ comedian, show })}
                    >
                      <MediaArtwork
                        src={show.posterUrl}
                        alt={show.title}
                        variant="poster"
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />

                      {/* Comedian Name Pill */}
                      <span className="absolute left-2.5 top-2.5 rounded-md border border-amber-400/40 bg-black/75 px-2 py-0.5 font-display text-[11px] font-bold text-amber-300 backdrop-blur-md">
                        {comedian.name}
                      </span>

                      {/* IMDb Rating Badge */}
                      <span className="absolute right-2.5 top-2.5 flex items-center gap-1 rounded-md border border-white/15 bg-black/75 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-amber-400 backdrop-blur-md tabular-nums">
                        <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                        <span>{show.rating.toFixed(1)}</span>
                      </span>

                      {/* Hover Overlay */}
                      <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/65 p-3 opacity-0 transition-opacity duration-200 group-hover:opacity-100">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onPlayMovie(comedianSpecialToPlayableMovie(comedian, show));
                          }}
                          className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-500 px-3 py-2 text-xs font-bold text-slate-950 transition-transform hover:scale-105 active:scale-95"
                        >
                          <Play className="h-4 w-4 fill-slate-950" />
                          <span>Play Show</span>
                        </button>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setTrailerModal({
                              title: `${comedian.name}: ${show.title} (${show.year})`,
                              youtubeId: show.trailerYoutubeId,
                            });
                          }}
                          className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-white/20"
                        >
                          <Film className="h-3.5 w-3.5 text-amber-300" />
                          <span>Preview</span>
                        </button>
                      </div>
                    </div>

                    {/* Metadata & Actions */}
                    <div className="flex flex-1 flex-col justify-between p-3">
                      <div>
                        <div className="flex items-center justify-between gap-1 text-[10px] text-amber-400/90 font-medium">
                          <span>{show.type}</span>
                          <span className="font-mono text-slate-400">{show.runtime}</span>
                        </div>
                        <h4
                          onClick={() => setDetailShow({ comedian, show })}
                          className="mt-1 line-clamp-1 cursor-pointer font-display text-sm font-bold text-white hover:text-amber-300"
                        >
                          {show.title}
                        </h4>
                        <p className="mt-0.5 line-clamp-1 text-[11px] text-slate-400">
                          {show.venue || comedian.style}
                        </p>
                      </div>

                      <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-2 text-[11px]">
                        <span className="font-mono text-slate-400">{show.year}</span>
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

      {/* Sitcom Details Modal */}
      {detailSitcom && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md">
          <div className="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-amber-500/30 bg-[#0B0F1A] p-6 shadow-2xl">
            <button
              type="button"
              onClick={() => setDetailSitcom(null)}
              className="absolute right-4 top-4 rounded-full border border-white/10 bg-white/5 p-2 text-slate-300 hover:bg-white/10 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="flex flex-col sm:flex-row gap-6">
              <div className="w-full sm:w-48 shrink-0">
                <MediaArtwork
                  src={detailSitcom.posterUrl}
                  alt={detailSitcom.title}
                  variant="poster"
                  className="aspect-[2/3] w-full rounded-2xl border border-white/10 object-cover shadow-xl"
                />
              </div>

              <div className="flex-1 space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-md border border-amber-400/40 bg-amber-950/60 px-2.5 py-0.5 text-xs font-bold text-amber-300">
                    {detailSitcom.channel}
                  </span>
                  <span className="rounded-md border border-white/15 bg-white/5 px-2 py-0.5 text-xs font-mono text-slate-300">
                    {detailSitcom.years}
                  </span>
                  <span className="flex items-center gap-1 font-mono text-xs font-semibold text-amber-400">
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                    <span>{detailSitcom.rating.toFixed(1)} IMDb</span>
                  </span>
                  <span className="rounded-md bg-emerald-500/20 px-2 py-0.5 text-[11px] font-semibold text-emerald-300">
                    English Audio
                  </span>
                </div>

                <h3 className="font-display text-2xl font-bold text-white">
                  {detailSitcom.title}
                </h3>

                <p className="text-xs italic text-amber-200/90 font-serif">
                  "{detailSitcom.tagline}"
                </p>

                <p className="text-xs leading-relaxed text-slate-300">
                  {detailSitcom.synopsis}
                </p>

                <div className="space-y-1 text-xs text-slate-400 border-t border-white/10 pt-2.5">
                  <p>
                    <strong className="text-slate-200">Starring:</strong>{' '}
                    {detailSitcom.stars.join(', ')}
                  </p>
                  <p>
                    <strong className="text-slate-200">Created by:</strong>{' '}
                    {detailSitcom.creator}
                  </p>
                  <p>
                    <strong className="text-slate-200">Format:</strong>{' '}
                    {detailSitcom.seasonsCount} Seasons ({detailSitcom.episodesCount} Episodes)
                  </p>
                </div>

                {/* Inline Trailer Preview */}
                <div className="border-t border-white/10 pt-3">
                  <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-amber-300">
                    Official BBC / Channel 4 Clip Preview
                  </div>
                  <InlineTrailerPlayer
                    title={detailSitcom.title}
                    mediaType="series"
                    youtubeTrailer={detailSitcom.trailerYoutubeId}
                  />
                </div>

                <div className="flex flex-wrap gap-3 pt-3">
                  <button
                    type="button"
                    onClick={() => {
                      onPlayMovie(sitcomToPlayableMovie(detailSitcom));
                      setDetailSitcom(null);
                    }}
                    className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-5 py-2.5 text-sm font-bold text-slate-950 transition-transform hover:scale-105 active:scale-95"
                  >
                    <Play className="h-4 w-4 fill-slate-950" />
                    <span>Play Sitcom Stream</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onToggleFavorite(detailSitcom.id)}
                    className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-medium text-white hover:bg-white/10"
                  >
                    <Heart
                      className={`h-4 w-4 ${
                        favorites.includes(detailSitcom.id) ? 'fill-rose-500 text-rose-500' : ''
                      }`}
                    />
                    <span>
                      {favorites.includes(detailSitcom.id) ? 'Favorited' : 'Add to Favorites'}
                    </span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Comedian Show Details Modal */}
      {detailShow && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md">
          <div className="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-amber-500/30 bg-[#0B0F1A] p-6 shadow-2xl">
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
                  src={detailShow.show.posterUrl}
                  alt={detailShow.show.title}
                  variant="poster"
                  className="aspect-[2/3] w-full rounded-2xl border border-white/10 object-cover shadow-xl"
                />
              </div>

              <div className="flex-1 space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-md border border-amber-400/40 bg-amber-950/60 px-2.5 py-0.5 text-xs font-bold text-amber-300">
                    {detailShow.comedian.name}
                  </span>
                  <span className="rounded-md border border-white/15 bg-white/5 px-2 py-0.5 text-xs font-mono text-slate-300">
                    {detailShow.show.year}
                  </span>
                  <span className="flex items-center gap-1 font-mono text-xs font-semibold text-amber-400">
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                    <span>{detailShow.show.rating.toFixed(1)} IMDb</span>
                  </span>
                  <span className="rounded-md bg-amber-500/20 px-2 py-0.5 text-[11px] font-semibold text-amber-300">
                    {detailShow.show.runtime}
                  </span>
                </div>

                <h3 className="font-display text-2xl font-bold text-white">
                  {detailShow.show.title}
                </h3>

                <p className="text-xs text-amber-200/90 font-medium">
                  {detailShow.show.venue || detailShow.comedian.style}
                </p>

                <p className="text-xs leading-relaxed text-slate-300">
                  {detailShow.show.synopsis}
                </p>

                <div className="space-y-1 text-xs text-slate-400 border-t border-white/10 pt-2.5">
                  <p>
                    <strong className="text-slate-200">Performer:</strong>{' '}
                    {detailShow.comedian.name} ({detailShow.comedian.born})
                  </p>
                  <p>
                    <strong className="text-slate-200">Show Type:</strong>{' '}
                    {detailShow.show.type}
                  </p>
                </div>

                {/* Inline Trailer Preview */}
                <div className="border-t border-white/10 pt-3">
                  <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-amber-300">
                    Live Stand-Up Tour Preview
                  </div>
                  <InlineTrailerPlayer
                    title={`${detailShow.comedian.name} ${detailShow.show.title}`}
                    mediaType="series"
                    youtubeTrailer={detailShow.show.trailerYoutubeId}
                  />
                </div>

                <div className="flex flex-wrap gap-3 pt-3">
                  <button
                    type="button"
                    onClick={() => {
                      onPlayMovie(
                        comedianSpecialToPlayableMovie(
                          detailShow.comedian,
                          detailShow.show
                        )
                      );
                      setDetailShow(null);
                    }}
                    className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-5 py-2.5 text-sm font-bold text-slate-950 transition-transform hover:scale-105 active:scale-95"
                  >
                    <Play className="h-4 w-4 fill-slate-950" />
                    <span>Play Stand-Up Show</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onToggleFavorite(detailShow.show.id)}
                    className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-medium text-white hover:bg-white/10"
                  >
                    <Heart
                      className={`h-4 w-4 ${
                        favorites.includes(detailShow.show.id) ? 'fill-rose-500 text-rose-500' : ''
                      }`}
                    />
                    <span>
                      {favorites.includes(detailShow.show.id) ? 'Favorited' : 'Add to Favorites'}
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
