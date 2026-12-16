import React, { useMemo, useState } from 'react';
import { Clapperboard, Film, Globe, Heart, Play, Search, Sparkles, X } from 'lucide-react';
import {
  PlayerSettings,
  PlaylistAccount,
  PlaylistLibraryData,
  VodMovie,
} from '../types/iptv';
import { matchesCountryFilter } from '../utils/countryFilter';
import { matchesLanguageFilter, SUPPORTED_LANGUAGES } from '../utils/languageFilter';
import { fetchXtreamVodDetails, isAdultLabel } from '../utils/xtreamClient';
import { CountrySelect } from './CountrySelect';
import { MediaArtwork } from './MediaArtwork';
import { InlineTrailerPlayer } from './InlineTrailerPlayer';
import { TrailerModal } from './TrailerModal';
import moviesCinemaImg from '../assets/images/movies_cinema_hero_1797231869450.jpg';

interface VodMoviesViewProps {
  playlist: PlaylistAccount | null;
  library: PlaylistLibraryData | null;
  favorites: string[];
  settings: PlayerSettings;
  onChangeLanguage: (languageCode: string) => void;
  onChangeCountry: (countryCode: string) => void;
  onToggleFavorite: (id: string) => void;
  onPlayMovie: (movie: VodMovie) => void;
  onOpenPlaylists: () => void;
  onNavigateClassics?: () => void;
}

