import { LiveChannel, PlaylistLibraryData, VodMovie } from '../types/iptv';

export interface UkLiveChannel {
  id: string;
  name: string;
  provider: 'bbc' | 'itv';
  channelNumber: number;
  badge: string;
  streamUrl: string;
  description: string;
  accentColor: string;
}

export interface UkOnDemandShow {
  id: string;
  title: string;
  provider: 'bbc' | 'itv';
  category: 'Drama' | 'Crime & Thriller' | 'Documentary' | 'Comedy' | 'Entertainment' | 'Sci-Fi';
  years: string;
  seasonsCount: number;
  episodesCount: number;
  rating: number;
  cast: string[];
  creator: string;
  synopsis: string;
  badge: string;
  posterUrl: string;
  imdbId: string;
  trailerYoutubeId: string;
  streamUrl: string;
  language: 'English';
}

export const UK_LIVE_CHANNELS: UkLiveChannel[] = [
  // BBC Channels
  {
    id: 'bbc-one-hd',
    name: 'BBC One HD',
    provider: 'bbc',
    channelNumber: 101,
    badge: 'BBC iPlayer Live',
    streamUrl: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
    description: 'Flagship British entertainment, news, drama, and sports from London.',
    accentColor: '#FF0055',
  },
  {
    id: 'bbc-two-hd',
    name: 'BBC Two HD',
    provider: 'bbc',
    channelNumber: 102,
    badge: 'BBC iPlayer Live',
    streamUrl: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
    description: 'Specialist documentaries, acclaimed contemporary drama, arts, and comedy.',
    accentColor: '#FF0055',
  },
  {
    id: 'bbc-three-hd',
    name: 'BBC Three HD',
    provider: 'bbc',
    channelNumber: 107,
    badge: 'BBC iPlayer Live',
    streamUrl: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
    description: 'Cutting-edge youth drama, comedy, and fresh UK talent.',
    accentColor: '#FF0055',
  },
  {
    id: 'bbc-four-hd',
    name: 'BBC Four HD',
    provider: 'bbc',
    channelNumber: 108,
    badge: 'BBC iPlayer Live',
    streamUrl: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
    description: 'Arts, international cinema, classic music archives, and historical documentaries.',
    accentColor: '#FF0055',
  },
  {
    id: 'bbc-news-hd',
    name: 'BBC News HD',
    provider: 'bbc',
    channelNumber: 130,
    badge: 'BBC iPlayer Live',
    streamUrl: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
    description: '24-hour non-stop breaking British and global news coverage.',
    accentColor: '#FF0055',
  },

  // ITV Channels
  {
    id: 'itv-one-hd',
    name: 'ITV1 HD',
    provider: 'itv',
    channelNumber: 103,
    badge: 'ITVX Live',
    streamUrl: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
    description: 'Britain’s biggest commercial network: prime-time drama, entertainment, and live events.',
    accentColor: '#12D6DF',
  },
  {
    id: 'itv-two-hd',
    name: 'ITV2 HD',
    provider: 'itv',
    channelNumber: 106,
    badge: 'ITVX Live',
    streamUrl: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
    description: 'Youth entertainment, award shows, and popular reality TV.',
    accentColor: '#12D6DF',
  },
  {
    id: 'itv-three-hd',
    name: 'ITV3 HD',
    provider: 'itv',
    channelNumber: 115,
    badge: 'ITVX Live',
    streamUrl: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
    description: 'The home of timeless British detective mysteries, classic dramas, and period sagas.',
    accentColor: '#12D6DF',
  },
  {
    id: 'itv-four-hd',
    name: 'ITV4 HD',
    provider: 'itv',
    channelNumber: 120,
    badge: 'ITVX Live',
    streamUrl: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
    description: 'Live sports, action cinema, motorsports, snooker, and cult retro TV.',
    accentColor: '#12D6DF',
  },
  {
    id: 'itv-be-hd',
    name: 'ITVBe HD',
    provider: 'itv',
    channelNumber: 131,
    badge: 'ITVX Live',
    streamUrl: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
    description: 'Lifestyle, reality, celebrity docuseries, and unscripted UK drama.',
    accentColor: '#12D6DF',
  },
];

