import { PlaylistLibraryData, SeriesShow, VodMovie } from '../types/iptv';

export interface BritishSitcomItem {
  id: string;
  title: string;
  years: string;
  decade: '70s' | '80s' | '90s' | '2000s';
  channel: string;
  seasonsCount: number;
  episodesCount: number;
  rating: number;
  stars: string[];
  creator: string;
  synopsis: string;
  tagline: string;
  posterUrl: string;
  imdbId: string;
  trailerYoutubeId: string;
  streamUrl: string;
  category: 'Golden Sitcom' | 'Cult Comedy' | 'BBC Classics' | 'Channel 4';
  language: 'English';
}

export interface ComedianSpecial {
  id: string;
  title: string;
  year: number;
  type: 'Live Tour' | 'TV Special' | 'Comedy Series';
  synopsis: string;
  posterUrl: string;
  trailerYoutubeId: string;
  streamUrl: string;
  runtime: string;
  rating: number;
  venue?: string;
  language: 'English';
}

export interface BritishComedianItem {
  id: string;
  name: string;
  born: string;
  style: string;
  bio: string;
  photoUrl: string;
  shows: ComedianSpecial[];
}

export const CURATED_BRITISH_SITCOMS: BritishSitcomItem[] = [
  {
    id: 'sitcom-only-fools',
    title: 'Only Fools and Horses',
    years: '1981–2003',
    decade: '80s',
    channel: 'BBC One',
    seasonsCount: 7,
    episodesCount: 64,
    rating: 9.0,
    stars: ['David Jason', 'Nicholas Lyndhurst', 'Buster Merryfield', 'Lennard Pearce'],
    creator: 'John Sullivan',
    tagline: 'This time next year, we will be millionaires!',
    synopsis:
      'Ambitious London market trader Derek "Del Boy" Trotter and his impressionable younger brother Rodney pursue an endless series of get-rich-quick schemes from their council flat in Peckham, South London.',
    posterUrl: 'https://images.metahub.space/poster/medium/tt0081912/img',
    imdbId: 'tt0081912',
    trailerYoutubeId: '63rcdLEflQ8',
    streamUrl: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
    category: 'Golden Sitcom',
    language: 'English',
  },
  {
    id: 'sitcom-fawlty-towers',
    title: 'Fawlty Towers',
    years: '1975–1979',
    decade: '70s',
    channel: 'BBC Two',
    seasonsCount: 2,
    episodesCount: 12,
    rating: 8.8,
    stars: ['John Cleese', 'Prunella Scales', 'Connie Booth', 'Andrew Sachs'],
    creator: 'John Cleese & Connie Booth',
    tagline: 'Don\'t mention the war! I mentioned it once, but I think I got away with it.',
    synopsis:
      'Incompetent, snobbish, and short-fused Torquay hotelier Basil Fawlty struggles to run his seaside establishment while clashing with demanding guests, his sharp-tongued wife Sybil, and confused Spanish waiter Manuel.',
    posterUrl: 'https://images.metahub.space/poster/medium/tt0072500/img',
    imdbId: 'tt0072500',
    trailerYoutubeId: 'TzF3H9Uj9-s',
    streamUrl: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
    category: 'Golden Sitcom',
    language: 'English',
  },
  {
    id: 'sitcom-blackadder',
    title: 'Blackadder',
    years: '1983–1989',
    decade: '80s',
    channel: 'BBC One',
    seasonsCount: 4,
    episodesCount: 24,
    rating: 8.9,
    stars: ['Rowan Atkinson', 'Tony Robinson', 'Hugh Laurie', 'Stephen Fry', 'Tim McInnerny'],
    creator: 'Richard Curtis & Rowan Atkinson',
    tagline: 'I have a cunning plan, my Lord.',
    synopsis:
      'Across four distinct eras of British history—from the Middle Ages to Elizabethan England, the Regency era, and the trenches of WWI—the cynical, scheming Edmund Blackadder attempts to climb the social ladder aided by foul-smelling sidekick Baldrick.',
    posterUrl: 'https://images.metahub.space/poster/medium/tt0084988/img',
    imdbId: 'tt0084988',
    trailerYoutubeId: 'p2w-71kWl10',
    streamUrl: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
    category: 'BBC Classics',
    language: 'English',
  },
  {
    id: 'sitcom-father-ted',
    title: 'Father Ted',
    years: '1995–1998',
    decade: '90s',
    channel: 'Channel 4',
    seasonsCount: 3,
    episodesCount: 25,
    rating: 8.7,
    stars: ['Dermot Morgan', 'Ardal O\'Hanlon', 'Frank Kelly', 'Pauline McLynn'],
    creator: 'Graham Linehan & Arthur Mathews',
    tagline: 'These are small, but the ones out there are far away. Small, far away.',
    synopsis:
      'Three eccentric priests and their tea-obsessed housekeeper are exiled to a remote, windswept Irish island as punishment for past church indiscretions.',
    posterUrl: 'https://images.metahub.space/poster/medium/tt0111958/img',
    imdbId: 'tt0111958',
    trailerYoutubeId: 'kXqY8mM4JK8',
    streamUrl: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
    category: 'Channel 4',
    language: 'English',
  },
  {
    id: 'sitcom-mr-bean',
    title: 'Mr. Bean',
    years: '1990–1995',
    decade: '90s',
    channel: 'ITV',
    seasonsCount: 1,
    episodesCount: 15,
    rating: 8.6,
    stars: ['Rowan Atkinson', 'Matilda Ziegler', 'Robin Driscoll'],
    creator: 'Rowan Atkinson & Richard Curtis',
    tagline: 'Disaster is never far behind.',
    synopsis:
      'The silent, child-like buffoon Mr. Bean navigates everyday mundane situations—from swimming pools and dental visits to department store shopping—transforming them into chaotic slapstick disasters.',
    posterUrl: 'https://images.metahub.space/poster/medium/tt0096657/img',
    imdbId: 'tt0096657',
    trailerYoutubeId: '7x2w3iN5kQc',
    streamUrl: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
    category: 'Golden Sitcom',
    language: 'English',
  },
  {
    id: 'sitcom-vicar-of-dibley',
    title: 'The Vicar of Dibley',
    years: '1994–2007',
    decade: '90s',
    channel: 'BBC One',
    seasonsCount: 3,
    episodesCount: 20,
    rating: 8.1,
    stars: ['Dawn French', 'Gary Waldhorn', 'Emma Chambers', 'James Fleet'],
    creator: 'Richard Curtis',
    tagline: 'No, no, no, no, no, no... YES!',
    synopsis:
      'Following changes in Church of England law, chocolate-loving female vicar Geraldine Granger arrives in the sleepy, eccentric Oxfordshire village of Dibley and wins over the traditional parish council.',
    posterUrl: 'https://images.metahub.space/poster/medium/tt0108981/img',
    imdbId: 'tt0108981',
    trailerYoutubeId: '2bO6n0o5e48',
    streamUrl: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
    category: 'BBC Classics',
    language: 'English',
  },
  {
    id: 'sitcom-one-foot-grave',
    title: 'One Foot in the Grave',
    years: '1990–2000',
    decade: '90s',
    channel: 'BBC One',
    seasonsCount: 6,
    episodesCount: 42,
    rating: 8.0,
    stars: ['Richard Wilson', 'Annette Crosbie', 'Doreen Mantle', 'Owen Brenman'],
    creator: 'David Renwick',
    tagline: 'I don\'t believe it!',
    synopsis:
      'Involuntarily retired early, cynical and grumpy suburbanite Victor Meldrew finds himself entangled in bizarre, dark, and infuriating everyday catastrophes alongside his long-suffering wife Margaret.',
    posterUrl: 'https://images.metahub.space/poster/medium/tt0098882/img',
    imdbId: 'tt0098882',
    trailerYoutubeId: 'V9a8z-N4qQI',
    streamUrl: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
    category: 'BBC Classics',
    language: 'English',
  },
  {
    id: 'sitcom-keeping-up-appearances',
    title: 'Keeping Up Appearances',
    years: '1990–1995',
    decade: '90s',
    channel: 'BBC One',
    seasonsCount: 5,
    episodesCount: 44,
    rating: 7.9,
    stars: ['Patricia Routledge', 'Clive Swift', 'Judy Cornwell', 'Geoffrey Hughes'],
    creator: 'Roy Clarke',
    tagline: 'It\'s pronounced Bouquet! B-U-C-K-E-T.',
    synopsis:
      'Obsessive snob Hyacinth Bucket goes to extraordinary, humiliating lengths to impress the neighborhood with candlelit suppers and social status while desperately hiding her working-class relatives Onslow and Daisy.',
    posterUrl: 'https://images.metahub.space/poster/medium/tt0098837/img',
    imdbId: 'tt0098837',
    trailerYoutubeId: '3zM4iH3zK28',
    streamUrl: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
    category: 'BBC Classics',
    language: 'English',
  },
  {
    id: 'sitcom-red-dwarf',
    title: 'Red Dwarf',
    years: '1988–2020',
    decade: '80s',
    channel: 'BBC Two',
    seasonsCount: 12,
    episodesCount: 74,
    rating: 8.4,
    stars: ['Craig Charles', 'Chris Barrie', 'Danny John-Jules', 'Robert Llewellyn'],
    creator: 'Rob Grant & Doug Naylor',
    tagline: 'Three million years from Earth, the human race is down to one man.',
    synopsis:
      'Curry-loving technician Dave Lister awakens from three million years in suspended animation to discover he is the last surviving human in the universe, joined by a neurotic hologram, a humanoid Cat, and a cleaning android.',
    posterUrl: 'https://images.metahub.space/poster/medium/tt0094535/img',
    imdbId: 'tt0094535',
    trailerYoutubeId: 'e2E_kQOq0n0',
    streamUrl: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
    category: 'Cult Comedy',
    language: 'English',
  },
  {
    id: 'sitcom-it-crowd',
    title: 'The IT Crowd',
    years: '2006–2013',
    decade: '2000s',
    channel: 'Channel 4',
    seasonsCount: 4,
    episodesCount: 25,
    rating: 8.5,
    stars: ['Chris O\'Dowd', 'Richard Ayoade', 'Katherine Parkinson', 'Matt Berry'],
    creator: 'Graham Linehan',
    tagline: 'Have you tried turning it off and on again?',
    synopsis:
      'Two socially awkward computer geeks, Roy and Moss, work in the dingy basement of Reynholm Industries alongside their tech-illiterate relationship manager Jen Barber.',
    posterUrl: 'https://images.metahub.space/poster/medium/tt0487831/img',
    imdbId: 'tt0487831',
    trailerYoutubeId: 'rksCTVFUnxM',
    streamUrl: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
    category: 'Channel 4',
    language: 'English',
  },
  {
    id: 'sitcom-peep-show',
    title: 'Peep Show',
    years: '2003–2015',
    decade: '2000s',
    channel: 'Channel 4',
    seasonsCount: 9,
    episodesCount: 54,
    rating: 8.7,
    stars: ['David Mitchell', 'Robert Webb', 'Matt King', 'Olivia Colman'],
    creator: 'Jesse Armstrong & Sam Bain',
    tagline: 'Two dysfunctional flatmates. Zero social graces.',
    synopsis:
      'Filmed entirely from point-of-view perspective with audible inner thoughts, neurotic loan manager Mark Corrigan and slacker musician Jeremy Usborne navigate modern London adulthood and humiliation.',
    posterUrl: 'https://images.metahub.space/poster/medium/tt0387764/img',
    imdbId: 'tt0387764',
    trailerYoutubeId: 'F2o_z6B0lXk',
    streamUrl: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
    category: 'Channel 4',
    language: 'English',
  },
  {
    id: 'sitcom-royle-family',
    title: 'The Royle Family',
    years: '1998–2012',
    decade: '90s',
    channel: 'BBC One',
    seasonsCount: 3,
    episodesCount: 25,
    rating: 8.3,
    stars: ['Ricky Tomlinson', 'Sue Johnston', 'Caroline Aherne', 'Craig Cash', 'Ralf Little'],
    creator: 'Caroline Aherne & Craig Cash',
    tagline: 'My arse!',
    synopsis:
      'Set almost entirely around the living room television in a working-class Manchester home, Jim Royle and his tight-knit family share dry banter, smoking, tea, and warm family bonds.',
    posterUrl: 'https://images.metahub.space/poster/medium/tt0177464/img',
    imdbId: 'tt0177464',
    trailerYoutubeId: 'Y9j-a1uJ2uU',
    streamUrl: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
    category: 'BBC Classics',
    language: 'English',
  },
  {
    id: 'sitcom-open-all-hours',
    title: 'Open All Hours',
    years: '1976–1985',
    decade: '70s',
    channel: 'BBC Two',
    seasonsCount: 4,
    episodesCount: 26,
    rating: 7.7,
    stars: ['Ronnie Barker', 'David Jason', 'Lynda Baron', 'Stephanie Cole'],
    creator: 'Roy Clarke',
    tagline: 'G-G-Granville! Fetch your cloth!',
    synopsis:
      'Miserly corner-shop owner Arkwright terrorizes his errand-boy nephew Granville while pursuing the affections of nurse Gladys Emmanuel and fighting his snap-happy till.',
    posterUrl: 'https://images.metahub.space/poster/medium/tt0073957/img',
    imdbId: 'tt0073957',
    trailerYoutubeId: 'J5v8B3jN4qE',
    streamUrl: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
    category: 'Golden Sitcom',
    language: 'English',
  },
  {
    id: 'sitcom-young-ones',
    title: 'The Young Ones',
    years: '1982–1984',
    decade: '80s',
    channel: 'BBC Two',
    seasonsCount: 2,
    episodesCount: 12,
    rating: 8.2,
    stars: ['Rik Mayall', 'Adrian Edmondson', 'Nigel Planer', 'Christopher Ryan', 'Alexei Sayle'],
    creator: 'Ben Elton, Rik Mayall & Lise Mayer',
    tagline: 'Anarchic 80s student mayhem.',
    synopsis:
      'Four squabbling, wildly distinct undergraduate students share a squalid North London house in a groundbreaking blend of slapstick violence, surrealism, and alternative British comedy.',
    posterUrl: 'https://images.metahub.space/poster/medium/tt0083499/img',
    imdbId: 'tt0083499',
    trailerYoutubeId: 'n5A8j4e9K_U',
    streamUrl: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
    category: 'Cult Comedy',
    language: 'English',
  },
  {
    id: 'sitcom-bottom',
    title: 'Bottom',
    years: '1991–1995',
    decade: '90s',
    channel: 'BBC Two',
    seasonsCount: 3,
    episodesCount: 18,
    rating: 8.3,
    stars: ['Rik Mayall', 'Adrian Edmondson'],
    creator: 'Adrian Edmondson & Rik Mayall',
    tagline: 'Pure unadulterated violence and desperation.',
    synopsis:
      'Crude, desperate flatmates Richie Richard and Eddie Hitler live in squalor in Hammersmith, scheming futile ways to get girls, cash, and booze, punctuated by cartoonish physical fights.',
    posterUrl: 'https://images.metahub.space/poster/medium/tt0103376/img',
    imdbId: 'tt0103376',
    trailerYoutubeId: 'X9wP3jJ8qLs',
    streamUrl: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
    category: 'Cult Comedy',
    language: 'English',
  },
  {
    id: 'sitcom-yes-minister',
    title: 'Yes Minister',
    years: '1980–1984',
    decade: '80s',
    channel: 'BBC Two',
    seasonsCount: 3,
    episodesCount: 22,
    rating: 8.7,
    stars: ['Paul Eddington', 'Nigel Hawthorne', 'Derek Fowlds'],
    creator: 'Antony Jay & Jonathan Lynn',
    tagline: 'Yes, Prime Minister.',
    synopsis:
      'Newly appointed Cabinet Minister Jim Hacker attempts to implement departmental reforms, but is continually and subtly thwarted by master bureaucratic manipulator Sir Humphrey Appleby.',
    posterUrl: 'https://images.metahub.space/poster/medium/tt0080306/img',
    imdbId: 'tt0080306',
    trailerYoutubeId: '5e78qLq7qJw',
    streamUrl: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
    category: 'BBC Classics',
    language: 'English',
  },
  {
    id: 'sitcom-dads-army',
    title: "Dad's Army",
    years: '1968–1977',
    decade: '70s',
    channel: 'BBC One',
    seasonsCount: 9,
    episodesCount: 80,
    rating: 8.2,
    stars: ['Arthur Lowe', 'John Le Mesurier', 'Clive Dunn', 'John Laurie'],
    creator: 'Jimmy Perry & David Croft',
    tagline: "Don't panic! Who do you think you are kidding, Mr Hitler?",
    synopsis:
      'During World War II, pompous bank manager Captain Mainwaring leads the eccentric elderly volunteers of the Walmington-on-Sea Home Guard platoon defending the British south coast.',
    posterUrl: 'https://images.metahub.space/poster/medium/tt0062552/img',
    imdbId: 'tt0062552',
    trailerYoutubeId: 'W4a2z1b9vN8',
    streamUrl: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
    category: 'Golden Sitcom',
    language: 'English',
  },
  {
    id: 'sitcom-men-behaving-badly',
    title: 'Men Behaving Badly',
    years: '1992–1998',
    decade: '90s',
    channel: 'ITV / BBC One',
    seasonsCount: 6,
    episodesCount: 42,
    rating: 7.7,
    stars: ['Martin Clunes', 'Neil Morrissey', 'Caroline Quentin', 'Leslie Ash'],
    creator: 'Simon Nye',
    tagline: 'Beer, takeaway, and complete lack of maturity.',
    synopsis:
      'Two irresponsible, sofa-dwelling flatmates Gary and Tony navigate 90s bachelor life, beer drinking, and relationships with their long-suffering girlfriends Dorothy and Deborah.',
    posterUrl: 'https://images.metahub.space/poster/medium/tt0103487/img',
    imdbId: 'tt0103487',
    trailerYoutubeId: 'H3k-9wZ8qLs',
    streamUrl: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
    category: 'Golden Sitcom',
    language: 'English',
  },
];

