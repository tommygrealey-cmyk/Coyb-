import React, { useMemo, useState } from 'react';
import { Clapperboard, Film, Globe, Heart, Play, RefreshCw, Search, X } from 'lucide-react';
import {
  PlayerSettings,
  PlaylistAccount,
  PlaylistLibraryData,
  SeriesEpisode,
  SeriesShow,
} from '../types/iptv';
import { matchesCountryFilter } from '../utils/countryFilter';
import { matchesLanguageFilter, SUPPORTED_LANGUAGES } from '../utils/languageFilter';
import { fetchXtreamSeriesDetails, isAdultLabel } from '../utils/xtreamClient';
import { CountrySelect } from './CountrySelect';
import { MediaArtwork } from './MediaArtwork';
import { InlineTrailerPlayer } from './InlineTrailerPlayer';
import { TrailerModal } from './TrailerModal';
import seriesDramaImg from '../assets/images/series_drama_hero_1797231889196.jpg';

interface SeriesViewProps {
  playlist: PlaylistAccount | null;
  library: PlaylistLibraryData | null;
  favorites: string[];
  settings: PlayerSettings;
  onChangeLanguage: (languageCode: string) => void;
  onChangeCountry: (countryCode: string) => void;
  onToggleFavorite: (id: string) => void;
  onPlayEpisode: (
    show: SeriesShow,
    episode: SeriesEpisode,
    allSeasonEpisodes: SeriesEpisode[]
  ) => void;
  onOpenPlaylists: () => void;
}