export const CURATED_UK_ON_DEMAND: UkOnDemandShow[] = [
  // ===================== BBC iPlayer Shows =====================
  {
    id: 'bbc-peaky-blinders',
    title: 'Peaky Blinders',
    provider: 'bbc',
    category: 'Crime & Thriller',
    years: '2013–2022',
    seasonsCount: 6,
    episodesCount: 36,
    rating: 8.8,
    cast: ['Cillian Murphy', 'Paul Anderson', 'Helen McCrory', 'Tom Hardy'],
    creator: 'Steven Knight',
    badge: 'iPlayer Box Set',
    synopsis:
      'In 1919 post-WWI Birmingham, Thomas Shelby leads the notorious Peaky Blinders gang, rising from illegal bookmaking and razor-brimmed caps to the halls of British political power.',
    posterUrl: 'https://images.metahub.space/poster/medium/tt2442560/img',
    imdbId: 'tt2442560',
    trailerYoutubeId: 'oVzVdvGIC7U',
    streamUrl: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
    language: 'English',
  },
  {
    id: 'bbc-line-of-duty',
    title: 'Line of Duty',
    provider: 'bbc',
    category: 'Crime & Thriller',
    years: '2012–2021',
    seasonsCount: 6,
    episodesCount: 36,
    rating: 8.7,
    cast: ['Martin Compston', 'Vicky McClure', 'Adrian Dunbar', 'Kelly Macdonald'],
    creator: 'Jed Mercurio',
    badge: 'iPlayer Box Set',
    synopsis:
      'Police anti-corruption unit AC-12, led by Superintendent Ted Hastings and DS Steve Arnott, relentlessly pursues institutional corruption and unmasks the elusive bent coppers known as "H".',
    posterUrl: 'https://images.metahub.space/poster/medium/tt2303687/img',
    imdbId: 'tt2303687',
    trailerYoutubeId: 'o9E53ZqN5q0',
    streamUrl: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
    language: 'English',
  },
  {
    id: 'bbc-happy-valley',
    title: 'Happy Valley',
    provider: 'bbc',
    category: 'Drama',
    years: '2014–2023',
    seasonsCount: 3,
    episodesCount: 18,
    rating: 8.5,
    cast: ['Sarah Lancashire', 'Siobhan Finneran', 'James Norton', 'George Costigan'],
    creator: 'Sally Wainwright',
    badge: 'Award-Winning BBC Drama',
    synopsis:
      'Tough, no-nonsense West Yorkshire police sergeant Catherine Cawood contends with a gritty rural crime wave and the release of Tommy Lee Royce, the psychopath who destroyed her family.',
    posterUrl: 'https://images.metahub.space/poster/medium/tt3428912/img',
    imdbId: 'tt3428912',
    trailerYoutubeId: 'x6eD1L-VdJc',
    streamUrl: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
    language: 'English',
  },
  {
    id: 'bbc-doctor-who',
    title: 'Doctor Who',
    provider: 'bbc',
    category: 'Sci-Fi',
    years: '2005–Present',
    seasonsCount: 14,
    episodesCount: 180,
    rating: 8.6,
    cast: ['David Tennant', 'Matt Smith', 'Peter Capaldi', 'Ncuti Gatwa'],
    creator: 'Sydney Newman & Russell T Davies',
    badge: 'BBC Sci-Fi Classic',
    synopsis:
      'The eccentric Time Lord known as The Doctor travels through time, space, and history in the TARDIS alongside human companions, saving planets from Daleks, Cybermen, and cosmic threats.',
    posterUrl: 'https://images.metahub.space/poster/medium/tt0436992/img',
    imdbId: 'tt0436992',
    trailerYoutubeId: 'S2r_3GzLh-0',
    streamUrl: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
    language: 'English',
  },
  {
    id: 'bbc-sherlock',
    title: 'Sherlock',
    provider: 'bbc',
    category: 'Crime & Thriller',
    years: '2010–2017',
    seasonsCount: 4,
    episodesCount: 13,
    rating: 9.1,
    cast: ['Benedict Cumberbatch', 'Martin Freeman', 'Una Stubbs', 'Andrew Scott'],
    creator: 'Steven Moffat & Mark Gatiss',
    badge: 'BBC Masterpiece',
    synopsis:
      'Arthur Conan Doyle\'s genius consulting detective Sherlock Holmes and Dr. John Watson crack modern London’s most puzzling, labyrinthine criminal conspiracies from 221B Baker Street.',
    posterUrl: 'https://images.metahub.space/poster/medium/tt1475582/img',
    imdbId: 'tt1475582',
    trailerYoutubeId: '9UcR9iKArd0',
    streamUrl: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
    language: 'English',
  },
  {
    id: 'bbc-luther',
    title: 'Luther',
    provider: 'bbc',
    category: 'Crime & Thriller',
    years: '2010–2019',
    seasonsCount: 5,
    episodesCount: 20,
    rating: 8.4,
    cast: ['Idris Elba', 'Ruth Wilson', 'Warren Brown', 'Dermot Crowley'],
    creator: 'Neil Cross',
    badge: 'iPlayer Exclusive',
    synopsis:
      'DCI John Luther is a brilliant London murder detective whose fierce dedication and volcanic temper blur the boundary between the law and the depraved serial killers he pursues.',
    posterUrl: 'https://images.metahub.space/poster/medium/tt1474684/img',
    imdbId: 'tt1474684',
    trailerYoutubeId: 'zltvWcctE6g',
    streamUrl: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
    language: 'English',
  },
  {
    id: 'bbc-planet-earth',
    title: 'Planet Earth',
    provider: 'bbc',
    category: 'Documentary',
    years: '2006–2023',
    seasonsCount: 3,
    episodesCount: 24,
    rating: 9.4,
    cast: ['Sir David Attenborough'],
    creator: 'BBC Natural History Unit',
    badge: 'BBC Landmark Natural History',
    synopsis:
      'Narrated with poetic awe by Sir David Attenborough, this breathtaking landmark documentary captures the most astonishing, rare animal behaviors and landscapes across our living planet.',
    posterUrl: 'https://images.metahub.space/poster/medium/tt5491994/img',
    imdbId: 'tt5491994',
    trailerYoutubeId: 'c8aFcHFu8QM',
    streamUrl: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
    language: 'English',
  },
  {
    id: 'bbc-killing-eve',
    title: 'Killing Eve',
    provider: 'bbc',
    category: 'Crime & Thriller',
    years: '2018–2022',
    seasonsCount: 4,
    episodesCount: 32,
    rating: 8.1,
    cast: ['Sandra Oh', 'Jodie Comer', 'Fiona Shaw', 'Kim Bodnia'],
    creator: 'Phoebe Waller-Bridge',
    badge: 'BBC Drama Box Set',
    synopsis:
      'A bored MI5 desk security officer and a mercurial, stylish psychopathic Russian assassin become mutually and lethally obsessed in an international game of cat and mouse.',
    posterUrl: 'https://images.metahub.space/poster/medium/tt7016936/img',
    imdbId: 'tt7016936',
    trailerYoutubeId: 'Kk0PyD-XNZA',
    streamUrl: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
    language: 'English',
  },
  {
    id: 'bbc-traitors-uk',
    title: 'The Traitors UK',
    provider: 'bbc',
    category: 'Entertainment',
    years: '2022–Present',
    seasonsCount: 2,
    episodesCount: 24,
    rating: 8.4,
    cast: ['Claudia Winkleman'],
    creator: 'Studio Lambert / BBC',
    badge: 'iPlayer Sensation',
    synopsis:
      'In a grand Scottish Highland castle, Claudia Winkleman gathers Faithful contestants who must weed out the secret Traitors scheming to murder them at night and steal the prize pot.',
    posterUrl: 'https://images.metahub.space/poster/medium/tt20247656/img',
    imdbId: 'tt20247656',
    trailerYoutubeId: 'k1v8B2jN3qE',
    streamUrl: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
    language: 'English',
  },

  // ===================== ITVX Shows =====================
  {
    id: 'itv-mr-bates',
    title: 'Mr Bates vs The Post Office',
    provider: 'itv',
    category: 'Drama',
    years: '2024',
    seasonsCount: 1,
    episodesCount: 4,
    rating: 8.9,
    cast: ['Toby Jones', 'Monica Dolan', 'Julie Hesmondhalgh', 'Lia Williams'],
    creator: 'Gwyneth Hughes',
    badge: 'ITVX Record Breaker',
    synopsis:
      'The gripping real-life drama of sub-postmaster Alan Bates and hundreds of innocent sub-postmasters wrongly accused of theft and fraud by the UK Post Office due to the flawed Horizon IT software.',
    posterUrl: 'https://images.metahub.space/poster/medium/tt27823798/img',
    imdbId: 'tt27823798',
    trailerYoutubeId: 'p2w-71kWl10',
    streamUrl: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
    language: 'English',
  },
  {
    id: 'itv-broadchurch',
    title: 'Broadchurch',
    provider: 'itv',
    category: 'Crime & Thriller',
    years: '2013–2017',
    seasonsCount: 3,
    episodesCount: 24,
    rating: 8.4,
    cast: ['David Tennant', 'Olivia Colman', 'Jodie Whittaker', 'Andrew Buchan'],
    creator: 'Chris Chibnall',
    badge: 'ITVX Premier Box Set',
    synopsis:
      'The shocking murder of an 11-year-old boy on a Dorset Jurassic Coast beach unleashes a media frenzy and shatters trust among the residents of a tight-knit seaside community.',
    posterUrl: 'https://images.metahub.space/poster/medium/tt2558450/img',
    imdbId: 'tt2558450',
    trailerYoutubeId: 'k4q79lQ2g8w',
    streamUrl: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
    language: 'English',
  },
  {
    id: 'itv-downton-abbey',
    title: 'Downton Abbey',
    provider: 'itv',
    category: 'Drama',
    years: '2010–2015',
    seasonsCount: 6,
    episodesCount: 52,
    rating: 8.7,
    cast: ['Hugh Bonneville', 'Maggie Smith', 'Michelle Dockery', 'Jim Carter'],
    creator: 'Julian Fellowes',
    badge: 'ITV Masterpiece',
    synopsis:
      'Set in a lavish Edwardian Yorkshire country estate from the sinking of the Titanic through the roaring twenties, the aristocratic Crawley family and their domestic servants navigate shifting social tides.',
    posterUrl: 'https://images.metahub.space/poster/medium/tt1606375/img',
    imdbId: 'tt1606375',
    trailerYoutubeId: 'EOM3y4P862E',
    streamUrl: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
    language: 'English',
  },
  {
    id: 'itv-vera',
    title: 'Vera',
    provider: 'itv',
    category: 'Crime & Thriller',
    years: '2011–2024',
    seasonsCount: 13,
    episodesCount: 54,
    rating: 8.1,
    cast: ['Brenda Blethyn', 'Kenny Doughty', 'David Leon', 'Jon Morrison'],
    creator: 'Ann Cleeves',
    badge: 'ITV Crime Classic',
    synopsis:
      'Disheveled, caustic, yet fiercely empathetic DCI Vera Stanhope and her trusted Northumberland City and County police team untangle intricate murders across dramatic coastal and moorland backdrops.',
    posterUrl: 'https://images.metahub.space/poster/medium/tt1693592/img',
    imdbId: 'tt1693592',
    trailerYoutubeId: 'TzF3H9Uj9-s',
    streamUrl: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
    language: 'English',
  },
  {
    id: 'itv-unforgotten',
    title: 'Unforgotten',
    provider: 'itv',
    category: 'Crime & Thriller',
    years: '2015–Present',
    seasonsCount: 5,
    episodesCount: 30,
    rating: 8.3,
    cast: ['Nicola Walker', 'Sanjeev Bhaskar', 'Sinéad Keenan', 'Peter Egan'],
    creator: 'Chris Lang',
    badge: 'ITVX Premier',
    synopsis:
      'London detectives DCI Cassie Stuart and DI Sunny Khan unravel historic unsolved cold-case murders after skeletal remains buried for decades are uncovered.',
    posterUrl: 'https://images.metahub.space/poster/medium/tt4192812/img',
    imdbId: 'tt4192812',
    trailerYoutubeId: 'rksCTVFUnxM',
    streamUrl: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
    language: 'English',
  },
  {
    id: 'itv-endeavour',
    title: 'Endeavour',
    provider: 'itv',
    category: 'Crime & Thriller',
    years: '2012–2023',
    seasonsCount: 9,
    episodesCount: 36,
    rating: 8.6,
    cast: ['Shaun Evans', 'Roger Allam', 'James Bradshaw', 'Sean Rigby'],
    creator: 'Russell Lewis & Colin Dexter',
    badge: 'ITVX Masterpiece',
    synopsis:
      'The early career of cerebral young detective Endeavour Morse in 1960s and 70s Oxford alongside his veteran mentor DI Fred Thursday, solving classical mysteries with crossword-like precision.',
    posterUrl: 'https://images.metahub.space/poster/medium/tt2701582/img',
    imdbId: 'tt2701582',
    trailerYoutubeId: 'F2o_z6B0lXk',
    streamUrl: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
    language: 'English',
  },
  {
    id: 'itv-the-chase',
    title: 'The Chase',
    provider: 'itv',
    category: 'Entertainment',
    years: '2009–Present',
    seasonsCount: 17,
    episodesCount: 1500,
    rating: 7.9,
    cast: ['Bradley Walsh', 'Mark Labbett', 'Shaun Wallace', 'Anne Hegerty'],
    creator: 'Michael Kelpie',
    badge: 'ITV Tea-Time Giant',
    synopsis:
      'Host Bradley Walsh pits four British contestants against one of the UK’s finest quiz minds—The Chasers—in a race to build a cash pot and escape before being caught.',
    posterUrl: 'https://images.metahub.space/poster/medium/tt1458988/img',
    imdbId: 'tt1458988',
    trailerYoutubeId: '63rcdLEflQ8',
    streamUrl: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
    language: 'English',
  },
  {
    id: 'itv-benidorm',
    title: 'Benidorm',
    provider: 'itv',
    category: 'Comedy',
    years: '2007–2018',
    seasonsCount: 10,
    episodesCount: 74,
    rating: 7.6,
    cast: ['Jake Canuso', 'Janine Duvitski', 'Kenny Ireland', 'Siobhan Finneran'],
    creator: 'Derren Litten',
    badge: 'ITV Comedy Classic',
    synopsis:
      'Sun, sangria, and cheap all-inclusive chaos follow working-class British holidaymakers and staff at the eccentric Solana resort in Costa Blanca, Spain.',
    posterUrl: 'https://images.metahub.space/poster/medium/tt0959352/img',
    imdbId: 'tt0959352',
    trailerYoutubeId: '7x2w3iN5kQc',
    streamUrl: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
    language: 'English',
  },
  {
    id: 'itv-midsomer-murders',
    title: 'Midsomer Murders',
    provider: 'itv',
    category: 'Crime & Thriller',
    years: '1997–Present',
    seasonsCount: 24,
    episodesCount: 135,
    rating: 7.9,
    cast: ['John Nettles', 'Neil Dudgeon', 'Jane Wymark', 'Barry Jackson'],
    creator: 'Caroline Graham',
    badge: 'British Crime Classic',
    synopsis:
      'DCI Tom Barnaby investigates bizarre, gruesome homicides amidst the thatched cottages, cricket greens, and eccentric aristocrats of picturesque Midsomer county.',
    posterUrl: 'https://images.metahub.space/poster/medium/tt0118401/img',
    imdbId: 'tt0118401',
    trailerYoutubeId: 'kXqY8mM4JK8',
    streamUrl: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
    language: 'English',
  },
  {
    id: 'itv-touch-of-frost',
    title: 'A Touch of Frost',
    provider: 'itv',
    category: 'Crime & Thriller',
    years: '1992–2010',
    seasonsCount: 14,
    episodesCount: 42,
    rating: 7.9,
    cast: ['David Jason', 'Bruce Alexander', 'John Lyons'],
    creator: 'R.D. Wingfield',
    badge: 'Classic ITV Detective',
    synopsis:
      'David Jason stars as cynical, unconventional, and chain-smoking DI William "Jack" Frost navigating gritty criminal underworlds in Denton, Yorkshire.',
    posterUrl: 'https://images.metahub.space/poster/medium/tt0108967/img',
    imdbId: 'tt0108967',
    trailerYoutubeId: 'V9a8z-N4qQI',
    streamUrl: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
    language: 'English',
  },
];

