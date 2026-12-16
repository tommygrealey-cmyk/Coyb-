import React from 'react';
import { MapPin } from 'lucide-react';
import { ALL_WORLD_COUNTRIES, POPULAR_COUNTRIES } from '../utils/countryFilter';

interface CountrySelectProps {
  value: string;
  onChange: (countryCode: string) => void;
  ariaLabel?: string;
  compact?: boolean;
  className?: string;
}

const POPULAR_CODE_SET = new Set(POPULAR_COUNTRIES.map((c) => c.code));
const REMAINING_WORLD_COUNTRIES = ALL_WORLD_COUNTRIES.filter(
  (c) => !POPULAR_CODE_SET.has(c.code)
);

export const CountrySelect: React.FC<CountrySelectProps> = ({
  value,
  onChange,
  ariaLabel = 'Select country to watch',
  compact = false,
  className = '',
}) => {
  return (
    <label
      className={`flex items-center gap-2 rounded-lg border border-white/15 bg-[#12192B] ${
        compact ? 'px-2.5 py-1.5 text-xs' : 'px-3 py-2 text-sm'
      } text-slate-200 focus-within:border-blue-500 ${className}`}
    >
      <MapPin className={`${compact ? 'h-3.5 w-3.5' : 'h-4 w-4'} text-blue-400 shrink-0`} />
      {compact && <span className="text-slate-400 shrink-0">Country:</span>}
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-label={ariaLabel}
        className={`min-w-0 bg-transparent ${
          compact ? 'flex-1 text-xs' : 'text-sm'
        } font-medium text-white focus:outline-none`}
      >
        <option value="all" className="bg-[#0E1422] text-white">
          All Countries
        </option>
        <option value="uk-us" className="bg-[#0E1422] text-white">
          UK &amp; US Combined
        </option>
        <optgroup label="Popular Countries" className="bg-[#0E1422] text-slate-300">
          {POPULAR_COUNTRIES.map((country) => (
            <option
              key={country.code}
              value={country.code}
              className="bg-[#0E1422] text-white"
            >
              {country.name}
            </option>
          ))}
        </optgroup>
        <optgroup label="All Countries (A–Z)" className="bg-[#0E1422] text-slate-300">
          {REMAINING_WORLD_COUNTRIES.map((country) => (
            <option
              key={country.code}
              value={country.code}
              className="bg-[#0E1422] text-white"
            >
              {country.name}
            </option>
          ))}
        </optgroup>
      </select>
    </label>
  );
};
