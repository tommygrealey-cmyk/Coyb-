import React, { useMemo, useState } from 'react';
import {
  Clapperboard,
  Clock,
  ExternalLink,
  Film,
  Heart,
  Play,
  RotateCcw,
  Search,
  Sparkles,
  Star,
  Tv,
  X,
} from 'lucide-react';
import {
  PlayerSettings,
  PlaylistLibraryData,
  VodMovie,
} from '../types/iptv';
import {
  ClassicMovieItem,
  CURATED_CLASSICS,
  extractClassicsFromLibrary,
} from '../utils/classicsCatalog';
import { InlineTrailerPlayer } from './InlineTrailerPlayer';
import { MediaArtwork } from './MediaArtwork';
import { TrailerModal } from './TrailerModal';
import classicsHeroImg from '../assets/images/classics_80s_90s_hero_1797232261118.jpg';

interface ClassicsViewProps {
  library: PlaylistLibraryData | null;
  favorites: string[];
  settings: PlayerSettings;
  onToggleFavorite: (id: string) => void;
  onPlayMovie: (movie: VodMovie) => void;
  onNavigateBritishComedy?: () => void;
}

type DecadeFilter = 'all' | '80s' | '90s';
type GenreFilter =
  | 'all'
  | 'action'
  | 'scifi'
  | 'crime'
  | 'comedy'
  | 'horror'
  | 'drama';

const GENRE_FILTERS: Array<{ id: GenreFilter; label: string }> = [
  { id: 'all', label: 'All Genres' },
  { id: 'action', label: 'Action & Adventure' },
  { id: 'scifi', label: 'Sci-Fi & Cyberpunk' },
  { id: 'crime', label: 'Crime & Gangster' },
  { id: 'comedy', label: 'Comedy & Cult' },
  { id: 'horror', label: 'Horror & Thriller' },
  { id: 'drama', label: 'Drama Classics' },
];

