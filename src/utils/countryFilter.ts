export interface CountryOption {
  code: string;
  name: string;
  codes: string[];
  names: string[];
  broadcasters?: string[];
}

export const POPULAR_COUNTRIES: CountryOption[] = [
  {
    code: 'GB',
    name: 'United Kingdom (UK)',
    codes: ['uk', 'gb', 'gbr'],
    names: ['united kingdom', 'britain', 'british', 'england', 'scotland', 'wales'],
    broadcasters: [
      'bbc',
      'itv',
      'channel 4',
      'channel 5',
      'film4',
      'more4',
      'e4',
      'dave',
      'sky uk',
      'sky cinema',
      'sky sports',
      'tnt sports',
      'bt sport',
      'premier sports',
      'racing tv',
      'at the races',
      'talking pictures',
      'great! movies',
      'great movies',
      'mutv',
      'lfc tv',
      'chelsea tv',
    ],
  },
  {
    code: 'US',
    name: 'United States (US)',
    codes: ['us', 'usa'],
    names: ['united states', 'america', 'american'],
    broadcasters: [
      'hbo',
      'cinemax',
      'showtime',
      'starz',
      'amc',
      'tcm',
      'mgm+',
      'epix',
      'fxm',
      'hallmark',
      'lifetime',
      'paramount',
      'sundance',
      'espn',
      'fox sports',
      'fs1',
      'fs2',
      'nbc',
      'cbs',
      'abc',
      'cnn',
      'msnbc',
      'nfl network',
      'nfl redzone',
      'nba tv',
      'mlb network',
      'nhl network',
      'bally sports',
      'nesn',
      'yes network',
      'msg',
      'sec network',
      'acc network',
      'big ten',
      'tennis channel',
      'golf channel',
    ],
  },
  {
    code: 'CA',
    name: 'Canada (CA)',
    codes: ['ca', 'can'],
    names: ['canada', 'canadian'],
    broadcasters: ['tsn', 'sportsnet', 'cbc', 'ctv', 'crave', 'tva sports', 'rds'],
  },
  {
    code: 'IE',
    name: 'Ireland (IE)',
    codes: ['ie', 'irl'],
    names: ['ireland', 'irish'],
    broadcasters: ['rte', 'tg4', 'virgin media'],
  },
  {
    code: 'AU',
    name: 'Australia (AU)',
    codes: ['au', 'aus'],
    names: ['australia', 'australian'],
    broadcasters: ['foxtel', 'kayo', 'stan', 'optus sport'],
  },
  {
    code: 'ES',
    name: 'Spain (ES)',
    codes: ['es', 'esp'],
    names: ['spain', 'spanish', 'españa', 'espanol', 'español'],
    broadcasters: ['movistar', 'dazn es', 'laliga tv', 'telecinco', 'antena 3', 'tve'],
  },
  {
    code: 'FR',
    name: 'France (FR)',
    codes: ['fr', 'fra', 'fre'],
    names: ['france', 'french', 'français', 'francais'],
    broadcasters: ['canal+', 'tf1', 'rmc sport', 'bein france', 'm6', 'france 2'],
  },
  {
    code: 'DE',
    name: 'Germany (DE)',
    codes: ['de', 'deu', 'ger'],
    names: ['germany', 'german', 'deutschland', 'deutsch'],
    broadcasters: ['zdf', 'ard', 'rtl', 'pro7', 'sat.1', 'sky de', 'bundesliga', 'magenta'],
  },
  {
    code: 'IT',
    name: 'Italy (IT)',
    codes: ['it', 'ita'],
    names: ['italy', 'italian', 'italia', 'italiano'],
    broadcasters: ['rai', 'mediaset', 'sky it', 'canale 5', 'dazn it'],
  },
  {
    code: 'PT',
    name: 'Portugal (PT)',
    codes: ['pt', 'prt', 'por'],
    names: ['portugal', 'portuguese', 'português'],
    broadcasters: ['sport tv', 'eleven pt', 'rtp', 'sic', 'tvi', 'benfica tv'],
  },
  {
    code: 'BR',
    name: 'Brazil (BR)',
    codes: ['br', 'bra'],
    names: ['brazil', 'brasil', 'brazilian'],
    broadcasters: ['globo', 'sportv', 'premiere', 'band', 'sbt', 'record tv'],
  },
  {
    code: 'NL',
    name: 'Netherlands (NL)',
    codes: ['nl', 'nld', 'ned'],
    names: ['netherlands', 'holland', 'dutch', 'nederland'],
    broadcasters: ['ziggo', 'npo', 'sbs6', 'veronica'],
  },
  {
    code: 'PL',
    name: 'Poland (PL)',
    codes: ['pl', 'pol'],
    names: ['poland', 'polish', 'polska', 'polski'],
    broadcasters: ['tvp', 'polsat', 'tvn', 'eleven sports pl'],
  },
  {
    code: 'TR',
    name: 'Turkey (TR)',
    codes: ['tr', 'tur'],
    names: ['turkey', 'turkish', 'türkiye', 'türkçe', 'turkce'],
    broadcasters: ['trt', 'bein turkey', 'show tv', 'atv', 's sport'],
  },
  {
    code: 'IN',
    name: 'India (IN)',
    codes: ['in', 'ind'],
    names: ['india', 'indian', 'hindi', 'bollywood', 'punjabi', 'tamil', 'telugu'],
    broadcasters: ['star plus', 'star sports', 'sony ten', 'sony six', 'colors', 'zee tv'],
  },
  {
    code: 'AE',
    name: 'UAE (AE)',
    codes: ['ae', 'uae'],
    names: ['united arab emirates', 'uae', 'emirates', 'dubai', 'abu dhabi'],
    broadcasters: ['abu dhabi sports', 'dubai sports', 'osn', 'mbc'],
  },
];