export const VodMoviesView: React.FC<VodMoviesViewProps> = ({
  playlist,
  library,
  favorites,
  settings,
  onChangeLanguage,
  onChangeCountry,
  onToggleFavorite,
  onPlayMovie,
  onOpenPlaylists,
  onNavigateClassics,
}) => {
  const [selectedCat, setSelectedCat] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'default' | 'alpha' | 'rating'>('default');
  const [visibleLimit, setVisibleLimit] = useState(60);
  const [activeMovie, setActiveMovie] = useState<VodMovie | null>(null);
  const [trailerTarget, setTrailerTarget] = useState<{
    title: string;
    youtubeTrailer?: string;
  } | null>(null);
  const [extraInfo, setExtraInfo] = useState<{
    plot?: string;
    cast?: string;
    director?: string;
    genre?: string;
    duration?: string;
    year?: string;
    youtubeTrailer?: string;
  } | null>(null);

  const languageMovies = useMemo(() => {
    if (!library) return [];
    return library.movies.filter((m) => {
      const adult =
        Boolean(m.isAdult) || isAdultLabel(m.categoryName) || isAdultLabel(m.name);
      if (!settings.showAdultCategories && adult) return false;
      if (!matchesCountryFilter(settings.preferredCountry, m.categoryName, m.name)) {
        return false;
      }
      return matchesLanguageFilter(
        settings.preferredLanguage,
        m.categoryName,
        m.name
      );
    });
  }, [library, settings.showAdultCategories, settings.preferredLanguage, settings.preferredCountry]);

  const categories = useMemo(() => {
    if (!library) return [];
    const counts = new Map<string, number>();
    for (const m of languageMovies) {
      counts.set(m.categoryId, (counts.get(m.categoryId) || 0) + 1);
    }
    const isFiltered =
      settings.preferredLanguage !== 'all' || settings.preferredCountry !== 'all';
    return library.movieCategories
      .filter(
        (c) =>
          (settings.showAdultCategories || (!c.isAdult && !isAdultLabel(c.name))) &&
          (!isFiltered || counts.has(c.id))
      )
      .map((c) => ({
        ...c,
        count: counts.get(c.id) ?? c.count,
      }));
  }, [library, languageMovies, settings.showAdultCategories, settings.preferredLanguage, settings.preferredCountry]);

  const filteredMovies = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = languageMovies.filter((m) => {
      if (selectedCat === 'favorites' && !favorites.includes(m.id)) return false;
      if (selectedCat !== 'all' && selectedCat !== 'favorites' && m.categoryId !== selectedCat) {
        return false;
      }
      if (q && !m.name.toLowerCase().includes(q)) return false;
      return true;
    });

    if (sortBy === 'alpha') {
      return [...list].sort((a, b) => a.name.localeCompare(b.name));
    }
    if (sortBy === 'rating') {
      return [...list].sort(
        (a, b) => Number(b.rating || 0) - Number(a.rating || 0)
      );
    }
    return list;
  }, [languageMovies, selectedCat, searchQuery, sortBy, favorites]);

  const openMovieDetail = async (movie: VodMovie) => {
    setActiveMovie(movie);
    setExtraInfo(null);
    if (
      playlist?.type === 'xtream' &&
      playlist.serverUrl &&
      playlist.username &&
      playlist.password
    ) {
      try {
        const info = await fetchXtreamVodDetails(
          {
            serverUrl: playlist.serverUrl,
            username: playlist.username,
            password: playlist.password,
          },
          movie.id
        );
        setExtraInfo(info);
      } catch {
        // Ignore optional VOD metadata failure
      }
    }
  };

  if (!playlist || !library) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
        <div className="relative flex min-h-[360px] flex-col items-center justify-center overflow-hidden rounded-2xl border border-white/10 bg-[#0E1422] px-6 text-center">
          <img
            src={moviesCinemaImg}
            alt="Cinema theater screen"
            className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-35"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#090D16] via-[#090D16]/75 to-[#090D16]/60" />
          <div className="relative z-10 flex flex-col items-center">
            <Film className="h-12 w-12 text-blue-400" />
            <h1 className="mt-4 font-display text-2xl font-bold text-white">
              No Movies Library Loaded
            </h1>
            <p className="mt-2 max-w-md text-sm text-slate-300">
              Add an Xtream Codes account, M3U playlist with VOD links, or load the public demo streams.
            </p>
            <button
              type="button"
              onClick={onOpenPlaylists}
              className="mt-6 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-500"
            >
              Configure Playlist
            </button>
          </div>
        </div>
      </div>
    );
  }

  const displayed = filteredMovies.slice(0, visibleLimit);

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Category Rail */}
        <aside className="rounded-xl border border-white/10 bg-[#0E1422] p-3 lg:col-span-3 lg:h-[calc(100vh-7rem)] lg:overflow-y-auto">
          <h1 className="px-2 pb-3 font-display text-base font-semibold text-white">
            Movie Categories
          </h1>
          <div className="space-y-1">
            <button
              type="button"
              onClick={() => setSelectedCat('all')}
              className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm transition-colors ${
                selectedCat === 'all'
                  ? 'bg-blue-600 text-white font-medium'
                  : 'text-slate-300 hover:bg-white/5'
              }`}
            >
              <span>All Movies</span>
              <span className="font-mono text-xs opacity-75 tabular-nums">
                {languageMovies.length}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setSelectedCat('favorites')}
              className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm transition-colors ${
                selectedCat === 'favorites'
                  ? 'bg-blue-600 text-white font-medium'
                  : 'text-slate-300 hover:bg-white/5'
              }`}
            >
              <span>Favorites</span>
              <span className="font-mono text-xs opacity-75 tabular-nums">
                {languageMovies.filter((m) => favorites.includes(m.id)).length}
              </span>
            </button>
            {onNavigateClassics && (
              <button
                type="button"
                onClick={onNavigateClassics}
                className="mt-1 flex w-full items-center justify-between rounded-lg border border-fuchsia-500/30 bg-fuchsia-950/30 px-3 py-2 text-left text-sm text-fuchsia-200 transition-colors hover:border-fuchsia-400 hover:bg-fuchsia-950/60"
              >
                <span className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-fuchsia-400" />
                  <span>80s &amp; 90s Classics</span>
                </span>
                <span className="font-mono text-xs text-fuchsia-300 tabular-nums">
                  Vault
                </span>
              </button>
            )}
            <div className="my-2 border-t border-white/10" />
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCat(cat.id)}
                className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm transition-colors ${
                  selectedCat === cat.id
                    ? 'bg-blue-600 text-white font-medium'
                    : 'text-slate-300 hover:bg-white/5'
                }`}
              >
                <span className="truncate pr-2">{cat.name}</span>
                <span className="font-mono text-xs opacity-75 tabular-nums shrink-0">
                  {cat.count}
                </span>
              </button>
            ))}
          </div>
        </aside>

        {/* Movies Grid */}
        <section className="lg:col-span-9">
          <div className="relative mb-5 overflow-hidden rounded-2xl border border-white/10 bg-[#0E1422] px-6 py-5">
            <img
              src={moviesCinemaImg}
              alt="Cinema theater atmosphere"
              className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-40"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#090D16] via-[#090D16]/75 to-transparent" />
            <div className="relative z-10 flex flex-wrap items-end justify-between gap-3">
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-blue-300">
                  Cinema On Demand &amp; Trailers
                </div>
                <h2 className="mt-0.5 font-display text-2xl font-bold text-white">
                  Movies Library
                </h2>
              </div>
              <span className="font-mono text-xs text-slate-300 tabular-nums">
                {filteredMovies.length} Titles
              </span>
            </div>
          </div>

          <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search movies..."
                className="w-full rounded-lg border border-white/10 bg-[#0E1422] py-2 pl-9 pr-3 text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <span className="font-mono text-xs text-slate-400 tabular-nums">
                {filteredMovies.length} Titles
              </span>
              <CountrySelect
                value={settings.preferredCountry}
                onChange={(code) => {
                  onChangeCountry(code);
                  setSelectedCat('all');
                }}
                ariaLabel="Filter movies country"
                compact
                className="bg-[#0E1422] border-white/10"
              />
              <label className="flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#0E1422] px-2.5 py-1.5 text-xs text-slate-200 focus-within:border-blue-500">
                <Globe className="h-3.5 w-3.5 text-blue-400 shrink-0" />
                <select
                  value={settings.preferredLanguage}
                  onChange={(e) => {
                    onChangeLanguage(e.target.value);
                    setSelectedCat('all');
                  }}
                  aria-label="Filter movies language"
                  className="bg-transparent text-xs font-medium text-slate-200 focus:outline-none"
                >
                  {SUPPORTED_LANGUAGES.map((lang) => (
                    <option key={lang.code} value={lang.code} className="bg-[#0E1422] text-white">
                      {lang.label}
                    </option>
                  ))}
                </select>
              </label>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as 'default' | 'alpha' | 'rating')}
                aria-label="Sort movies"
                className="rounded-lg border border-white/10 bg-[#0E1422] px-3 py-2 text-xs font-medium text-slate-200 focus:border-blue-500 focus:outline-none"
              >
                <option value="default">Default Order</option>
                <option value="alpha">Title A–Z</option>
                <option value="rating">Highest Rated</option>
              </select>
            </div>
          </div>

          {displayed.length === 0 ? (
            <div className="flex h-64 flex-col items-center justify-center rounded-xl border border-white/10 bg-[#0E1422] text-sm text-slate-400">
              No movies found in this category.
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5">
                {displayed.map((movie) => (
                  <button
                    key={movie.id}
                    type="button"
                    onClick={() => openMovieDetail(movie)}
                    className="group flex flex-col overflow-hidden rounded-xl border border-white/10 bg-[#0E1422] text-left transition-transform duration-150 hover:-translate-y-0.5 hover:border-blue-500/60"
                  >
                    <div className="relative aspect-[2/3] w-full overflow-hidden bg-[#151E33]">
                      <MediaArtwork
                        src={movie.poster}
                        alt={movie.name}
                        variant="poster"
                        className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 transition-opacity group-hover:opacity-100 flex items-end p-3">
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-white">
                          <Play className="h-3.5 w-3.5 fill-white" />
                          Details
                        </span>
                      </div>
                    </div>
                    <div className="p-3">
                      <div className="line-clamp-1 text-sm font-medium text-white">
                        {movie.name}
                      </div>
                      <div className="mt-1 flex items-center gap-1.5 text-xs text-slate-400 tabular-nums">
                        <span className="truncate">{movie.categoryName}</span>
                        {movie.rating && Number(movie.rating) > 0 && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{movie.rating}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </button>
                ))}
              </div>

              {filteredMovies.length > visibleLimit && (
                <div className="mt-6 text-center">
                  <button
                    type="button"
                    onClick={() => setVisibleLimit((prev) => prev + 60)}
                    className="rounded-lg border border-white/15 bg-[#0E1422] px-6 py-2.5 text-sm font-medium text-slate-200 hover:bg-white/10"
                  >
                    Load More Movies ({filteredMovies.length - visibleLimit} remaining)
                  </button>
                </div>
              )}
            </>
          )}
        </section>
      </div>

      {/* Movie Detail Modal with Auto-Loaded Trailer */}
      {activeMovie && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="relative max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-white/15 bg-[#0F1524] shadow-2xl">
            <button
              type="button"
              onClick={() => setActiveMovie(null)}
              className="absolute right-4 top-4 z-10 rounded-lg border border-white/10 bg-black/50 p-2 text-slate-300 hover:text-white"
              aria-label="Close movie details"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="grid grid-cols-1 gap-6 p-6 sm:grid-cols-12">
              <div className="sm:col-span-4">
                <div className="aspect-[2/3] overflow-hidden rounded-xl border border-white/10 bg-[#151E33]">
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
                  <h2 className="pr-8 font-display text-2xl font-bold text-white">
                    {activeMovie.name}
                  </h2>
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-400 tabular-nums">
                    <span>{activeMovie.categoryName}</span>
                    {(extraInfo?.year || activeMovie.year) && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{extraInfo?.year || activeMovie.year}</span>
                      </>
                    )}
                    {(extraInfo?.duration || activeMovie.duration) && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{extraInfo?.duration || activeMovie.duration}</span>
                      </>
                    )}
                    {activeMovie.rating && Number(activeMovie.rating) > 0 && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>Rating {activeMovie.rating}</span>
                      </>
                    )}
                  </div>

                  {(extraInfo?.plot || activeMovie.plot) && (
                    <p className="mt-4 text-sm leading-relaxed text-slate-300">
                      {extraInfo?.plot || activeMovie.plot}
                    </p>
                  )}

                  {(extraInfo?.cast || activeMovie.cast) && (
                    <p className="mt-3 text-xs text-slate-400">
                      <span className="font-semibold text-slate-300">Cast: </span>
                      {extraInfo?.cast || activeMovie.cast}
                    </p>
                  )}
                </div>

                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      const target = activeMovie;
                      setActiveMovie(null);
                      onPlayMovie(target);
                    }}
                    className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-500"
                  >
                    <Play className="h-4 w-4 fill-white" />
                    <span>Play Movie</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setTrailerTarget({
                        title: activeMovie.name,
                        youtubeTrailer:
                          extraInfo?.youtubeTrailer || activeMovie.youtubeTrailer,
                      })
                    }
                    className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-medium text-slate-200 hover:bg-white/10"
                  >
                    <Clapperboard className="h-4 w-4 text-blue-400" />
                    <span>Expand Trailer</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onToggleFavorite(activeMovie.id)}
                    className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-medium text-slate-200 hover:bg-white/10"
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

            <div className="border-t border-white/10 px-6 pb-6 pt-5">
              <InlineTrailerPlayer
                title={activeMovie.name}
                mediaType="movie"
                youtubeTrailer={extraInfo?.youtubeTrailer || activeMovie.youtubeTrailer}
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