export const ClassicsView: React.FC<ClassicsViewProps> = ({
  library,
  favorites,
  settings,
  onToggleFavorite,
  onPlayMovie,
  onNavigateBritishComedy,
}) => {
  const [decadeFilter, setDecadeFilter] = useState<DecadeFilter>('all');
  const [genreFilter, setGenreFilter] = useState<GenreFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'rating' | 'year-asc' | 'year-desc' | 'alpha'>('rating');
  const [activeMovie, setActiveMovie] = useState<ClassicMovieItem | null>(null);
  const [trailerTarget, setTrailerTarget] = useState<{
    title: string;
    youtubeTrailer?: string;
  } | null>(null);

  const allClassics = useMemo(() => {
    return extractClassicsFromLibrary(library);
  }, [library]);

  const eightiesCount = useMemo(
    () => allClassics.filter((c) => c.decade === '80s').length,
    [allClassics]
  );
  const ninetiesCount = useMemo(
    () => allClassics.filter((c) => c.decade === '90s').length,
    [allClassics]
  );

  const filteredMovies = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allClassics
      .filter((m) => {
        if (decadeFilter !== 'all' && m.decade !== decadeFilter) return false;

        if (genreFilter !== 'all') {
          const g = (m.genre || '').toLowerCase();
          const cat = (m.categoryName || '').toLowerCase();
          const combined = `${g} ${cat}`;
          if (genreFilter === 'action' && !combined.includes('action') && !combined.includes('adventure')) {
            return false;
          }
          if (genreFilter === 'scifi' && !combined.includes('sci-fi') && !combined.includes('scifi')) {
            return false;
          }
          if (genreFilter === 'crime' && !combined.includes('crime') && !combined.includes('gangster')) {
            return false;
          }
          if (genreFilter === 'comedy' && !combined.includes('comedy')) {
            return false;
          }
          if (genreFilter === 'horror' && !combined.includes('horror') && !combined.includes('thriller')) {
            return false;
          }
          if (genreFilter === 'drama' && !combined.includes('drama')) {
            return false;
          }
        }

        if (q) {
          const hay = `${m.name} ${m.director || ''} ${m.cast || ''} ${m.year || ''} ${m.genre || ''}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }

        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'rating') {
          return Number(b.rating || 0) - Number(a.rating || 0);
        }
        if (sortBy === 'year-asc') {
          return Number(a.year || 0) - Number(b.year || 0);
        }
        if (sortBy === 'year-desc') {
          return Number(b.year || 0) - Number(a.year || 0);
        }
        if (sortBy === 'alpha') {
          return a.name.localeCompare(b.name);
        }
        return 0;
      });
  }, [allClassics, decadeFilter, genreFilter, searchQuery, sortBy]);

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8">
      {/* 80s & 90s Neon Cinema Hero Header */}
      <div className="relative mb-8 overflow-hidden rounded-3xl border border-fuchsia-500/30 bg-[#0C101E] p-6 sm:p-8 lg:p-10 shadow-2xl">
        <img
          src={classicsHeroImg}
          alt="Vintage 80s and 90s neon movie theater marquee"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-45"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#090D18] via-[#090D18]/85 to-[#090D18]/40" />

        <div className="relative z-10 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-fuchsia-400/40 bg-fuchsia-950/60 px-3 py-1 text-xs font-semibold text-fuchsia-300 backdrop-blur-sm">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Vintage Cinema Vault · 1980 – 1999</span>
            </div>
            <h1 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl lg:text-5xl">
              Classic 80s &amp; 90s Movies
            </h1>
            <p className="mt-2 text-sm sm:text-base leading-relaxed text-slate-300">
              Legendary blockbusters, sci-fi epics, cult thrillers, and iconic action cinema from the golden decades of film—fully bundled and ready to stream with instant trailers.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <div className="rounded-xl border border-white/10 bg-[#090D18]/80 px-4 py-2 text-center backdrop-blur-sm">
              <div className="font-mono text-xl font-bold text-fuchsia-400 tabular-nums">
                {eightiesCount}
              </div>
              <div className="text-[11px] font-medium text-slate-400">1980s Films</div>
            </div>
            <div className="rounded-xl border border-white/10 bg-[#090D18]/80 px-4 py-2 text-center backdrop-blur-sm">
              <div className="font-mono text-xl font-bold text-cyan-400 tabular-nums">
                {ninetiesCount}
              </div>
              <div className="text-[11px] font-medium text-slate-400">1990s Films</div>
            </div>
            <div className="rounded-xl border border-white/10 bg-[#090D18]/80 px-4 py-2 text-center backdrop-blur-sm">
              <div className="font-mono text-xl font-bold text-white tabular-nums">
                {allClassics.length}
              </div>
              <div className="text-[11px] font-medium text-slate-400">Total Vault</div>
            </div>
          </div>
        </div>
      </div>

      {/* Decade Toggle Tabs */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-[#0E1422] p-1.5">
          <button
            type="button"
            onClick={() => setDecadeFilter('all')}
            className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
              decadeFilter === 'all'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            All Classics ({allClassics.length})
          </button>
          <button
            type="button"
            onClick={() => setDecadeFilter('80s')}
            className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
              decadeFilter === '80s'
                ? 'bg-fuchsia-600 text-white shadow-sm'
                : 'text-slate-300 hover:text-fuchsia-300'
            }`}
          >
            80s Era ({eightiesCount})
          </button>
          <button
            type="button"
            onClick={() => setDecadeFilter('90s')}
            className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
              decadeFilter === '90s'
                ? 'bg-cyan-600 text-white shadow-sm'
                : 'text-slate-300 hover:text-cyan-300'
            }`}
          >
            90s Era ({ninetiesCount})
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-[220px]">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search title, actor, director..."
              className="w-full rounded-lg border border-white/10 bg-[#0E1422] py-2 pl-9 pr-3 text-xs text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
            />
          </div>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            aria-label="Sort classic movies"
            className="rounded-lg border border-white/10 bg-[#0E1422] px-3 py-2 text-xs font-medium text-slate-200 focus:border-blue-500 focus:outline-none"
          >
            <option value="rating">Top Rated (IMDb)</option>
            <option value="year-asc">Release Year (Oldest First)</option>
            <option value="year-desc">Release Year (Newest First)</option>
            <option value="alpha">Title (A–Z)</option>
          </select>
        </div>
      </div>

      {/* Genre Filter Chips */}
      <div className="mb-6 flex flex-wrap items-center gap-2">
        {GENRE_FILTERS.map((gf) => (
          <button
            key={gf.id}
            type="button"
            onClick={() => setGenreFilter(gf.id)}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
              genreFilter === gf.id
                ? 'border border-fuchsia-400/40 bg-fuchsia-600/20 text-fuchsia-200'
                : 'border border-white/10 bg-[#0E1422] text-slate-400 hover:border-white/20 hover:text-slate-200'
            }`}
          >
            {gf.label}
          </button>
        ))}
      </div>

      {/* Movies Grid */}
      {filteredMovies.length === 0 ? (
        <div className="flex h-64 flex-col items-center justify-center rounded-2xl border border-white/10 bg-[#0E1422] text-center">
          <Film className="h-10 w-10 text-slate-500" />
          <h2 className="mt-3 text-sm font-semibold text-white">No classic movies found</h2>
          <p className="mt-1 text-xs text-slate-400">
            Try adjusting your search query or decade filter.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
          {filteredMovies.map((movie) => {
            const isFav = favorites.includes(movie.id);
            return (
              <div
                key={movie.id}
                className="group relative flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#0E1422] transition-all duration-200 hover:-translate-y-1 hover:border-fuchsia-500/50 hover:shadow-xl hover:shadow-fuchsia-500/10"
              >
                {/* Poster Area */}
                <button
                  type="button"
                  onClick={() => setActiveMovie(movie)}
                  className="relative aspect-[2/3] w-full overflow-hidden bg-[#151E33] text-left"
                >
                  <MediaArtwork
                    src={movie.poster}
                    alt={movie.name}
                    variant="poster"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-transparent opacity-0 transition-opacity duration-200 group-hover:opacity-100 flex items-end p-3">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-white">
                      <Play className="h-3.5 w-3.5 fill-white text-white" />
                      <span>Details &amp; Trailer</span>
                    </span>
                  </div>

                  {/* Badges Overlay */}
                  <div className="absolute left-2.5 top-2.5 flex flex-col gap-1.5">
                    <span
                      className={`rounded-md px-2 py-0.5 font-mono text-[11px] font-bold tracking-wider uppercase text-white shadow-md ${
                        movie.decade === '80s'
                          ? 'bg-fuchsia-600/90'
                          : 'bg-cyan-600/90'
                      }`}
                    >
                      {movie.decade}
                    </span>
                    <span className="rounded-md bg-black/75 px-1.5 py-0.5 font-mono text-[10px] font-medium text-slate-300 tabular-nums backdrop-blur-sm">
                      {movie.year}
                    </span>
                  </div>

                  {movie.rating && (
                    <div className="absolute right-2.5 top-2.5 flex items-center gap-1 rounded-md bg-black/80 px-2 py-0.5 font-mono text-xs font-semibold text-amber-300 backdrop-blur-sm">
                      <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                      <span>{movie.rating}</span>
                    </div>
                  )}
                </button>

                {/* Content */}
                <div className="flex flex-1 flex-col justify-between p-3.5">
                  <div>
                    <h2
                      onClick={() => setActiveMovie(movie)}
                      className="line-clamp-1 cursor-pointer font-display text-sm font-semibold text-white transition-colors hover:text-blue-400"
                    >
                      {movie.name}
                    </h2>
                    <div className="mt-1 line-clamp-1 text-xs text-slate-400">
                      {movie.genre || movie.categoryName}
                    </div>
                    {movie.cast && (
                      <div className="mt-1 line-clamp-1 text-[11px] text-slate-500">
                        {movie.cast}
                      </div>
                    )}
                  </div>

                  {/* Actions Bar */}
                  <div className="mt-3 flex items-center justify-between border-t border-white/5 pt-2.5">
                    <button
                      type="button"
                      onClick={() => onPlayMovie(movie)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-blue-400 hover:text-blue-300"
                    >
                      <Play className="h-3.5 w-3.5 fill-blue-400" />
                      <span>Play</span>
                    </button>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() =>
                          setTrailerTarget({
                            title: movie.name,
                            youtubeTrailer: movie.youtubeTrailer,
                          })
                        }
                        title="Watch Trailer"
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-white/5 hover:text-slate-200"
                        aria-label={`Watch trailer for ${movie.name}`}
                      >
                        <Clapperboard className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleFavorite(movie.id)}
                        className={`rounded-lg p-1.5 transition-colors ${
                          isFav
                            ? 'text-amber-400 hover:bg-amber-400/10'
                            : 'text-slate-500 hover:text-slate-200'
                        }`}
                        aria-label={isFav ? 'Remove favorite' : 'Add favorite'}
                      >
                        <Heart className={`h-4 w-4 ${isFav ? 'fill-amber-400' : ''}`} />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Movie Details Modal with Auto Trailer */}
      {activeMovie && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="relative max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-3xl border border-white/15 bg-[#0F1524] shadow-2xl">
            <button
              type="button"
              onClick={() => setActiveMovie(null)}
              className="absolute right-4 top-4 z-10 rounded-lg border border-white/10 bg-black/50 p-2 text-slate-300 hover:text-white"
              aria-label="Close movie details"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="grid grid-cols-1 gap-6 p-6 sm:grid-cols-12 sm:p-7">
              <div className="sm:col-span-4">
                <div className="aspect-[2/3] overflow-hidden rounded-2xl border border-white/10 bg-[#151E33] shadow-lg">
                  <MediaArtwork
                    src={activeMovie.poster}
                    alt={activeMovie.name}
                    variant="poster"
                    className="h-full w-full object-cover"
                  />
                </div>
              </div>

              <div className="flex flex-col justify-between sm:col-span-8">
                <div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded-md px-2 py-0.5 font-mono text-xs font-bold uppercase text-white ${
                        activeMovie.decade === '80s'
                          ? 'bg-fuchsia-600'
                          : 'bg-cyan-600'
                      }`}
                    >
                      {activeMovie.decade} Era
                    </span>
                    <span className="font-mono text-xs text-slate-400 tabular-nums">
                      {activeMovie.year}
                    </span>
                    {activeMovie.duration && (
                      <>
                        <span className="text-slate-600" aria-hidden="true">·</span>
                        <span className="font-mono text-xs text-slate-400">
                          {activeMovie.duration}
                        </span>
                      </>
                    )}
                    {activeMovie.rating && (
                      <>
                        <span className="text-slate-600" aria-hidden="true">·</span>
                        <span className="flex items-center gap-1 font-mono text-xs font-semibold text-amber-300">
                          <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                          <span>{activeMovie.rating}</span>
                        </span>
                      </>
                    )}
                  </div>

                  <h2 className="mt-2 pr-8 font-display text-2xl font-extrabold text-white sm:text-3xl">
                    {activeMovie.name}
                  </h2>

                  {activeMovie.tagline && (
                    <p className="mt-1 text-xs italic text-fuchsia-300">
                      &ldquo;{activeMovie.tagline}&rdquo;
                    </p>
                  )}

                  <div className="mt-2 text-xs font-medium text-slate-400">
                    {activeMovie.genre}
                  </div>

                  <p className="mt-4 text-sm leading-relaxed text-slate-300">
                    {activeMovie.plot}
                  </p>

                  <div className="mt-4 space-y-1 text-xs text-slate-400">
                    {activeMovie.director && (
                      <div>
                        <span className="font-semibold text-slate-200">Director: </span>
                        {activeMovie.director}
                      </div>
                    )}
                    {activeMovie.cast && (
                      <div>
                        <span className="font-semibold text-slate-200">Starring: </span>
                        {activeMovie.cast}
                      </div>
                    )}
                  </div>
                </div>

                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      const target = activeMovie;
                      setActiveMovie(null);
                      onPlayMovie(target);
                    }}
                    className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/30 hover:bg-blue-500"
                  >
                    <Play className="h-4 w-4 fill-white" />
                    <span>Play Classic Movie</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setTrailerTarget({
                        title: activeMovie.name,
                        youtubeTrailer: activeMovie.youtubeTrailer,
                      })
                    }
                    className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-medium text-slate-200 hover:bg-white/10"
                  >
                    <Clapperboard className="h-4 w-4 text-fuchsia-400" />
                    <span>Expand Trailer</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onToggleFavorite(activeMovie.id)}
                    className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-medium text-slate-200 hover:bg-white/10"
                  >
                    <Heart
                      className={`h-4 w-4 ${
                        favorites.includes(activeMovie.id)
                          ? 'fill-amber-400 text-amber-400'
                          : ''
                      }`}
                    />
                    <span>
                      {favorites.includes(activeMovie.id) ? 'Favorited' : 'Add Favorite'}
                    </span>
                  </button>
                </div>
              </div>
            </div>

            {/* Embedded Remastered Trailer */}
            <div className="border-t border-white/10 px-6 pb-6 pt-5 sm:px-7">
              <InlineTrailerPlayer
                title={activeMovie.name}
                mediaType="movie"
                youtubeTrailer={activeMovie.youtubeTrailer}
              />
            </div>
          </div>
        </div>
      )}

      {trailerTarget && (
        <TrailerModal
          title={trailerTarget.title}
          mediaType="movie"
          youtubeTrailer={trailerTarget.youtubeTrailer}
          onClose={() => setTrailerTarget(null)}
        />
      )}
    </div>
  );
};