const RAW_WORLD_COUNTRIES: Array<[string, string, string[]?]> = [
  ['AF', 'Afghanistan', ['afg', 'afghan']],
  ['AL', 'Albania', ['alb', 'albanian', 'shqip']],
  ['DZ', 'Algeria', ['dza', 'alg', 'algerian']],
  ['AD', 'Andorra', ['and']],
  ['AO', 'Angola', ['ago', 'angolan']],
  ['AG', 'Antigua and Barbuda', ['atg']],
  ['AR', 'Argentina', ['arg', 'argentine', 'argentinian', 'tyc sports']],
  ['AM', 'Armenia', ['arm', 'armenian']],
  ['AW', 'Aruba', ['abw']],
  ['AU', 'Australia', ['aus', 'australian']],
  ['AT', 'Austria', ['aut', 'austrian', 'österreich', 'orf', 'servustv']],
  ['AZ', 'Azerbaijan', ['aze', 'azeri']],
  ['BS', 'Bahamas', ['bhs']],
  ['BH', 'Bahrain', ['bhr']],
  ['BD', 'Bangladesh', ['bgd', 'bangla', 'bengali']],
  ['BB', 'Barbados', ['brb']],
  ['BY', 'Belarus', ['blr', 'belarusian']],
  ['BE', 'Belgium', ['bel', 'belgian', 'belgië', 'belgique', 'vrt', 'rtbf']],
  ['BZ', 'Belize', ['blz']],
  ['BJ', 'Benin', ['ben']],
  ['BT', 'Bhutan', ['btn']],
  ['BO', 'Bolivia', ['bol', 'bolivian']],
  ['BA', 'Bosnia and Herzegovina', ['bih', 'bosnia', 'bosnian']],
  ['BW', 'Botswana', ['bwa']],
  ['BR', 'Brazil', ['bra', 'brasil', 'brazilian']],
  ['BN', 'Brunei', ['brn']],
  ['BG', 'Bulgaria', ['bgr', 'bulgarian', 'bnt', 'diema']],
  ['BF', 'Burkina Faso', ['bfa']],
  ['BI', 'Burundi', ['bdi']],
  ['KH', 'Cambodia', ['khm', 'cambodian']],
  ['CM', 'Cameroon', ['cmr', 'cameroonian']],
  ['CA', 'Canada', ['can', 'canadian']],
  ['CV', 'Cape Verde', ['cpv', 'cabo verde']],
  ['CF', 'Central African Republic', ['caf']],
  ['TD', 'Chad', ['tcd']],
  ['CL', 'Chile', ['chl', 'chilean', 'tnt sports cl']],
  ['CN', 'China', ['chn', 'chinese', 'cctv']],
  ['CO', 'Colombia', ['col', 'colombian', 'win sports', 'caracol']],
  ['KM', 'Comoros', ['com']],
  ['CG', 'Congo', ['cog', 'congo-brazzaville']],
  ['CD', 'Congo (DRC)', ['cod', 'dr congo']],
  ['CR', 'Costa Rica', ['cri', 'teletica']],
  ['CI', 'Ivory Coast', ['civ', "cote d'ivoire", "côte d'ivoire"]],
  ['HR', 'Croatia', ['hrv', 'croatian', 'hrvatska', 'hrt', 'arena sport hr']],
  ['CU', 'Cuba', ['cub', 'cuban']],
  ['CY', 'Cyprus', ['cyp', 'cypriot', 'cytavision']],
  ['CZ', 'Czech Republic', ['cze', 'czechia', 'czech', 'česko', 'nova sport']],
  ['DK', 'Denmark', ['dnk', 'den', 'danish', 'danmark', 'tv2 dk']],
  ['DJ', 'Djibouti', ['dji']],
  ['DM', 'Dominica', ['dma']],
  ['DO', 'Dominican Republic', ['dom', 'dominican']],
  ['EC', 'Ecuador', ['ecu', 'ecuadorian']],
  ['EG', 'Egypt', ['egy', 'egyptian', 'on time sports', 'nile']],
  ['SV', 'El Salvador', ['slv']],
  ['GQ', 'Equatorial Guinea', ['gnq']],
  ['ER', 'Eritrea', ['eri']],
  ['EE', 'Estonia', ['est', 'estonian', 'eesti']],
  ['SZ', 'Eswatini', ['swz', 'swaziland']],
  ['ET', 'Ethiopia', ['eth', 'ethiopian']],
  ['FJ', 'Fiji', ['fji']],
  ['FI', 'Finland', ['fin', 'finnish', 'suomi', 'yle', 'mtv3']],
  ['FR', 'France', ['fra', 'fre', 'french', 'français']],
  ['GA', 'Gabon', ['gab']],
  ['GM', 'Gambia', ['gmb']],
  ['GE', 'Georgia', ['geo', 'georgian']],
  ['DE', 'Germany', ['deu', 'ger', 'german', 'deutschland']],
  ['GH', 'Ghana', ['gha', 'ghanaian']],
  ['GR', 'Greece', ['grc', 'gre', 'greek', 'hellas', 'cosmote', 'nova sports gr']],
  ['GD', 'Grenada', ['grd']],
  ['GT', 'Guatemala', ['gtm', 'guatemalan']],
  ['GN', 'Guinea', ['gin']],
  ['GW', 'Guinea-Bissau', ['gnb']],
  ['GY', 'Guyana', ['guy']],
  ['HT', 'Haiti', ['hti', 'haitian']],
  ['HN', 'Honduras', ['hnd', 'honduran']],
  ['HK', 'Hong Kong', ['hkg', 'tvb', 'now tv']],
  ['HU', 'Hungary', ['hun', 'hungarian', 'magyar', 'm4 sport']],
  ['IS', 'Iceland', ['isl', 'icelandic', 'ruv']],
  ['IN', 'India', ['ind', 'indian', 'hindi']],
  ['ID', 'Indonesia', ['idn', 'indonesian', 'rcti', 'sctv']],
  ['IR', 'Iran', ['irn', 'iranian', 'persian', 'farsi', 'irib']],
  ['IQ', 'Iraq', ['irq', 'iraqi']],
  ['IE', 'Ireland', ['irl', 'irish']],
  ['IL', 'Israel', ['isr', 'israeli', 'hebrew', 'yes', 'hot']],
  ['IT', 'Italy', ['ita', 'italian', 'italia']],
  ['JM', 'Jamaica', ['jam', 'jamaican']],
  ['JP', 'Japan', ['jpn', 'japanese', 'nhk', 'fuji tv', 'wowow']],
  ['JO', 'Jordan', ['jor', 'jordanian']],
  ['KZ', 'Kazakhstan', ['kaz', 'kazakh']],
  ['KE', 'Kenya', ['ken', 'kenyan']],
  ['KI', 'Kiribati', ['kir']],
  ['XK', 'Kosovo', ['kos', 'kosovar', 'rtk']],
  ['KW', 'Kuwait', ['kwt', 'kuwaiti']],
  ['KG', 'Kyrgyzstan', ['kgz']],
  ['LA', 'Laos', ['lao']],
  ['LV', 'Latvia', ['lva', 'latvian', 'latvija']],
  ['LB', 'Lebanon', ['lbn', 'lebanese', 'lbc', 'mtv lebanon']],
  ['LS', 'Lesotho', ['lso']],
  ['LR', 'Liberia', ['lbr']],
  ['LY', 'Libya', ['lby', 'libyan']],
  ['LI', 'Liechtenstein', ['lie']],
  ['LT', 'Lithuania', ['ltu', 'lithuanian', 'lietuva', 'lrt']],
  ['LU', 'Luxembourg', ['lux', 'rtl letzebuerg']],
  ['MG', 'Madagascar', ['mdg']],
  ['MW', 'Malawi', ['mwi']],
  ['MY', 'Malaysia', ['mys', 'malay', 'malaysian', 'astro']],
  ['MV', 'Maldives', ['mdv']],
  ['ML', 'Mali', ['mli']],
  ['MT', 'Malta', ['mlt', 'maltese']],
  ['MH', 'Marshall Islands', ['mhl']],
  ['MR', 'Mauritania', ['mrt']],
  ['MU', 'Mauritius', ['mus']],
  ['MX', 'Mexico', ['mex', 'mexican', 'méxico', 'televisa', 'tv azteca', 'tudn']],
  ['FM', 'Micronesia', ['fsm']],
  ['MD', 'Moldova', ['mda', 'moldovan']],
  ['MC', 'Monaco', ['mco']],
  ['MN', 'Mongolia', ['mng', 'mongolian']],
  ['ME', 'Montenegro', ['mne', 'montenegrin']],
  ['MA', 'Morocco', ['mar', 'moroccan', 'maroc', 'arryadia', '2m']],
  ['MZ', 'Mozambique', ['moz']],
  ['MM', 'Myanmar', ['mmr', 'burma']],
  ['NA', 'Namibia', ['nam']],
  ['NR', 'Nauru', ['nru']],
  ['NP', 'Nepal', ['npl', 'nepali']],
  ['NL', 'Netherlands', ['nld', 'ned', 'dutch', 'nederland']],
  ['NZ', 'New Zealand', ['nzl', 'nz', 'tvnz']],
  ['NI', 'Nicaragua', ['nic']],
  ['NE', 'Niger', ['ner']],
  ['NG', 'Nigeria', ['nga', 'nigerian', 'nta', 'channels tv']],
  ['KP', 'North Korea', ['prk']],
  ['MK', 'North Macedonia', ['mkd', 'macedonia', 'macedonian']],
  ['NO', 'Norway', ['nor', 'norwegian', 'norge', 'nrk', 'viaplay no']],
  ['OM', 'Oman', ['omn', 'omani']],
  ['PK', 'Pakistan', ['pak', 'pakistani', 'ptv', 'ary', 'geo news', 'ten sports pk']],
  ['PW', 'Palau', ['plw']],
  ['PS', 'Palestine', ['pse', 'palestinian']],
  ['PA', 'Panama', ['pan', 'panamanian']],
  ['PG', 'Papua New Guinea', ['png']],
  ['PY', 'Paraguay', ['pry', 'paraguayan']],
  ['PE', 'Peru', ['per', 'peruvian', 'perú', 'america tv']],
  ['PH', 'Philippines', ['phl', 'phil', 'filipino', 'pinoy', 'gma', 'abs-cbn']],
  ['PL', 'Poland', ['pol', 'polish', 'polska']],
  ['PRT', 'Portugal', ['pt', 'por', 'portuguese']],
  ['PR', 'Puerto Rico', ['pri']],
  ['QA', 'Qatar', ['qat', 'qatari', 'alkass', 'bein']],
  ['RO', 'Romania', ['rou', 'rom', 'romanian', 'romania', 'digi sport', 'pro tv']],
  ['RU', 'Russia', ['rus', 'russian', 'match tv', 'perviy']],
  ['RW', 'Rwanda', ['rwa']],
  ['KN', 'Saint Kitts and Nevis', ['kna']],
  ['LC', 'Saint Lucia', ['lca']],
  ['VC', 'Saint Vincent and the Grenadines', ['vct']],
  ['WS', 'Samoa', ['wsm']],
  ['SM', 'San Marino', ['smr']],
  ['ST', 'Sao Tome and Principe', ['stp']],
  ['SA', 'Saudi Arabia', ['sau', 'ksa', 'saudi', 'ssc', 'mbc', 'rotana']],
  ['SN', 'Senegal', ['sen', 'senegalese']],
  ['RS', 'Serbia', ['srb', 'serbian', 'srbija', 'rts', 'arena sport']],
  ['SC', 'Seychelles', ['syc']],
  ['SL', 'Sierra Leone', ['sle']],
  ['SG', 'Singapore', ['sgp', 'singaporean', 'mediacorp']],
  ['SK', 'Slovakia', ['svk', 'slovak', 'slovensko', 'markiza']],
  ['SI', 'Slovenia', ['svn', 'slovenian', 'slovenija', 'rtv slo']],
  ['SB', 'Solomon Islands', ['slb']],
  ['SO', 'Somalia', ['som', 'somali']],
  ['ZA', 'South Africa', ['zaf', 'south african', 'supersport', 'sabc']],
  ['KR', 'South Korea', ['kor', 'korea', 'korean', 'kbs', 'sbs', 'mbc kr']],
  ['SS', 'South Sudan', ['ssd']],
  ['ES', 'Spain', ['esp', 'spanish', 'españa']],
  ['LK', 'Sri Lanka', ['lka', 'sri lankan']],
  ['SD', 'Sudan', ['sdn', 'sudanese']],
  ['SR', 'Suriname', ['sur']],
  ['SE', 'Sweden', ['swe', 'swedish', 'sverige', 'svt', 'tv4 se']],
  ['CH', 'Switzerland', ['che', 'sui', 'swiss', 'schweiz', 'suisse', 'srf', 'rts']],
  ['SY', 'Syria', ['syr', 'syrian']],
  ['TW', 'Taiwan', ['twn', 'taiwanese']],
  ['TJ', 'Tajikistan', ['tjk']],
  ['TZ', 'Tanzania', ['tza', 'tanzanian']],
  ['TH', 'Thailand', ['tha', 'thai']],
  ['TL', 'Timor-Leste', ['tls']],
  ['TG', 'Togo', ['tgo']],
  ['TO', 'Tonga', ['ton']],
  ['TT', 'Trinidad and Tobago', ['tto']],
  ['TN', 'Tunisia', ['tun', 'tunisian', 'wataniya']],
  ['TR', 'Turkey', ['tur', 'turkish', 'türkiye']],
  ['TM', 'Turkmenistan', ['tkm']],
  ['TV', 'Tuvalu', ['tuv']],
  ['AE', 'United Arab Emirates (UAE)', ['uae', 'emirates']],
  ['UG', 'Uganda', ['uga', 'ugandan']],
  ['UA', 'Ukraine', ['ukr', 'ukrainian', 'setanta ua']],
  ['GB', 'United Kingdom (UK)', ['uk', 'gbr']],
  ['US', 'United States (US)', ['usa']],
  ['UY', 'Uruguay', ['ury', 'uruguayan', 'vtv']],
  ['UZ', 'Uzbekistan', ['uzb', 'uzbek']],
  ['VU', 'Vanuatu', ['vut']],
  ['VA', 'Vatican City', ['vat']],
  ['VE', 'Venezuela', ['ven', 'venezuelan', 'venevision']],
  ['VN', 'Vietnam', ['vnm', 'vn', 'vietnamese', 'vtv vn']],
  ['YE', 'Yemen', ['yem', 'yemeni']],
  ['ZM', 'Zambia', ['zmb', 'zambian']],
  ['ZW', 'Zimbabwe', ['zwe', 'zimbabwean']],
];

