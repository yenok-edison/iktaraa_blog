import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, MapPin, Search, X } from 'lucide-react';

import { INDIAN_CITIES } from '../../../shared/data/indianCities';
import type { IndianCity } from '../../../shared/data/indianCities';

interface CitySelectProps {
  /** Currently selected city (criteria.city). */
  value: string;
  onChange: (city: string) => void;
  /** Site-specific options shown as quick chips (e.g. "All Cities", "Chennai"). */
  quickOptions: readonly string[];
  /** Value used when the user clears the selection. */
  defaultValue: string;
  /** "sm" for the filters sidebar, "md" for form fields. */
  size?: 'sm' | 'md';
  /** Show the clear (X) button. Turn off for required form fields. */
  allowClear?: boolean;
  placeholder?: string;
}

/**
 * Searchable city picker for the filters sidebar.
 * The list opens inline (not as a floating popup) so it is never clipped by
 * the scrolling / overflow-hidden filter panel, on desktop or mobile.
 */
export const CitySelect: React.FC<CitySelectProps> = ({
  value,
  onChange,
  quickOptions,
  defaultValue,
  size = 'sm',
  allowClear = true,
  placeholder = 'Select location',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const wrapRef = useRef<HTMLDivElement>(null);

  // Close on outside click / Escape
  useEffect(() => {
    const handlePointerDown = (e: MouseEvent | TouchEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setIsOpen(false);
        setQuery('');
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
        setQuery('');
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
      document.removeEventListener('keydown', handleKey);
    };
  }, []);

  const q = query.trim().toLowerCase();

  const matches: IndianCity[] = useMemo(() => {
    if (!q) return INDIAN_CITIES;

    return INDIAN_CITIES.filter(
      (c: IndianCity) =>
        c.name.toLowerCase().includes(q) || c.state.toLowerCase().includes(q)
    ).sort((a: IndianCity, b: IndianCity) => {
      const aStarts = a.name.toLowerCase().startsWith(q) ? 0 : 1;
      const bStarts = b.name.toLowerCase().startsWith(q) ? 0 : 1;
      return aStarts - bStarts || a.name.localeCompare(b.name);
    });
  }, [q]);

  const select = (city: string) => {
    onChange(city);
    setIsOpen(false);
    setQuery('');
  };

  const hasSelection = !!value && value !== defaultValue;
  const showClear = allowClear && hasSelection;
  const isMd = size === 'md';

  return (
    <div ref={wrapRef} className="space-y-2">
      {/* Trigger */}
      <div className="relative">
        <button
          type="button"
          onClick={() => setIsOpen((open) => !open)}
          aria-expanded={isOpen}
          aria-haspopup="listbox"
          className={`w-full flex items-center gap-2.5 pl-3 border bg-white text-left transition-colors cursor-pointer ${
            isMd ? 'h-11 rounded-xl' : 'h-10 rounded-lg'
          } ${
            showClear ? 'pr-14' : 'pr-9'
          } ${
            isOpen
              ? 'border-[#E34060]'
              : 'border-neutral-200 hover:border-[#E34060]/50'
          }`}
        >
          <MapPin
            className={`w-3.5 h-3.5 shrink-0 ${
              hasSelection ? 'text-[#E34060]' : 'text-neutral-400'
            }`}
          />
          <span
            className={`min-w-0 flex-1 truncate font-semibold ${
              isMd ? 'text-base sm:text-sm' : 'text-xs'
            } ${
              value ? 'text-[#231E59]' : 'text-neutral-400 font-normal'
            }`}
          >
            {value || placeholder}
          </span>
        </button>

        {showClear && (
          <button
            type="button"
            onClick={() => select(defaultValue)}
            aria-label="Clear location"
            className="absolute right-8 top-1/2 -translate-y-1/2 w-6 h-6 flex items-center justify-center rounded-md text-neutral-400 hover:text-[#E34060] transition-colors cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}

        <ChevronDown
          className={`pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-neutral-400 transition-transform ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </div>

      {/* Inline panel */}
      {isOpen && (
        <div className="rounded-xl border border-neutral-200 bg-white overflow-hidden">
          {/* Search */}
          <label className="flex items-center gap-2.5 h-11 px-3 border-b border-neutral-100 cursor-text">
            <Search className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
            <input
              type="text"
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search city or state"
              aria-label="Search city or state"
              autoComplete="off"
              className="flex-1 min-w-0 bg-transparent border-none outline-none text-base sm:text-[13px] font-semibold text-[#231E59] placeholder:text-neutral-400 placeholder:font-normal"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="shrink-0 w-6 h-6 flex items-center justify-center rounded-md text-neutral-400 hover:text-[#E34060] transition-colors cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </label>

          {/* Quick select */}
          {!q && quickOptions.length > 0 && (
            <div className="px-3 pt-3 pb-3 border-b border-neutral-100">
              <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-neutral-400">
                Quick select
              </p>
              <div className="flex flex-wrap gap-1.5">
                {quickOptions.map((city: string) => {
                  const isActive = value === city;
                  return (
                    <button
                      key={city}
                      type="button"
                      onClick={() => select(city)}
                      className={`h-8 px-3 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-[#E34060] border-[#E34060] text-white'
                          : 'bg-white border-neutral-200 text-[#231E59] hover:border-[#E34060]/50 hover:text-[#E34060]'
                      }`}
                    >
                      {city}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Results */}
          <div
            role="listbox"
            aria-label="Cities"
            className="max-h-56 overflow-y-auto overscroll-contain p-1.5 [scrollbar-width:thin]"
          >
            <p className="px-2.5 pt-1.5 pb-1 text-[10px] font-bold uppercase tracking-wider text-neutral-400">
              {q
                ? `${matches.length} ${matches.length === 1 ? 'result' : 'results'}`
                : `All cities in India (${matches.length})`}
            </p>

            {matches.length > 0 ? (
              matches.map((city: IndianCity) => {
                const isActive = value === city.name;
                return (
                  <button
                    key={`${city.name}-${city.state}`}
                    type="button"
                    role="option"
                    aria-selected={isActive}
                    onClick={() => select(city.name)}
                    className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-left transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-[#E34060]/10 text-[#E34060]'
                        : 'text-[#231E59] hover:bg-neutral-100'
                    }`}
                  >
                    <MapPin className="w-3.5 h-3.5 shrink-0" />
                    <span className="min-w-0 flex-1">
                      <span className="block text-[13px] font-semibold truncate">
                        {city.name}
                      </span>
                      <span className="block text-[11px] font-normal text-neutral-400 truncate">
                        {city.state}
                      </span>
                    </span>
                    {isActive && <Check className="w-3.5 h-3.5 shrink-0" />}
                  </button>
                );
              })
            ) : (
              <p className="px-3 py-6 text-center text-xs text-neutral-500">
                No city found for &ldquo;{query.trim()}&rdquo;.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
};