export interface LanguageOption {
  code: string;
  label: string;
  shortLabel: string;
}

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  { code: 'all', label: 'All Languages', shortLabel: 'All' },
  { code: 'en', label: 'English (UK / US / CA / AU)', shortLabel: 'English' },
  { code: 'es', label: 'Spanish / Español', shortLabel: 'Español' },
  { code: 'fr', label: 'French / Français', shortLabel: 'Français' },
  { code: 'de', label: 'German / Deutsch', shortLabel: 'Deutsch' },
  { code: 'it', label: 'Italian / Italiano', shortLabel: 'Italiano' },
  { code: 'pt', label: 'Portuguese / Português', shortLabel: 'Português' },
  { code: 'ar', label: 'Arabic / العربية', shortLabel: 'Arabic' },
  { code: 'tr', label: 'Turkish / Türkçe', shortLabel: 'Türkçe' },
  { code: 'nl', label: 'Dutch / Nederlands', shortLabel: 'Nederlands' },
  { code: 'pl', label: 'Polish / Polski', shortLabel: 'Polski' },
  { code: 'hi', label: 'Hindi / Indian', shortLabel: 'Hindi / IN' },
];

const NON_ENGLISH_PATTERNS: RegExp[] = [
  /(?:^|[\s|:/[\]()_.-])(es|esp|spa|spanish|español|espanol|latino|latam|mx|movistar|es-la)(?:$|[\s|:/[\]()_.-])/i,
  /(?:^|[\s|:/[\]()_.-])(fr|fra|fre|french|français|francais|tf1|canal\+)(?:$|[\s|:/[\]()_.-])/i,
  /(?:^|[\s|:/[\]()_.-])(de|ger|deu|german|deutsch|zdf|ard|rtl|pro7|sky\s*de)(?:$|[\s|:/[\]()_.-])/i,
  /(?:^|[\s|:/[\]()_.-])(it|ita|italian|italiano|rai|mediaset|sky\s*it)(?:$|[\s|:/[\]()_.-])/i,
  /(?:^|[\s|:/[\]()_.-])(pt|por|br|bra|portuguese|português|brasil|globo)(?:$|[\s|:/[\]()_.-])/i,
  /(?:^|[\s|:/[\]()_.-])(ar|ara|arabic|arab|mbc|osn|rotana|shahid)(?:$|[\s|:/[\]()_.-])/i,
  /(?:^|[\s|:/[\]()_.-])(tr|tur|turkish|türkçe|turkce|trt|show\s*tv)(?:$|[\s|:/[\]()_.-])/i,
  /(?:^|[\s|:/[\]()_.-])(nl|nld|dut|dutch|nederlands|ziggo|npo)(?:$|[\s|:/[\]()_.-])/i,
  /(?:^|[\s|:/[\]()_.-])(pl|pol|polish|polski|tvp|polsat)(?:$|[\s|:/[\]()_.-])/i,
  /(?:^|[\s|:/[\]()_.-])(in|ind|hi|hin|hindi|tamil|telugu|punjabi|urdu|bengali|bollywood)(?:$|[\s|:/[\]()_.-])/i,
  /(?:^|[\s|:/[\]()_.-])(ru|rus|russian|ro|ron|romanian|el|gr|greek|al|alb|se|swe|no|nor|dk|da|fi|fin)(?:$|[\s|:/[\]()_.-])/i,
];

const LANG_PATTERNS: Record<string, RegExp> = {
  en: /(?:^|[\s|:/[\]()_.-])(en|eng|english|uk|gb|us|usa|ca|can|au|aus|ie|ireland|bbc|itv|sky\s*uk|sky\s*sports|tnt\s*sports|espn|cnn|fox|nbc|cbs|abc|hbo)(?:$|[\s|:/[\]()_.-])/i,
  es: NON_ENGLISH_PATTERNS[0],
  fr: NON_ENGLISH_PATTERNS[1],
  de: NON_ENGLISH_PATTERNS[2],
  it: NON_ENGLISH_PATTERNS[3],
  pt: NON_ENGLISH_PATTERNS[4],
  ar: NON_ENGLISH_PATTERNS[5],
  tr: NON_ENGLISH_PATTERNS[6],
  nl: NON_ENGLISH_PATTERNS[7],
  pl: NON_ENGLISH_PATTERNS[8],
  hi: NON_ENGLISH_PATTERNS[9],
};

export function matchesLanguageFilter(
  languageCode: string,
  categoryName?: string,
  itemName?: string
): boolean {
  if (!languageCode || languageCode === 'all') return true;
  const combined = `${categoryName || ''} ${itemName || ''}`.trim();
  if (!combined) return true;

  if (languageCode === 'en') {
    if (LANG_PATTERNS.en.test(combined)) return true;
    // Allow unlabeled/neutral channels unless explicitly tagged with another language
    return !NON_ENGLISH_PATTERNS.some((rx) => rx.test(combined));
  }

  const pattern = LANG_PATTERNS[languageCode];
  if (!pattern) return true;
  return pattern.test(combined);
}

export function getLanguageLabel(code: string): string {
  return SUPPORTED_LANGUAGES.find((l) => l.code === code)?.shortLabel || 'All';
}