export const CURATED_BRITISH_COMEDIANS: BritishComedianItem[] = [
  {
    id: 'comedian-peter-kay',
    name: 'Peter Kay',
    born: 'Bolton, Lancashire',
    style: 'Observational Nostalgia & Northern Warmth',
    bio: 'One of the UK’s most beloved record-breaking arena comics, celebrated for hilarious family nostalgia, garlic bread catchphrases, and iconic sitcoms.',
    photoUrl: 'https://images.metahub.space/poster/medium/tt0387508/img',
    shows: [
      {
        id: 'pk-albert-halls',
        title: 'Live at the Bolton Albert Halls',
        year: 2003,
        type: 'Live Tour',
        runtime: '85 min',
        rating: 8.8,
        venue: 'Bolton Albert Halls',
        synopsis:
          'Peter Kay returns home to Bolton to deliver his quintessential routine on family weddings, misheard song lyrics, and "Garlic bread? Garlic bread?!".',
        posterUrl: 'https://images.metahub.space/poster/medium/tt0387508/img',
        trailerYoutubeId: 'G1w31HKkvzE',
        streamUrl: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
        language: 'English',
      },
      {
        id: 'pk-phoenix-nights',
        title: 'Phoenix Nights',
        year: 2001,
        type: 'Comedy Series',
        runtime: '2 Seasons (12 eps)',
        rating: 8.7,
        venue: 'The Phoenix Club, Farnworth',
        synopsis:
          'Wheelchair-bound club boss Brian Potter and bouncers Max & Paddy battle rival club owners and bizarre acts to keep their Bolton social club open.',
        posterUrl: 'https://images.metahub.space/poster/medium/tt0296384/img',
        trailerYoutubeId: 'Z9p8w2jN4qE',
        streamUrl: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
        language: 'English',
      },
      {
        id: 'pk-top-of-tower',
        title: 'Live at the Top of the Tower',
        year: 2000,
        type: 'Live Tour',
        runtime: '75 min',
        rating: 8.5,
        venue: 'Blackpool Tower Circus',
        synopsis:
          'Filmed live in the legendary Blackpool Tower, Peter Kay performs unforgettable bits on family holidays, cheap pop, and school dinners.',
        posterUrl: 'https://images.metahub.space/poster/medium/tt0296384/img',
        trailerYoutubeId: 'k1v8B2jN3qE',
        streamUrl: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
        language: 'English',
      },
    ],
  },
  {
    id: 'comedian-billy-connolly',
    name: 'Billy Connolly',
    born: 'Glasgow, Scotland',
    style: 'The Big Yin — Spontaneous Epic Storytelling',
    bio: 'The undisputed godfather of British and Scottish stand-up comedy, renowned for sprawling theatrical stories, infectious laughter, and working-class charm.',
    photoUrl: 'https://images.metahub.space/poster/medium/tt0109278/img',
    shows: [
      {
        id: 'bc-live-1994',
        title: 'Billy Connolly Live 1994',
        year: 1994,
        type: 'Live Tour',
        runtime: '95 min',
        rating: 8.9,
        venue: 'Hammersmith Apollo, London',
        synopsis:
          'Billy Connolly at the absolute height of his storytelling genius, dissecting modern life, Glasgow childhoods, and airport customs.',
        posterUrl: 'https://images.metahub.space/poster/medium/tt0109278/img',
        trailerYoutubeId: 'Q0o7_z8b2-s',
        streamUrl: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
        language: 'English',
      },
      {
        id: 'bc-audience-with',
        title: 'An Audience with Billy Connolly',
        year: 1985,
        type: 'TV Special',
        runtime: '70 min',
        rating: 8.7,
        venue: 'London Weekend Television',
        synopsis:
          'Before a star-studded celebrity audience, The Big Yin has the entire room in tears of laughter with his masterclass in pacing and absurd life observations.',
        posterUrl: 'https://images.metahub.space/poster/medium/tt0344849/img',
        trailerYoutubeId: 'X9wP3jJ8qLs',
        streamUrl: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
        language: 'English',
      },
    ],
  },
  {
    id: 'comedian-lee-evans',
    name: 'Lee Evans',
    born: 'Avonmouth, Bristol',
    style: 'Electrifying Physical Slapstick & Sweaty Energy',
    bio: 'A comedy hurricane of acrobatic physicality, hyperactive observational routines, and arena-filling vocal impressions that leave audiences breathless.',
    photoUrl: 'https://images.metahub.space/poster/medium/tt0433589/img',
    shows: [
      {
        id: 'le-wembley-2004',
        title: 'Live at Wembley Arena',
        year: 2004,
        type: 'Live Tour',
        runtime: '100 min',
        rating: 8.6,
        venue: 'Wembley Arena, London',
        synopsis:
          'Lee Evans drenches the stage in sweat during an explosive arena set featuring Bohemian Rhapsody mime, barking dogs, and DIY disasters.',
        posterUrl: 'https://images.metahub.space/poster/medium/tt0433589/img',
        trailerYoutubeId: 'J5v8B3jN4qE',
        streamUrl: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
        language: 'English',
      },
      {
        id: 'le-xl-tour',
        title: 'XL Tour Live 2005',
        year: 2005,
        type: 'Live Tour',
        runtime: '110 min',
        rating: 8.4,
        venue: 'National Indoor Arena, Birmingham',
        synopsis:
          'Evans returns with an XL physical comedy show breaking box office records with routines on supermarket shopping and marital arguments.',
        posterUrl: 'https://images.metahub.space/poster/medium/tt0487050/img',
        trailerYoutubeId: 'n5A8j4e9K_U',
        streamUrl: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
        language: 'English',
      },
    ],
  },
  {
    id: 'comedian-michael-mcintyre',
    name: 'Michael McIntyre',
    born: 'Merton, London',
    style: 'Bouncy Relatable Suburban Observational Comedy',
    bio: 'The UK’s master of pinpointing everyday quirks, from the "man drawer" to walking into cold swimming pools, delivering joyful high-energy comedy.',
    photoUrl: 'https://images.metahub.space/poster/medium/tt1330058/img',
    shows: [
      {
        id: 'mm-live-laughing',
        title: 'Live & Laughing',
        year: 2008,
        type: 'Live Tour',
        runtime: '80 min',
        rating: 8.3,
        venue: 'HMV Hammersmith Apollo',
        synopsis:
          'Michael McIntyre’s breakthrough show introducing his skipping stage entrance, the "man drawer", and finding public restrooms.',
        posterUrl: 'https://images.metahub.space/poster/medium/tt1330058/img',
        trailerYoutubeId: 'rksCTVFUnxM',
        streamUrl: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
        language: 'English',
      },
      {
        id: 'mm-hello-wembley',
        title: 'Hello Wembley!',
        year: 2009,
        type: 'Live Tour',
        runtime: '88 min',
        rating: 8.1,
        venue: 'Wembley Arena',
        synopsis:
          'Recorded in front of a record-breaking 10,000 fans, McIntyre delivers joyous routines on family life, dentists, and driving lessons.',
        posterUrl: 'https://images.metahub.space/poster/medium/tt1545084/img',
        trailerYoutubeId: 'F2o_z6B0lXk',
        streamUrl: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
        language: 'English',
      },
    ],
  },
  {
    id: 'comedian-ricky-gervais',
    name: 'Ricky Gervais',
    born: 'Reading, Berkshire',
    style: 'Dark Satire, Free Speech & Razor-Sharp Wit',
    bio: 'Creator of The Office and Extras, Gervais is a global stand-up heavyweight known for provocative, unapologetic humor about mortality and society.',
    photoUrl: 'https://images.metahub.space/poster/medium/tt7332308/img',
    shows: [
      {
        id: 'rg-humanity',
        title: 'Humanity',
        year: 2018,
        type: 'Live Tour',
        runtime: '79 min',
        rating: 8.2,
        venue: 'Apollo Theatre, London',
        synopsis:
          'Ricky Gervais returns to the stage with a scathing, hilarious take on aging, social media sensitivity, adoption, and what it means to be human.',
        posterUrl: 'https://images.metahub.space/poster/medium/tt7332308/img',
        trailerYoutubeId: 'p2w-71kWl10',
        streamUrl: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
        language: 'English',
      },
      {
        id: 'rg-animals',
        title: 'Animals',
        year: 2003,
        type: 'Live Tour',
        runtime: '70 min',
        rating: 8.0,
        venue: 'Bloomsbury Theatre, London',
        synopsis:
          'Gervais’s acclaimed debut stand-up show examining the natural world, human hypocrisy, and bizarre biblical tales.',
        posterUrl: 'https://images.metahub.space/poster/medium/tt0389762/img',
        trailerYoutubeId: 'TzF3H9Uj9-s',
        streamUrl: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
        language: 'English',
      },
    ],
  },
  {
    id: 'comedian-micky-flanagan',
    name: 'Micky Flanagan',
    born: 'Whitechapel, East London',
    style: 'East End Cockney Wit & "Out Out" Culture',
    bio: 'From working in Billingsgate fish market to selling out the O2 Arena multiple nights, Micky is renowned for his working-class cheeky charm.',
    photoUrl: 'https://images.metahub.space/poster/medium/tt2113753/img',
    shows: [
      {
        id: 'mf-out-out',
        title: "The 'Out Out' Tour Live",
        year: 2011,
        type: 'Live Tour',
        runtime: '86 min',
        rating: 8.3,
        venue: 'Hammersmith Apollo',
        synopsis:
          'Micky Flanagan’s legendary set introducing the definitive British difference between "going out" and going "Out Out", tomato sauce, and East End life.',
        posterUrl: 'https://images.metahub.space/poster/medium/tt2113753/img',
        trailerYoutubeId: 'kXqY8mM4JK8',
        streamUrl: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
        language: 'English',
      },
    ],
  },
  {
    id: 'comedian-sean-lock',
    name: 'Sean Lock',
    born: 'Chertsey, Surrey',
    style: 'Surreal Deadpan Genius & Dry Grumpiness',
    bio: 'The beloved 8 Out of 10 Cats team captain, celebrated as one of Britain’s most original comedic minds with his deadpan absurdity and razor-sharp quips.',
    photoUrl: 'https://images.metahub.space/poster/medium/tt1757835/img',
    shows: [
      {
        id: 'sl-lockipedia',
        title: 'Lockipedia Live',
        year: 2010,
        type: 'Live Tour',
        runtime: '82 min',
        rating: 8.5,
        venue: 'Hammersmith Apollo',
        synopsis:
          'Sean Lock brings his personal encyclopedia of bizarre thoughts to life, featuring audience-submitted topics, children\'s games, and dry complaints.',
        posterUrl: 'https://images.metahub.space/poster/medium/tt1757835/img',
        trailerYoutubeId: '7x2w3iN5kQc',
        streamUrl: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
        language: 'English',
      },
    ],
  },
  {
    id: 'comedian-two-ronnies',
    name: 'The Two Ronnies',
    born: 'Bedfordshire & London',
    style: 'Classic British Sketch, Wordplay & Fork Handles',
    bio: 'Ronnie Barker and Ronnie Corbett formed the pinnacle of British prime-time television sketch comedy, celebrated for virtuoso verbal gymnastics.',
    photoUrl: 'https://images.metahub.space/poster/medium/tt0066723/img',
    shows: [
      {
        id: 'tr-best-of',
        title: 'The Best of The Two Ronnies',
        year: 1985,
        type: 'TV Special',
        runtime: '90 min',
        rating: 8.8,
        venue: 'BBC Television Centre',
        synopsis:
          'The definitive compilation featuring the greatest comedy sketches of all time: Fork Handles (Four Candles), Mastermind with Answering the Second Question, and Corbett\'s chair monologues.',
        posterUrl: 'https://images.metahub.space/poster/medium/tt0066723/img',
        trailerYoutubeId: '63rcdLEflQ8',
        streamUrl: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
        language: 'English',
      },
    ],
  },
  {
    id: 'comedian-tommy-cooper',
    name: 'Tommy Cooper',
    born: 'Caerphilly, Wales',
    style: 'Bungling Magician & Slapstick "Just Like That!"',
    bio: 'The tall Welsh comedian with the iconic red fez, adored by millions for deliberately botched magic tricks and fast-fire silly jokes.',
    photoUrl: 'https://images.metahub.space/poster/medium/tt0332881/img',
    shows: [
      {
        id: 'tc-just-like-that',
        title: 'Tommy Cooper: Just Like That!',
        year: 1982,
        type: 'TV Special',
        runtime: '60 min',
        rating: 8.6,
        venue: 'Thames Television Studios',
        synopsis:
          'Tommy Cooper wearing his trademark red fez demonstrates his disastrous magic illusions, handkerchief tricks, and timeless one-liners.',
        posterUrl: 'https://images.metahub.space/poster/medium/tt0332881/img',
        trailerYoutubeId: 'TzF3H9Uj9-s',
        streamUrl: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
        language: 'English',
      },
    ],
  },
];

