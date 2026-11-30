import React, { useState, useMemo } from "react";
import { AnimatedHighlights } from "./AnimatedHighlights.tsx";
import { BlogCard } from "./BlogCard.tsx";
import { BlogFilters, SortOption, DateFilterOption } from "./BlogFilters.tsx";
import { SlidersHorizontal, Search, Sparkles, X, Music2 } from "lucide-react";
import type {
  BlogPost,
  BlogCategory,
  MusicEvent,
} from "../types/blog";
import type { ApiHighlight } from "../services/blogApi";

interface BlogListViewProps {
  posts: BlogPost[];
  categories: BlogCategory[];
  upcomingEvents: MusicEvent[];
  highlights: ApiHighlight[];
  selectedCategory: string;
  onSelectCategory: (categoryId: string) => void;
  onSelectPost: (post: BlogPost) => void;
  searchTerm: string;
  onClearSearch: () => void;
  bookmarkedIds: string[];
  likedIds: string[];
  onToggleBookmark: (id: string) => void;
  onToggleLike: (id: string, liked: boolean) => void;
  onSubscribe: (email: string) => void;
  onEventClick: (event: MusicEvent) => void;
}

export const BlogListView: React.FC<BlogListViewProps> = ({
  posts,
  categories,
  upcomingEvents,
  selectedCategory,
  highlights,
  onSelectCategory,
  onSelectPost,
  searchTerm,
  onClearSearch,
  bookmarkedIds,
  likedIds,
  onToggleBookmark,
  onToggleLike,
  onSubscribe,
  onEventClick,
}) => {
  // Sort and filter states
  const [sortBy, setSortBy] = useState<SortOption>("newest");
  const [dateFilter, setDateFilter] = useState<DateFilterOption>("all");
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);
  const [mobileHighlightsOpen, setMobileHighlightsOpen] = useState(false);

  // Extract all unique tags
  const availableTags = useMemo(() => {
    const set = new Set<string>();
    posts.forEach((p) => p.tags.forEach((t) => set.add(t)));
    return Array.from(set).slice(0, 10);
  }, [posts]);

  // Calculate the number of blogs in each category
  const categoriesWithCounts = useMemo(() => {
    return categories.map((category) => ({
      ...category,
      count: posts.filter((post) => post.category === category.name).length,
    }));
  }, [categories, posts]);

  // Filtered & sorted posts computation
  const filteredPosts = useMemo(() => {
    return posts
      .filter((post) => {
        // Category filter
        if (selectedCategory !== "all") {
          const catObj = categories.find((c) => c.id === selectedCategory);
          if (catObj && post.category !== catObj.name) {
            return false;
          }
        }

        // Search term filter
        if (searchTerm.trim()) {
          const q = searchTerm.toLowerCase();
          const matchTitle = post.title.toLowerCase().includes(q);
          const matchDesc = post.shortDescription.toLowerCase().includes(q);
          const matchTags = post.tags.some((t) => t.toLowerCase().includes(q));
          if (!matchTitle && !matchDesc && !matchTags) return false;
        }

        // Tag filter
        if (selectedTag && !post.tags.includes(selectedTag)) {
          return false;
        }

        // Date filter
        if (dateFilter === "past_week") {
          const postDate = new Date(post.isoDate).getTime();
          const sevenDaysAgo = new Date().getTime() - 7 * 24 * 60 * 60 * 1000;
          if (postDate < sevenDaysAgo) return false;
        } else if (dateFilter === "past_month") {
          const postDate = new Date(post.isoDate).getTime();
          const thirtyDaysAgo = new Date().getTime() - 30 * 24 * 60 * 60 * 1000;
          if (postDate < thirtyDaysAgo) return false;
        }

        return true;
      })
      .sort((a, b) => {
        if (sortBy === "newest") {
          return new Date(b.isoDate).getTime() - new Date(a.isoDate).getTime();
        }
        if (sortBy === "oldest") {
          return new Date(a.isoDate).getTime() - new Date(b.isoDate).getTime();
        }
        if (sortBy === "most_likes") {
          return b.likes - a.likes;
        }
        if (sortBy === "most_views") {
          return b.views - a.views;
        }
        if (sortBy === "quick_reads") {
          const aMin = parseInt(a.readTime) || 5;
          const bMin = parseInt(b.readTime) || 5;
          return aMin - bMin;
        }
        if (sortBy === "deep_dives") {
          const aMin = parseInt(a.readTime) || 5;
          const bMin = parseInt(b.readTime) || 5;
          return bMin - aMin;
        }
        return 0;
      });
  }, [posts, selectedCategory, searchTerm, selectedTag, dateFilter, sortBy, categories]);

  const hasActiveFilters =
    selectedCategory !== "all" ||
    sortBy !== "newest" ||
    dateFilter !== "all" ||
    selectedTag !== null ||
    searchTerm.trim() !== "";

  const handleResetFilters = () => {
    onSelectCategory("all");
    setSortBy("newest");
    setDateFilter("all");
    setSelectedTag(null);
    onClearSearch();
  };

  const selectedCategoryObj =
    categories.find((c) => c.id === selectedCategory) || categories[0];

  const filtersPanel = (
    <BlogFilters
      sortBy={sortBy}
      onSortChange={setSortBy}
      dateFilter={dateFilter}
      onDateFilterChange={setDateFilter}
      selectedTag={selectedTag}
      onTagChange={setSelectedTag}
      availableTags={availableTags}
      totalResultsCount={filteredPosts.length}
      onResetFilters={handleResetFilters}
      hasActiveFilters={hasActiveFilters}
      onSubscribe={onSubscribe}
    />
  );

  const highlightsPanel = (
    <AnimatedHighlights
      highlights={highlights}
      upcomingEvents={upcomingEvents}
      onEventClick={onEventClick}
    />
  );

  return (
    <section className="pt-4 sm:pt-6 pb-16 max-w-[1536px] mx-auto px-4 sm:px-6 lg:px-8">
      {/* HERO */}
      <div className="relative isolate overflow-hidden mb-8 sm:mb-10 rounded-3xl bg-[#22203e] border border-white/10 ">
        <div className="mx-auto max-w-4xl px-5 py-10 sm:px-10 sm:py-14 flex flex-col items-center text-center gap-5">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-xs font-semibold uppercase tracking-wider text-[#7fd6e0]">
            <Music2 className="h-3.5 w-3.5" />
            Music Knowledge Hub
          </span>

          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight leading-[1.15] text-white">
            Explore Music Knowledge{" "}
            <span className="text-[#23a2b3]">&amp; Masterclasses</span>
          </h1>

          <p className="max-w-2xl text-[15px] sm:text-base leading-relaxed text-slate-300">
            Inspire music learners across the globe with your skills. Verified
            instrument teardowns, maestro raga tutorials, and concert guides.
          </p>

          <button
            type="button"
            className="inline-flex items-center gap-2 rounded-full bg-[#e34060] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#cf3454] cursor-pointer"
          >
            Become a contributor
          </button>

          {/* Category pills */}
          <div className="mt-2 flex w-full flex-wrap items-center justify-center gap-2.5 border-t border-white/10 pt-6">
            {categoriesWithCounts.map((cat) => {
              const isSelected = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  onClick={() => onSelectCategory(cat.id)}
                  aria-pressed={isSelected}
                  className={`flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-all cursor-pointer border ${
                    isSelected
                      ? "bg-[#e34060] border-[#e34060] text-white shadow-md shadow-[#e34060]/30"
                      : "bg-white/5 border-white/15 text-slate-200 hover:bg-white/10 hover:border-white/30 hover:text-white"
                  }`}
                >
                  <span>{cat.name}</span>
                  <span
                    className={`min-w-[1.5rem] rounded-full px-2 py-0.5 text-center text-xs font-bold ${
                      isSelected
                        ? "bg-white/25 text-white"
                        : "bg-white/10 text-slate-200"
                    }`}
                  >
                    {cat.count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Active search banner */}
          {searchTerm && (
            <div className="inline-flex max-w-full items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-1.5 text-sm font-medium text-slate-100 animate-in fade-in">
              <Search className="h-4 w-4 shrink-0 text-[#e34060]" />
              <span className="truncate">
                Searching for:{" "}
                <span className="font-bold text-white">"{searchTerm}"</span>
              </span>
              <button
                onClick={onClearSearch}
                aria-label="Clear search"
                className="rounded-full p-1 text-slate-300 transition-colors hover:bg-white/15 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* MOBILE TOGGLES */}
      <div className="lg:hidden mb-6 grid grid-cols-2 gap-3">
        <button
          onClick={() => setMobileFilterOpen(!mobileFilterOpen)}
          className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-bold text-slate-800 shadow-sm cursor-pointer"
        >
          <SlidersHorizontal className="h-4 w-4 text-[#23a2b3]" />
          <span>{mobileFilterOpen ? "Close Filters" : "Filters & Sort"}</span>
          {hasActiveFilters && (
            <span className="h-2 w-2 rounded-full bg-[#e34060]" />
          )}
        </button>

        <button
          onClick={() => setMobileHighlightsOpen(!mobileHighlightsOpen)}
          className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-bold text-slate-800 shadow-sm cursor-pointer"
        >
          <Sparkles className="h-4 w-4 text-[#e34060]" />
          <span>{mobileHighlightsOpen ? "Hide Highlights" : "View Highlights"}</span>
        </button>
      </div>

      {/* Mobile drawers */}
      {mobileFilterOpen && (
        <div className="lg:hidden mb-6 animate-in slide-in-from-top-2">
          {filtersPanel}
        </div>
      )}
      {mobileHighlightsOpen && (
        <div className="lg:hidden mb-6 animate-in slide-in-from-top-2">
          {highlightsPanel}
        </div>
      )}

      {/* 3-COLUMN LAYOUT: Filters | Feed | Highlights */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[220px_minmax(0,1fr)] xl:grid-cols-[250px_minmax(0,1fr)_350px] xl:gap-8">
        {/* LEFT: FILTERS */}
        <aside className="hidden lg:block sticky top-24 self-start">
          {filtersPanel}
        </aside>

        {/* CENTER: FEED */}
        <div className="min-w-0 space-y-5">
          {/* Status bar */}
          <div className="flex flex-col gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3.5 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:px-5">
            <div className="flex items-center gap-3">
              <span className="h-6 w-1 rounded-full bg-[#e34060]" />
              <h3 className="text-lg font-bold tracking-tight text-slate-900 sm:text-xl">
                {selectedCategoryObj?.name}
              </h3>
              <span className="rounded-full bg-slate-100 px-3 py-0.5 text-xs font-bold text-slate-700 sm:text-sm">
                {filteredPosts.length}{" "}
                {filteredPosts.length === 1 ? "story" : "stories"}
              </span>
            </div>

            <div className="flex items-center gap-2 text-xs font-medium text-slate-500 sm:text-sm">
              <span>Sorted by:</span>
              <span className="font-bold capitalize text-[#22203e]">
                {sortBy.replace(/_/g, " ")}
              </span>
            </div>
          </div>

          {/* Cards */}
          {filteredPosts.length > 0 ? (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              {filteredPosts.map((post) => (
                <BlogCard
                  key={post.id}
                  post={post}
                  onSelect={onSelectPost}
                  onLikeToggle={onToggleLike}
                  onBookmarkToggle={onToggleBookmark}
                  isBookmarked={bookmarkedIds.includes(post.id)}
                  isLiked={likedIds.includes(post.id)}
                />
              ))}
            </div>
          ) : (
            <div className="space-y-4 rounded-3xl border border-slate-200 bg-white p-10 text-center shadow-sm sm:p-14">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-teal-50 shadow-sm">
                <Music2 className="h-8 w-8 text-[#189BA3]" />
              </div>
              <h4 className="text-xl font-bold text-slate-900">
                No stories match your filters
              </h4>
              <p className="mx-auto max-w-sm text-sm leading-relaxed text-slate-500">
                Try adjusting your search keywords, clearing selected topic
                tags, or browsing "All Categories".
              </p>
              <button
                onClick={handleResetFilters}
                className="rounded-full bg-[#189BA3] px-6 py-3 text-sm font-bold text-white shadow-md transition-all hover:bg-[#147e85] cursor-pointer"
              >
                Reset All Filters
              </button>
            </div>
          )}
        </div>

        {/* RIGHT: HIGHLIGHTS (xl and up) */}
        <aside className="hidden xl:block sticky top-24 self-start">
          {highlightsPanel}
        </aside>
      </div>

      {/* Highlights for lg screens (no room for 3rd column): shown below feed */}
      <div className="hidden lg:block xl:hidden mt-8">{highlightsPanel}</div>
    </section>
  );
};