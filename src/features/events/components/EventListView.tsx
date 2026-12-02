import React, { useEffect, useRef, useState } from 'react';
import { EventItem, EventFilterCriteria } from '../types/event';
import { EventCard } from './EventCard';
import { EventFilters } from './EventFilters';
import { Calendar, MapPin, Search, X } from 'lucide-react';

import type { EventCategory } from '../types/event';
import { apiRequest } from '../../../shared/services/api';
import { SITE_METADATA } from '../data/site';
import {
  INDIAN_CITIES,
  POPULAR_CITIES,
} from '../../../shared/data/indianCities';
import type { IndianCity } from '../../../shared/data/indianCities';

interface PaginatedCategoryResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: EventCategory[];
}

interface EventListViewProps {
  events: EventItem[];
  criteria: EventFilterCriteria;
  onUpdateCriteria: (partial: Partial<EventFilterCriteria>) => void;
  onResetCriteria: () => void;
  onSelectEvent: (eventId: string) => void;
  currentUserEmail?: string;
  /** Optional: called when the user picks/clears a location. No API change needed. */
  onLocationChange?: (location: string) => void;
}

export const EventListView: React.FC<EventListViewProps> = ({
  events,
  criteria,
  onUpdateCriteria,
  onResetCriteria,
  onSelectEvent,
  currentUserEmail,
  onLocationChange,
}) => {
  const sortLabels: Record<string, string> = {
    newest: 'Newest First',
    'date-soon': 'Happening Soon',
    'price-low': 'Price: Low to High',
    'price-high': 'Price: High to Low',
    'most-liked': 'Most Popular',
    'most-viewed': 'Most Viewed',
    oldest: 'Oldest',
  };

  const [categories, setCategories] = useState<EventCategory[]>([]);

  // Location (UI state only – no API changes)
  const [location, setLocation] = useState('');
  const [isLocationOpen, setIsLocationOpen] = useState(false);
  const locationWrapRef = useRef<HTMLDivElement>(null);

  // The filters sidebar uses criteria.city; its first option is the "no filter" default.
  const defaultCity: string = SITE_METADATA.cities[0] ?? '';

  // Keep the search-bar location in sync with criteria.city
  // (e.g. when the city is changed from the sidebar or filters are reset).
  useEffect(() => {
    const city = criteria.city;
    setLocation(city && city !== defaultCity ? city : '');
  }, [criteria.city, defaultCity]);

  useEffect(() => {
    let isMounted = true;

    const fetchCategories = async () => {
      try {
        const data = await apiRequest<
          EventCategory[] | PaginatedCategoryResponse
        >('api/event-platform/categories/');

        const categoryList = Array.isArray(data) ? data : data.results;

        if (isMounted && Array.isArray(categoryList)) {
          setCategories(categoryList);
        }
      } catch (error) {
        console.error('Failed to load event categories:', error);
      }
    };

    fetchCategories();

    return () => {
      isMounted = false;
    };
  }, []);

  // Close location dropdown on outside click / Escape
  useEffect(() => {
    const handlePointerDown = (e: MouseEvent | TouchEvent) => {
      if (
        locationWrapRef.current &&
        !locationWrapRef.current.contains(e.target as Node)
      ) {
        setIsLocationOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsLocationOpen(false);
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

  const currentSortLabel = sortLabels[criteria.sortBy] || 'Newest First';

  const categoryTabs = [
    { id: 'All' as const, label: 'All Shows' },
    ...categories.map((category) => ({
      id: category.id,
      label: category.label,
    })),
  ];

  const isAllCategory =
    criteria.category === 'All' || criteria.category === undefined;

  const categoryTitle = isAllCategory
    ? 'All Shows & Experiences'
    : 'Filtered Shows & Experiences';

  /** Apply a city to the real filter (criteria.city) so the results update. */
  const chooseLocation = (city: string) => {
    setLocation(city);
    if (criteria.city !== city) onUpdateCriteria({ city });
    onLocationChange?.(city);
  };

  const clearLocation = () => {
    setLocation('');
    if (criteria.city !== defaultCity) onUpdateCriteria({ city: defaultCity });
    onLocationChange?.('');
  };

  const handleSearchSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    setIsLocationOpen(false);
    (document.activeElement as HTMLElement | null)?.blur?.();

    const text = location.trim();

    if (!text) {
      // No location typed: remove any city filter.
      if (criteria.city !== defaultCity) onUpdateCriteria({ city: defaultCity });
      onLocationChange?.('');
    } else {
      // Use an exact city match, else the best "starts with" match,
      // else the text exactly as typed.
      const q = text.toLowerCase();
      const exact = INDIAN_CITIES.find((c: IndianCity) => c.name.toLowerCase() === q);
      const first = INDIAN_CITIES.find((c: IndianCity) =>
        c.name.toLowerCase().startsWith(q)
      );
      chooseLocation((exact ?? first)?.name ?? text);
    }

    document.getElementById('discovery-section')?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    });
  };

  const locationQuery = location.trim().toLowerCase();
  const isSearchingLocation = locationQuery.length > 0;

  const matchedCities: IndianCity[] = isSearchingLocation
    ? INDIAN_CITIES.filter(
        (c: IndianCity) =>
          c.name.toLowerCase().includes(locationQuery) ||
          c.state.toLowerCase().includes(locationQuery)
      ).sort((a: IndianCity, b: IndianCity) => {
        const aStarts = a.name.toLowerCase().startsWith(locationQuery) ? 0 : 1;
        const bStarts = b.name.toLowerCase().startsWith(locationQuery) ? 0 : 1;
        return aStarts - bStarts || a.name.localeCompare(b.name);
      })
    : INDIAN_CITIES;

  const renderCityOption = (city: IndianCity) => (
    <button
      key={`${city.name}-${city.state}`}
      type="button"
      role="option"
      aria-selected={location === city.name}
      onClick={() => {
        chooseLocation(city.name);
        setIsLocationOpen(false);
      }}
      className={`w-full flex items-center gap-3 px-3 py-2.5 sm:py-2 rounded-lg text-left transition-colors cursor-pointer ${
        location === city.name
          ? 'bg-[#E34060]/10 text-[#E34060]'
          : 'text-[#231E59] hover:bg-neutral-100'
      }`}
    >
      <MapPin className="w-4 h-4 shrink-0" />
      <span className="min-w-0">
        <span className="block text-sm font-semibold truncate">{city.name}</span>
        <span className="block text-[11px] font-normal text-neutral-400 truncate">
          {city.state}
        </span>
      </span>
    </button>
  );

  return (
    <section
      id="discovery-section"
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 scroll-mt-20"
    >
      {/* Search + Location */}
      <div className="relative z-40 max-w-3xl mx-auto mb-6 sm:mb-8">
        <form
          onSubmit={handleSearchSubmit}
          role="search"
          className="relative grid grid-cols-[minmax(0,1fr)_auto] gap-2 sm:flex sm:items-center"
        >
          {/* Search field */}
          <label className="flex items-center gap-2.5 col-span-2 sm:col-span-1 sm:flex-1 min-w-0 h-12 sm:h-11 px-4 rounded-xl border border-neutral-200 bg-white hover:border-[#E34060]/50 focus-within:border-[#E34060] transition-colors duration-200 cursor-text">
            <Search className="w-5 h-5 sm:w-4 sm:h-4 text-[#231E59]/60 shrink-0" />
            <input
              type="text"
              value={criteria.search}
              onChange={(e) => onUpdateCriteria({ search: e.target.value })}
              placeholder="Search events, artists, workshops..."
              aria-label="Search events"
              className="flex-1 min-w-0 bg-transparent border-none outline-none text-base sm:text-[13px] font-semibold text-[#231E59] placeholder:text-neutral-400 placeholder:font-normal truncate"
            />
            {criteria.search && (
              <button
                type="button"
                onClick={() => onUpdateCriteria({ search: '' })}
                className="shrink-0 w-8 h-8 sm:w-6 sm:h-6 flex items-center justify-center rounded-md text-neutral-400 hover:text-[#E34060] transition-colors cursor-pointer"
                aria-label="Clear search"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </label>

          {/* Location field */}
          <div
            ref={locationWrapRef}
            className="min-w-0 sm:relative sm:w-[220px]"
          >
            <label className="flex items-center gap-2.5 h-12 sm:h-11 px-4 rounded-xl border border-neutral-200 bg-white hover:border-[#E34060]/50 focus-within:border-[#E34060] transition-colors duration-200 cursor-text">
              <MapPin
                className={`w-5 h-5 sm:w-4 sm:h-4 shrink-0 transition-colors ${
                  location ? 'text-[#E34060]' : 'text-[#231E59]/60'
                }`}
              />
              <input
                type="text"
                value={location}
                onChange={(e) => {
                  setLocation(e.target.value);
                  setIsLocationOpen(true);
                }}
                onFocus={() => setIsLocationOpen(true)}
                placeholder="Location"
                aria-label="Location"
                aria-expanded={isLocationOpen}
                aria-haspopup="listbox"
                autoComplete="off"
                className="flex-1 min-w-0 bg-transparent border-none outline-none text-base sm:text-[13px] font-semibold text-[#231E59] placeholder:text-neutral-400 placeholder:font-normal truncate"
              />
              {location && (
                <button
                  type="button"
                  onClick={() => {
                    clearLocation();
                    setIsLocationOpen(true);
                  }}
                  className="shrink-0 w-8 h-8 sm:w-6 sm:h-6 flex items-center justify-center rounded-md text-neutral-400 hover:text-[#E34060] transition-colors cursor-pointer"
                  aria-label="Clear location"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </label>

            {/* Location suggestions */}
            {isLocationOpen && (
              <div
                role="listbox"
                aria-label="Locations"
                className="absolute left-0 right-0 sm:right-auto sm:w-[300px] top-full mt-2 z-50 rounded-xl bg-white border border-neutral-200 shadow-lg p-2 max-h-72 sm:max-h-80 overflow-y-auto overscroll-contain [scrollbar-width:thin]"
              >
                {isSearchingLocation ? (
                  matchedCities.length > 0 ? (
                    <>
                      <p className="px-3 pt-2 pb-1.5 text-[10px] font-bold uppercase tracking-wider text-neutral-400">
                        Matching cities ({matchedCities.length})
                      </p>
                      {matchedCities.map(renderCityOption)}
                    </>
                  ) : (
                    <p className="px-3 py-4 text-xs text-neutral-500">
                      No city found. Press search to look for &ldquo;{location}
                      &rdquo;.
                    </p>
                  )
                ) : (
                  <>
                    <p className="px-3 pt-2 pb-1.5 text-[10px] font-bold uppercase tracking-wider text-neutral-400">
                      Popular cities
                    </p>
                    <div className="flex flex-wrap gap-1.5 px-2 pb-3">
                      {POPULAR_CITIES.map((city: IndianCity) => (
                        <button
                          key={city.name}
                          type="button"
                          onClick={() => {
                            chooseLocation(city.name);
                            setIsLocationOpen(false);
                          }}
                          className="h-9 sm:h-8 px-3 rounded-lg border border-neutral-200 bg-white text-xs font-semibold text-[#231E59] hover:border-[#E34060]/50 hover:text-[#E34060] transition-colors cursor-pointer"
                        >
                          {city.name}
                        </button>
                      ))}
                    </div>

                    <p className="px-3 pt-2 pb-1.5 text-[10px] font-bold uppercase tracking-wider text-neutral-400 border-t border-neutral-100">
                      All cities in India ({INDIAN_CITIES.length})
                    </p>
                    {INDIAN_CITIES.map(renderCityOption)}
                  </>
                )}
              </div>
            )}
          </div>

          {/* Search button */}
          <button
            type="submit"
            className="shrink-0 h-12 sm:h-11 flex items-center justify-center gap-2 px-5 sm:px-6 rounded-xl border border-[#E34060] bg-[#E34060] hover:bg-[#cf3452] hover:border-[#cf3452] text-white text-sm sm:text-[13px] font-semibold transition-colors duration-200 cursor-pointer"
          >
            <Search className="w-4 h-4" />
            <span>Search</span>
          </button>
        </form>

        <p className="text-center text-[11px] text-neutral-400 mt-3">
          Find your next musical experience
        </p>
      </div>

      {/* Discovery Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-[248px_minmax(0,1fr)] gap-6 lg:gap-8 items-start">
        {/* Filters Sidebar */}
        <aside className="w-full min-w-0 lg:sticky lg:top-24 lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto lg:[scrollbar-width:thin]">
          <EventFilters
            criteria={criteria}
            onUpdateCriteria={onUpdateCriteria}
            onReset={onResetCriteria}
            currentUserEmail={currentUserEmail}
            totalStoriesCount={events.length}
          />
        </aside>

        {/* Events Catalogue */}
        <div className="min-w-0 space-y-6">
          {/* Category Tabs (top edge aligns with the filters panel) */}
          <div
            role="tablist"
            aria-label="Event categories"
            className="flex items-center gap-2 overflow-x-auto sm:flex-wrap sm:overflow-visible [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {categoryTabs.map((tab) => {
              const isActive =
                tab.id === 'All'
                  ? isAllCategory
                  : String(criteria.category) === String(tab.id);

              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => onUpdateCriteria({ category: tab.id })}
                  className={`shrink-0 h-10 flex items-center justify-center px-5 rounded-xl border text-xs sm:text-[13px] font-semibold whitespace-nowrap transition-colors duration-200 cursor-pointer ${
                    isActive
                      ? 'bg-[#E34060] border-[#E34060] text-white'
                      : 'bg-white border-neutral-200 text-[#231E59] hover:border-[#E34060]/50 hover:text-[#E34060]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Catalogue Heading */}
          <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-3 pb-4 border-b border-neutral-200/80">
            <div className="min-w-0">
              <h2 className="text-lg sm:text-xl font-black text-[#231E59] tracking-tight leading-tight truncate">
                {categoryTitle}
              </h2>

              <p className="text-[11px] text-neutral-400 mt-1">
                {location.trim()
                  ? `Explore experiences and upcoming events near ${location.trim()}`
                  : 'Explore experiences and upcoming events'}
              </p>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <span className="hidden sm:inline text-[11px] font-medium text-neutral-400">
                {currentSortLabel}
              </span>

              <span className="inline-flex items-center h-8 px-3.5 rounded-full bg-[#231E59]/10 text-[#231E59] text-xs font-bold tabular-nums">
                {events.length} {events.length === 1 ? 'Show' : 'Shows'}
              </span>
            </div>
          </div>

          {/* Events Grid */}
          {events.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5 items-stretch">
              {events.map((event) => (
                <div key={event.id} className="min-w-0 h-full [&>*]:h-full">
                  <EventCard event={event} onSelect={onSelectEvent} />
                </div>
              ))}
            </div>
          ) : (
            <div className="bg-white/80 backdrop-blur-xl rounded-2xl border border-white shadow-sm px-6 py-14 sm:py-16 text-center">
              <div className="w-14 h-14 rounded-2xl bg-[#231E59]/10 mx-auto flex items-center justify-center text-[#231E59]">
                <Calendar className="w-6 h-6" />
              </div>

              <h4 className="text-base font-bold text-[#231E59] mt-5">
                No matching shows found
              </h4>

              <p className="text-xs text-neutral-500 max-w-sm mx-auto mt-2 leading-relaxed">
                No shows matched your current search or filter selection. Try
                changing your filters or resetting them.
              </p>

              <button
                type="button"
                onClick={onResetCriteria}
                className="mt-6 h-10 px-5 bg-[#E34060] hover:bg-[#cf3452] text-white text-xs font-bold rounded-xl shadow-sm transition-all cursor-pointer"
              >
                Reset All Filters
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};