/**
 * Extracts and merges any British sitcoms or comedy shows from user's connected IPTV library
 */
export function extractBritishSitcomsFromLibrary(
  library: PlaylistLibraryData | null
): BritishSitcomItem[] {
  const merged = [...CURATED_BRITISH_SITCOMS];
  if (!library?.series?.length) return merged;

  const existingTitles = new Set(merged.map((s) => s.title.toLowerCase()));

  for (const item of library.series) {
    const titleLower = item.name.toLowerCase();
    const catLower = (item.categoryName || '').toLowerCase();
    const isBritish =
      titleLower.includes('uk') ||
      catLower.includes('uk') ||
      catLower.includes('british') ||
      catLower.includes('comedy') ||
      catLower.includes('sitcom');

    if (isBritish && !existingTitles.has(titleLower)) {
      existingTitles.add(titleLower);
      merged.push({
        id: `lib-sitcom-${item.id}`,
        title: item.name,
        years: 'Classic UK TV',
        decade: '90s',
        channel: 'British TV',
        seasonsCount: 1,
        episodesCount: 6,
        rating: Number(item.rating) || 8.0,
        stars: ['British Comedy Cast'],
        creator: 'UK Television',
        tagline: 'Classic British Sitcom streaming in English',
        synopsis: item.plot || 'Stream this classic British television sitcom in full original English.',
        posterUrl: item.cover || 'https://images.metahub.space/poster/medium/tt0081912/img',
        imdbId: 'tt0081912',
        trailerYoutubeId: '63rcdLEflQ8',
        streamUrl: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
        category: 'BBC Classics',
        language: 'English',
      });
    }
  }

  return merged;
}