const POPULAR_BY_CODE = new Map(POPULAR_COUNTRIES.map((c) => [c.code, c]));

export const ALL_WORLD_COUNTRIES: CountryOption[] = RAW_WORLD_COUNTRIES.map(
  ([rawCode, name, extraAliases = []]) => {
    const code = rawCode === 'PRT' ? 'PT' : rawCode;
    const popular = POPULAR_BY_CODE.get(code);
    if (popular) {
      return {
        ...popular,
        name: popular.name,
      };
    }
    const lowerCode = code.toLowerCase();
    const codes = Array.from(
      new Set([
        lowerCode,
        ...extraAliases.filter((a) => a.length <= 3 && /^[a-z]+$/i.test(a)),
      ])
    );
    const names = Array.from(
      new Set([
        name.toLowerCase(),
        ...extraAliases.filter((a) => a.length > 3 || a.includes(' ')),
      ])
    );
    return { code, name, codes, names };
  }
).sort((a, b) => a.name.localeCompare(b.name));

const COUNTRY_LOOKUP = new Map<string, CountryOption>();
for (const c of POPULAR_COUNTRIES) COUNTRY_LOOKUP.set(c.code, c);
for (const c of ALL_WORLD_COUNTRIES) {
  if (!COUNTRY_LOOKUP.has(c.code)) COUNTRY_LOOKUP.set(c.code, c);
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function matchesCodeToken(rawText: string, code: string): boolean {
  const esc = escapeRegex(code);
  // 1) Explicit country delimiter tags (case-insensitive): "uk:", "uk |", "[uk]", "(uk)", "|uk|", "uk -", etc.
  const delimitedStart = new RegExp(
    `^(?:\\[|\\()?${esc}(?:\\]|\\))?\\s*(?:[:|/\\-]|\\s+(?:-|–|\\||:))`,
    'i'
  );
  if (delimitedStart.test(rawText.trim())) return true;

  const bracketedOrPiped = new RegExp(
    `(?:\\[|\\(|\\|)\\s*${esc}\\s*(?:\\]|\\)|\\|)|\\b${esc}\\s*[:|]`,
    'i'
  );
  if (bracketedOrPiped.test(rawText)) return true;

  // 2) For 2-letter codes, require UPPERCASE bounded token to avoid false matches like "in", "at", "is", "it", "us", "no", "my", "do"
  if (code.length <= 2) {
    const upperToken = new RegExp(
      `(?:^|[\\s|:/\\[\\]()_.-])${esc.toUpperCase()}(?:$|[\\s|:/\\[\\]()_.-])`
    );
    return upperToken.test(rawText);
  }

  // 3) 3-letter ISO codes like USA, GBR, CAN, AUS, BRA, FRA, ESP, DEU, ITA, MEX
  const wordToken = new RegExp(
    `(?:^|[\\s|:/\\[\\]()_.-])${esc}(?:$|[\\s|:/\\[\\]()_.-])`,
    'i'
  );
  return wordToken.test(rawText);
}

function matchesPhrase(rawText: string, phrase: string): boolean {
  const esc = escapeRegex(phrase);
  const rx = new RegExp(`(?:^|[\\s|:/\\[\\]()_.-])${esc}(?:$|[\\s|:/\\[\\]()_.-])`, 'i');
  return rx.test(rawText);
}

export function matchesSingleCountry(
  countryCode: string,
  categoryName?: string,
  itemName?: string
): boolean {
  const combined = `${categoryName || ''} | ${itemName || ''}`.trim();
  if (!combined) return false;

  const option = COUNTRY_LOOKUP.get(countryCode);
  const codes = option?.codes || [countryCode.toLowerCase()];
  const names = option?.names || [];
  const broadcasters = option?.broadcasters || [];

  for (const code of codes) {
    if (matchesCodeToken(categoryName || '', code) || matchesCodeToken(itemName || '', code)) {
      return true;
    }
  }

  for (const name of names) {
    if (matchesPhrase(combined, name)) return true;
  }

  for (const station of broadcasters) {
    if (matchesPhrase(combined, station)) return true;
  }

  return false;
}

export function matchesCountryFilter(
  countryCode: string,
  categoryName?: string,
  itemName?: string
): boolean {
  if (!countryCode || countryCode === 'all') return true;
  if (countryCode === 'uk-us') {
    return (
      isUkOrUsBroadcast(categoryName, itemName)
    );
  }
  return matchesSingleCountry(countryCode, categoryName, itemName);
}

// Foreign prefixes that would disqualify generic broadcaster names like "Sky Cinema IT" or "Sky Sport DE" from UK/US
const EXPLICIT_NON_UK_US_CODES = [
  'de', 'deu', 'ger',
  'it', 'ita',
  'fr', 'fra', 'fre',
  'es', 'esp', 'latam', 'mx', 'mex', 'ar', 'arg', 'co', 'col', 'cl', 'chl',
  'pt', 'prt', 'br', 'bra',
  'nl', 'nld', 'be', 'bel',
  'pl', 'pol', 'tr', 'tur',
  'ru', 'rus', 'ua', 'ukr',
  'ro', 'rou', 'gr', 'grc', 'bg', 'bgr', 'hu', 'hun', 'cz', 'cze', 'sk', 'svk', 'hr', 'hrv', 'rs', 'srb', 'al', 'alb',
  'se', 'swe', 'no', 'nor', 'dk', 'dnk', 'fi', 'fin',
  'in', 'ind', 'pk', 'pak', 'ae', 'uae', 'sa', 'sau', 'eg', 'egy', 'ma', 'mar',
  'au', 'aus', 'nz', 'nzl', 'ca', 'can', 'jp', 'jpn', 'kr', 'kor', 'cn', 'chn',
];

const EXPLICIT_NON_UK_US_NAMES = [
  'germany', 'german', 'deutschland', 'bundesliga',
  'italy', 'italian', 'italia', 'calcio',
  'france', 'french', 'français',
  'spain', 'spanish', 'españa', 'latino',
  'portugal', 'portuguese', 'brazil', 'brasil',
  'netherlands', 'dutch', 'poland', 'polish',
  'turkey', 'turkish', 'türkiye', 'russia', 'russian',
  'arabic', 'india', 'indian', 'canada', 'canadian', 'australia', 'australian',
];

export function isUkOrUsBroadcast(categoryName?: string, itemName?: string): boolean {
  const cat = categoryName || '';
  const name = itemName || '';
  const combined = `${cat} | ${name}`;

  const explicitUkTag =
    matchesCodeToken(cat, 'uk') ||
    matchesCodeToken(cat, 'gb') ||
    matchesCodeToken(name, 'uk') ||
    matchesCodeToken(name, 'gb') ||
    matchesPhrase(combined, 'united kingdom') ||
    matchesPhrase(combined, 'britain') ||
    matchesPhrase(combined, 'british') ||
    matchesPhrase(combined, 'sky uk');

  const explicitUsTag =
    matchesCodeToken(cat, 'us') ||
    matchesCodeToken(cat, 'usa') ||
    matchesCodeToken(name, 'us') ||
    matchesCodeToken(name, 'usa') ||
    matchesPhrase(combined, 'united states');

  if (explicitUkTag || explicitUsTag) return true;

  // Reject channels explicitly marked for another country (e.g., "DE | Sky Cinema", "IT: Sky Sport")
  for (const code of EXPLICIT_NON_UK_US_CODES) {
    if (matchesCodeToken(cat, code) || matchesCodeToken(name, code)) {
      return false;
    }
  }
  for (const foreignName of EXPLICIT_NON_UK_US_NAMES) {
    if (matchesPhrase(combined, foreignName)) {
      return false;
    }
  }

  return (
    matchesSingleCountry('GB', cat, name) || matchesSingleCountry('US', cat, name)
  );
}

const MOVIE_CHANNEL_PATTERN =
  /(?:^|[\s|:/[\]()_.-])(movies?|cinema|films?|film4|sky\s*cinema|hbo|cinemax|showtime|starz|tcm|turner\s*classic|amc|mgm\+?|epix|fxm|hallmark|lifetime\s*movie|lmn|sundance|ifc|paramount\s*movie|sony\s*movies|legend|talking\s*pictures|great!?\s*movies|box\s*office|premiere|thriller|horror|sci-?fi|syfy|action|comedy|drama|family|romance|24\/7\s*movies|open\s*cinema)(?:$|[\s|:/[\]()_.-])/i;

const MOVIE_EXCLUDE_PATTERN =
  /(?:^|[\s|:/[\]()_.-])(news|weather|music|kids|cartoon|radio|shopping|comedy\s*central)(?:$|[\s|:/[\]()_.-])/i;

export function isMovieChannel(categoryName?: string, channelName?: string): boolean {
  const combined = `${categoryName || ''} ${channelName || ''}`.trim();
  if (!combined) return false;
  if (!MOVIE_CHANNEL_PATTERN.test(combined)) return false;
  // If only matched generic genre like "comedy" or "family", allow if category explicitly says movie/cinema/film
  const hasStrongMovieHint =
    /(?:movies?|cinema|films?|film4|sky\s*cinema|hbo|cinemax|showtime|starz|tcm|amc|mgm|epix|fxm|hallmark|sundance|sony\s*movies|talking\s*pictures|great!?\s*movies|legend|box\s*office)/i.test(
      combined
    );
  if (hasStrongMovieHint) return true;
  if (MOVIE_EXCLUDE_PATTERN.test(combined)) return false;
  return /movie|cinema|film/i.test(categoryName || '');
}

const SPORTS_CHANNEL_PATTERN =
  /(?:^|[\s|:/[\]()_.-])(sports?|sky\s*sports?|tnt\s*sports?|bt\s*sport|premier\s*sports?|viaplay\s*sports?|eurosport|espn\d*|fox\s*sports?|fs1|fs2|nbc\s*sports?|cbs\s*sports?|bein\s*sports?|dazn|nfl|nba|mlb|nhl|mls|ufc|ppv|boxing|matchroom|top\s*rank|f1|formula\s*1|motorsport|golf\s*channel|tennis\s*channel|willow|cricket|rugby|racing\s*tv|at\s*the\s*races|mutv|lfc\s*tv|chelsea\s*tv|arsenal|redzone|bally\s*sports?|nesn|yes\s*network|msg|marquee|sec\s*network|acc\s*network|big\s*ten|pac-?12|wwe|aew|football|soccer|epl|premier\s*league|champions\s*league)(?:$|[\s|:/[\]()_.-])/i;

export function isSportsChannel(categoryName?: string, channelName?: string): boolean {
  const combined = `${categoryName || ''} ${channelName || ''}`.trim();
  if (!combined) return false;
  return SPORTS_CHANNEL_PATTERN.test(combined);
}

export function isUkOrUsMovieChannel(categoryName?: string, channelName?: string): boolean {
  return isMovieChannel(categoryName, channelName) && isUkOrUsBroadcast(categoryName, channelName);
}

export function isUkOrUsSportsChannel(categoryName?: string, channelName?: string): boolean {
  return isSportsChannel(categoryName, channelName) && isUkOrUsBroadcast(categoryName, channelName);
}

export function getCountryDisplayName(code: string): string {
  if (!code || code === 'all') return 'All Countries';
  if (code === 'uk-us') return 'UK & US Combined';
  return COUNTRY_LOOKUP.get(code)?.name || code.toUpperCase();
}