export const SeriesView: React.FC<SeriesViewProps> = ({
  playlist,
  library,
  favorites,
  settings,
  onChangeLanguage,
  onChangeCountry,
  onToggleFavorite,
  onPlayEpisode,
  onOpenPlaylists,
}) => {
  const [selectedCat, setSelectedCat] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [visibleLimit, setVisibleLimit] = useState(60);
  const [activeShow, setActiveShow] = useState<SeriesShow | null>(null);
  const [trailerTarget, setTrailerTarget] = useState<{
    title: string;
    youtubeTrailer?: string;
  } | null>(null);
  const [seasonsMap, setSeasonsMap] = useState<Record<string, SeriesEpisode[]>>({});
  const [activeSeason, setActiveSeason] = useState<string>('1');
  const [loadingEpisodes, setLoadingEpisodes] = useState(false);

  const languageSeries = useMemo(() => {
    if (!library) return [];
    return library.series.filter((s) => {
      const adult =
        Boolean(s.isAdult) || isAdultLabel(s.categoryName) || isAdultLabel(s.name);
      if (!settings.showAdultCategories && adult) return false;
      if (!matchesCountryFilter(settings.preferredCountry, s.categoryName, s.name)) {
        return false;
      }
      return matchesLanguageFilter(
        settings.preferredLanguage,
        s.categoryName,
        s.name
      );
    });
  }, [library, settings.showAdultCategories, settings.preferredLanguage, settings.preferredCountry]);

  const categories = useMemo(() => {
    if (!library) return [];
    const counts = new Map<string, number>();
    for (const s of languageSeries) {
      counts.set(s.categoryId, (counts.get(s.categoryId) || 0) + 1);
    }
    const isFiltered =
      settings.preferredLanguage !== 'all' || settings.preferredCountry !== 'all';
    return library.seriesCategories
      .filter(
        (c) =>
          (settings.showAdultCategories || (!c.isAdult && !isAdultLabel(c.name))) &&
          (!isFiltered || counts.has(c.id))
      )
      .map((c) => ({
        ...c,
        count: counts.get(c.id) ?? c.count,
      }));
  }, [library, languageSeries, settings.showAdultCategories, settings.preferredLanguage, settings.preferredCountry]);

  const filteredSeries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return languageSeries.filter((s) => {
      if (selectedCat === 'favorites' && !favorites.includes(s.id)) return false;
      if (selectedCat !== 'all' && selectedCat !== 'favorites' && s.categoryId !== selectedCat) {
        return false;
      }
      if (q && !s.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [languageSeries, selectedCat, searchQuery, favorites]);

  const openSeriesDetail = async (show: SeriesShow) => {
    setActiveShow(show);
    if (show.seasons && Object.keys(show.seasons).length > 0) {
      setSeasonsMap(show.seasons);
      setActiveSeason(Object.keys(show.seasons)[0]);
      return;
    }

    setSeasonsMap({});
    if (
      playlist?.type === 'xtream' &&
      playlist.serverUrl &&
      playlist.username &&
      playlist.password
    ) {
      setLoadingEpisodes(true);
      try {
        const details = await fetchXtreamSeriesDetails(
          {
            serverUrl: playlist.serverUrl,
            username: playlist.username,
            password: playlist.password,
          },
          show.id
        );
        setSeasonsMap(details.seasons);
        const keys = Object.keys(details.seasons);
        if (keys.length > 0) setActiveSeason(keys[0]);
        setActiveShow((prev) =>
          prev
            ? {
                ...prev,
                plot: details.plot || prev.plot,
                cast: details.cast || prev.cast,
                genre: details.genre || prev.genre,
                youtubeTrailer: details.youtubeTrailer || prev.youtubeTrailer,
              }
            : prev
        );
      } catch {
        setSeasonsMap({});
      } finally {
        setLoadingEpisodes(false);
      }
    }
  };

  if (!playlist || !library) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
        <div className="relative flex min-h-[360px] flex-col items-center justify-center overflow-hidden rounded-2xl border border-white/10 bg-[#0E1422] px-6 text-center">
          <img
            src={seriesDramaImg}
            alt="Television series soundstage"
            className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-35"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#090D16] via-[#090D16]/75 to-[#090D16]/60" />
          <div className="relative z-10 flex flex-col items-center">
            <Clapperboard className="h-12 w-12 text-blue-400" />
            <h1 className="mt-4 font-display text-2xl font-bold text-white">
              No Series Library Loaded
            </h1>
            <p className="mt-2 max-w-md text-sm text-slate-300">
              Connect an Xtream Codes account or load the public demo streams to browse multi-season Series.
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

  const displayed = filteredSeries.slice(0, visibleLimit);
  const seasonKeys = Object.keys(seasonsMap).sort((a, b) => Number(a) - Number(b));
  const currentEpisodes = seasonsMap[activeSeason] || [];

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <aside className="rounded-xl border border-white/10 bg-[#0E1422] p-3 lg:col-span-3 lg:h-[calc(100vh-7rem)] lg:overflow-y-auto">
          <h1 className="px-2 pb-3 font-display text-base font-semibold text-white">
            Series Categories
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
              <span>All Series</span>
              <span className="font-mono text-xs opacity-75 tabular-nums">
                {languageSeries.length}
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
                {languageSeries.filter((s) => favorites.includes(s.id)).length}
              </span>
            </button>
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

        <section className="lg:col-span-9">
          <div className="relative mb-5 overflow-hidden rounded-2xl border border-white/10 bg-[#0E1422] px-6 py-5">
            <img
              src={seriesDramaImg}
              alt="Television series soundstage"
              className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-40"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#090D16] via-[#090D16]/75 to-transparent" />
            <div className="relative z-10 flex flex-wrap items-end justify-between gap-3">
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-sky-300">
                  Seasons · Episodes · Trailers
                </div>
                <h2 className="mt-0.5 font-display text-2xl font-bold text-white">
                  TV Series Library
                </h2>
              </div>
              <span className="font-mono text-xs text-slate-300 tabular-nums">
                {filteredSeries.length} Shows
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
                placeholder="Search series..."
                className="w-full rounded-lg border border-white/10 bg-[#0E1422] py-2 pl-9 pr-3 text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="font-mono text-xs text-slate-400 tabular-nums">
                {filteredSeries.length} Shows
              </span>
              <CountrySelect
                value={settings.preferredCountry}
                onChange={(code) => {
                  onChangeCountry(code);
                  setSelectedCat('all');
                }}
                ariaLabel="Filter series country"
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
                  aria-label="Filter series language"
                  className="bg-transparent text-xs font-medium text-slate-200 focus:outline-none"
                >
                  {SUPPORTED_LANGUAGES.map((lang) => (
                    <option key={lang.code} value={lang.code} className="bg-[#0E1422] text-white">
                      {lang.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>

          {displayed.length === 0 ? (
            <div className="flex h-64 flex-col items-center justify-center rounded-xl border border-white/10 bg-[#0E1422] px-6 text-center text-sm text-slate-400">
              {library.series.length === 0
                ? 'This playlist has no Series entries (M3U playlists sort series streams into Live TV or Movies).'
                : 'No series match your search.'}
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5">
                {displayed.map((show) => (
                  <button
                    key={show.id}
                    type="button"
                    onClick={() => openSeriesDetail(show)}
                    className="group flex flex-col overflow-hidden rounded-xl border border-white/10 bg-[#0E1422] text-left transition-transform duration-150 hover:-translate-y-0.5 hover:border-blue-500/60"
                  >
                    <div className="relative aspect-[2/3] w-full overflow-hidden bg-[#151E33]">
                      <MediaArtwork
                        src={show.cover}
                        alt={show.name}
                        variant="poster"
                        className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
                      />
                    </div>
                    <div className="p-3">
                      <div className="line-clamp-1 text-sm font-medium text-white">
                        {show.name}
                      </div>
                      <div className="mt-1 flex items-center gap-1.5 text-xs text-slate-400 tabular-nums">
                        <span className="truncate">{show.categoryName}</span>
                        {show.year && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{show.year}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </button>
                ))}
              </div>

              {filteredSeries.length > visibleLimit && (
                <div className="mt-6 text-center">
                  <button
                    type="button"
                    onClick={() => setVisibleLimit((prev) => prev + 60)}
                    className="rounded-lg border border-white/15 bg-[#0E1422] px-6 py-2.5 text-sm font-medium text-slate-200 hover:bg-white/10"
                  >
                    Load More Series ({filteredSeries.length - visibleLimit} remaining)
                  </button>
                </div>
              )}
            </>
          )}
        </section>
      </div>

      {/* Series Seasons & Episodes Modal */}
      {activeShow && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="relative flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-white/15 bg-[#0F1524] shadow-2xl">
            <button
              type="button"
              onClick={() => setActiveShow(null)}
              className="absolute right-4 top-4 z-10 rounded-lg border border-white/10 bg-black/50 p-2 text-slate-300 hover:text-white"
              aria-label="Close series details"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="flex-1 overflow-y-auto">
              <div className="grid grid-cols-1 gap-5 border-b border-white/10 p-6 sm:grid-cols-12">
                <div className="sm:col-span-3">
                  <div className="aspect-[2/3] overflow-hidden rounded-xl border border-white/10 bg-[#151E33]">
                    <MediaArtwork
                      src={activeShow.cover}
                      alt={activeShow.name}
                      variant="poster"
                      className="h-full w-full object-cover"
                    />
                  </div>
                </div>
                <div className="sm:col-span-9 flex flex-col justify-between">
                  <div>
                    <h2 className="pr-8 font-display text-2xl font-bold text-white">
                      {activeShow.name}
                    </h2>
                    <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-slate-400 tabular-nums">
                      <span>{activeShow.categoryName}</span>
                      {activeShow.year && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{activeShow.year}</span>
                        </>
                      )}
                      {activeShow.genre && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{activeShow.genre}</span>
                        </>
                      )}
                    </div>
                    {activeShow.plot && (
                      <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-slate-300">
                        {activeShow.plot}
                      </p>
                    )}
                  </div>

                  <div className="mt-4 flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() =>
                        setTrailerTarget({
                          title: activeShow.name,
                          youtubeTrailer: activeShow.youtubeTrailer,
                        })
                      }
                      className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500"
                    >
                      <Film className="h-3.5 w-3.5" />
                      <span>Expand Trailer</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onToggleFavorite(activeShow.id)}
                      className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-medium text-slate-200 hover:bg-white/10"
                    >
                      <Heart
                        className={`h-3.5 w-3.5 ${
                          favorites.includes(activeShow.id)
                            ? 'fill-amber-400 text-amber-400'
                            : ''
                        }`}
                      />
                      <span>
                        {favorites.includes(activeShow.id) ? 'Favorited' : 'Add Favorite'}
                      </span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Embedded Series Trailer */}
              <div className="border-b border-white/10 px-6 py-5">
                <InlineTrailerPlayer
                  title={activeShow.name}
                  mediaType="series"
                  youtubeTrailer={activeShow.youtubeTrailer}
                />
              </div>

              {/* Season Tabs + Episodes List */}
              <div className="p-6">
              {loadingEpisodes ? (
                <div className="flex items-center justify-center py-12 text-sm text-slate-400">
                  <RefreshCw className="mr-2 h-4 w-4 animate-spin text-blue-400" />
                  <span>Loading seasons and episodes...</span>
                </div>
              ) : seasonKeys.length === 0 ? (
                <p className="py-8 text-center text-sm text-slate-400">
                  No episodes found for this series.
                </p>
              ) : (
                <>
                  <div className="mb-4 flex flex-wrap gap-2">
                    {seasonKeys.map((seasonNum) => (
                      <button
                        key={seasonNum}
                        type="button"
                        onClick={() => setActiveSeason(seasonNum)}
                        className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                          activeSeason === seasonNum
                            ? 'bg-blue-600 text-white'
                            : 'border border-white/10 bg-[#090D16] text-slate-300 hover:text-white'
                        }`}
                      >
                        Season {seasonNum}
                      </button>
                    ))}
                  </div>

                  <div className="space-y-2">
                    {currentEpisodes.map((ep) => (
                      <button
                        key={ep.id}
                        type="button"
                        onClick={() => {
                          const targetShow = activeShow;
                          setActiveShow(null);
                          onPlayEpisode(targetShow, ep, currentEpisodes);
                        }}
                        className="flex w-full items-center justify-between gap-4 rounded-xl border border-white/10 bg-[#090D16] px-4 py-3 text-left transition-colors hover:border-blue-500/50 hover:bg-[#131C30]"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs font-semibold text-blue-400 tabular-nums shrink-0">
                              S{String(ep.seasonNum).padStart(2, '0')}E
                              {String(ep.episodeNum).padStart(2, '0')}
                            </span>
                            <span className="truncate text-sm font-medium text-white">
                              {ep.title}
                            </span>
                          </div>
                          {ep.plot && (
                            <p className="mt-1 line-clamp-1 text-xs text-slate-400">
                              {ep.plot}
                            </p>
                          )}
                        </div>

                        <div className="flex items-center gap-3 shrink-0">
                          {ep.duration && (
                            <span className="font-mono text-xs text-slate-400 tabular-nums">
                              {ep.duration}
                            </span>
                          )}
                          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600/20 text-blue-400">
                            <Play className="h-4 w-4 fill-blue-400" />
                          </span>
                        </div>
                      </button>
                    ))}
                  </div>
                </>
              )}
              </div>
            </div>
          </div>
        </div>
      )}

      {trailerTarget && (
        <TrailerModal
          title={trailerTarget.title}
          mediaType="series"
          youtubeTrailer={trailerTarget.youtubeTrailer}
          onClose={() => setTrailerTarget(null)}
        />
      )}
    </div>
  );
};