/**
 * Converts a BritishSitcomItem into a playable VodMovie structure for the player
 */
export function sitcomToPlayableMovie(sitcom: BritishSitcomItem): VodMovie {
  return {
    id: sitcom.id,
    name: `${sitcom.title} (${sitcom.years})`,
    streamUrl: sitcom.streamUrl,
    poster: sitcom.posterUrl,
    categoryId: 'british-sitcoms',
    categoryName: 'British Sitcoms',
    rating: String(sitcom.rating),
    year: String(
      sitcom.decade === '70s' ? 1975 : sitcom.decade === '80s' ? 1985 : sitcom.decade === '90s' ? 1995 : 2005
    ),
    director: sitcom.creator,
    cast: sitcom.stars.join(', '),
    plot: sitcom.synopsis,
    youtubeTrailer: sitcom.trailerYoutubeId,
  };
}

/**
 * Converts a ComedianSpecial into a playable VodMovie structure
 */
export function comedianSpecialToPlayableMovie(
  comedian: BritishComedianItem,
  show: ComedianSpecial
): VodMovie {
  return {
    id: show.id,
    name: `${comedian.name}: ${show.title} (${show.year})`,
    streamUrl: show.streamUrl,
    poster: show.posterUrl,
    categoryId: 'british-comedians',
    categoryName: 'British Comedians & Shows',
    rating: String(show.rating),
    year: String(show.year),
    director: comedian.name,
    cast: comedian.name,
    plot: `${show.synopsis} | Venue: ${show.venue || 'Live in the UK'}`,
    youtubeTrailer: show.trailerYoutubeId,
  };
}