/**
 * Searches user's library for live BBC or ITV channels or returns curated defaults
 */
export function resolveUkLiveChannel(
  channel: UkLiveChannel,
  library: PlaylistLibraryData | null
): LiveChannel {
  if (library?.liveChannels?.length) {
    const q = channel.name.toLowerCase().replace(/\s+hd$/, '').trim();
    const match = library.liveChannels.find((c) => {
      const name = c.name.toLowerCase();
      return (
        name.includes(q) ||
        (channel.provider === 'bbc' && name.includes('bbc 1') && q.includes('bbc one')) ||
        (channel.provider === 'bbc' && name.includes('bbc 2') && q.includes('bbc two')) ||
        (channel.provider === 'itv' && name.includes('itv 1') && q.includes('itv1'))
      );
    });
    if (match) return match;
  }

  return {
    id: channel.id,
    num: channel.channelNumber,
    name: channel.name,
    streamUrl: channel.streamUrl,
    categoryId: channel.provider === 'bbc' ? 'bbc-iplayer' : 'itvx',
    categoryName: channel.provider === 'bbc' ? 'BBC iPlayer' : 'ITVX',
  };
}

/**
 * Converts a UkOnDemandShow into a playable VodMovie item
 */
export function ukShowToPlayableMovie(show: UkOnDemandShow): VodMovie {
  return {
    id: show.id,
    name: `${show.title} (${show.years})`,
    streamUrl: show.streamUrl,
    poster: show.posterUrl,
    categoryId: show.provider === 'bbc' ? 'bbc-iplayer-vod' : 'itvx-vod',
    categoryName: show.provider === 'bbc' ? 'BBC iPlayer On Demand' : 'ITVX On Demand',
    rating: String(show.rating),
    year: String(parseInt(show.years.slice(0, 4), 10) || 2020),
    director: show.creator,
    cast: show.cast.join(', '),
    plot: show.synopsis,
    youtubeTrailer: show.trailerYoutubeId,
  };
}
