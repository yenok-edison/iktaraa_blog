import React, { useEffect, useState } from "react";
import type { MusicEvent } from "../data/blogs.ts";
import {
  Sparkles,
  Calendar,
  MapPin,
  ChevronRight,
  ChevronLeft,
  Pause,
  Play,
  ArrowUpRight,
  ExternalLink,
} from "lucide-react";

export interface Highlight {
  title: string;
  link: string;
  image: string;
}

interface AnimatedHighlightsProps {
  highlights: Highlight[];
  upcomingEvents: MusicEvent[];
  /** No longer used: event cards are informational and "Register Now" is the only action. Kept optional so existing callers still compile. */
  onEventClick?: (event: MusicEvent) => void;
}

export const AnimatedHighlights: React.FC<AnimatedHighlightsProps> = ({
  highlights = [],
  upcomingEvents = [],
}) => {
  const [isPaused, setIsPaused] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);

  const totalHighlights = highlights.length;
  const currentHighlight = highlights[currentIndex];

  // Automatically advance one highlight every 5 seconds.
  useEffect(() => {
    if (isPaused || totalHighlights <= 1) return;

    const timer = window.setInterval(() => {
      setCurrentIndex((index) => (index + 1) % totalHighlights);
    }, 5000);

    return () => window.clearInterval(timer);
  }, [isPaused, totalHighlights]);

  // Keep the selected slide valid if highlights change.
  useEffect(() => {
    setCurrentIndex((index) =>
      totalHighlights > 0 ? index % totalHighlights : 0
    );
  }, [totalHighlights]);

  const showPrevious = () => {
    setCurrentIndex((index) =>
      totalHighlights > 0
        ? (index - 1 + totalHighlights) % totalHighlights
        : 0
    );
  };

  const showNext = () => {
    setCurrentIndex((index) =>
      totalHighlights > 0 ? (index + 1) % totalHighlights : 0
    );
  };

  return (
    <aside className="w-full space-y-5">
      {/* UPCOMING LIVE MUSIC EVENTS */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#22203e] text-white">
              <Calendar className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <h3 className="text-sm font-bold leading-tight tracking-tight text-[#22203e] sm:text-base">
                Live Music Shows
              </h3>
              <p className="text-xs font-medium text-slate-500">
                Find your next musical experience
              </p>
            </div>
          </div>

          <span className="shrink-0 rounded-full border border-[#23a2b3]/30 bg-[#23a2b3]/10 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-[#1b8593]">
            Upcoming
          </span>
        </div>

        <div className="flex flex-col gap-4 bg-slate-50 p-4 sm:p-5">
          {upcomingEvents.slice(0, 3).map((event) => (
            <article
              key={event.id}
              className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-4 sm:p-5"
            >
              <div className="flex items-center justify-between gap-3">
                <span className="truncate rounded-full bg-[#23a2b3]/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#1b8593]">
                  {event.city} · {event.genre}
                </span>
                <span className="shrink-0 rounded-full bg-[#22203e] px-3 py-1 text-xs font-bold text-white">
                  {event.price}
                </span>
              </div>

              <h4 className="line-clamp-2 text-base font-bold leading-snug tracking-tight text-[#22203e]">
                {event.title}
              </h4>

              <div className="flex flex-col gap-2.5 rounded-lg bg-slate-50 px-3.5 py-3 text-xs font-medium text-slate-600">
                <span className="flex items-center gap-2.5">
                  <Calendar className="h-4 w-4 shrink-0 text-[#23a2b3]" />
                  {event.date}
                </span>
                <span className="flex min-w-0 items-center gap-2.5">
                  <MapPin className="h-4 w-4 shrink-0 text-[#e34060]" />
                  <span className="truncate">
                    {event.location.split(",")[0]}
                  </span>
                </span>
              </div>

              {event.registrationUrl && (
                <a
                  href={event.registrationUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#e34060] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#cf3454]"
                >
                  Register Now
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
            </article>
          ))}

          {upcomingEvents.length === 0 && (
            <p className="rounded-xl border border-dashed border-slate-300 bg-white px-5 py-8 text-center text-sm text-slate-500">
              New live music events will be announced soon.
            </p>
          )}
        </div>
      </section>

      {/* IKTARAA'S HIGHLIGHTS */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#22203e] text-white">
              <Sparkles className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <h3 className="text-sm font-bold leading-tight tracking-tight text-[#22203e] sm:text-base">
                Iktaraa's Highlights
              </h3>
              <p className="text-xs font-medium text-slate-500">
                Stories that inspire musicians
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsPaused((paused) => !paused)}
            disabled={totalHighlights <= 1}
            aria-label={isPaused ? "Resume slideshow" : "Pause slideshow"}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-600 transition-colors hover:border-slate-300 hover:text-[#22203e] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
          >
            {isPaused ? (
              <Play className="h-3 w-3 fill-current" />
            ) : (
              <Pause className="h-3 w-3 fill-current" />
            )}
            {isPaused ? "Play" : "Pause"}
          </button>
        </div>

        <div className="space-y-4 p-5">
          {/* One highlight at a time */}
          {currentHighlight ? (
            <article
              key={`${currentHighlight.link}-${currentIndex}`}
              className="group space-y-4 animate-in fade-in duration-500"
            >
              <a
                href={currentHighlight.link}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Open ${currentHighlight.title}`}
                className="relative block aspect-[4/3] w-full overflow-hidden rounded-xl bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#23a2b3] focus-visible:ring-offset-2"
              >
                <img
                  src={currentHighlight.image}
                  alt={currentHighlight.title}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                />
                <span className="absolute bottom-3 right-3 flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#22203e] transition-colors group-hover:bg-[#e34060] group-hover:text-white">
                  <ArrowUpRight className="h-4 w-4" strokeWidth={2.5} />
                </span>
              </a>

              <div className="space-y-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#23a2b3]">
                  Music · Creativity · Inspiration
                </p>
                <a
                  href={currentHighlight.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block"
                >
                  <h4 className="line-clamp-2 min-h-[2.9rem] text-[17px] font-bold leading-snug tracking-tight text-[#22203e] transition-colors group-hover:text-[#e34060]">
                    {currentHighlight.title}
                  </h4>
                </a>
              </div>

              <a
                href={currentHighlight.link}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full bg-[#22203e] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#2f2c55]"
              >
                Explore More
                <ChevronRight className="h-4 w-4" />
              </a>
            </article>
          ) : (
            <div className="flex h-56 flex-col items-center justify-center rounded-xl bg-slate-50 text-center">
              <Sparkles className="mb-3 h-8 w-8 text-slate-300" />
              <p className="text-sm font-bold text-[#22203e]">
                Fresh highlights coming soon
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Check back for our latest music highlights.
              </p>
            </div>
          )}

          {/* Controls */}
          {totalHighlights > 1 && (
            <div className="flex items-center justify-between gap-3 border-t border-slate-100 pt-4">
              <div className="flex min-w-0 items-center gap-3">
                <span className="text-xs font-bold tabular-nums text-[#22203e]">
                  {String(currentIndex + 1).padStart(2, "0")}
                  <span className="font-semibold text-slate-400">
                    {" "}
                    / {String(totalHighlights).padStart(2, "0")}
                  </span>
                </span>

                <div className="flex items-center gap-1.5">
                  {highlights.map((highlight, index) => (
                    <button
                      key={`${highlight.link}-${index}`}
                      type="button"
                      onClick={() => setCurrentIndex(index)}
                      aria-label={`Show highlight ${index + 1}`}
                      aria-current={index === currentIndex ? "true" : undefined}
                      className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                        index === currentIndex
                          ? "w-6 bg-[#e34060]"
                          : "w-1.5 bg-slate-300 hover:bg-slate-400"
                      }`}
                    />
                  ))}
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={showPrevious}
                  aria-label="Previous highlight"
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 text-slate-600 transition-colors hover:border-slate-300 hover:text-[#22203e] cursor-pointer"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={showNext}
                  aria-label="Next highlight"
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-[#22203e] text-white transition-colors hover:bg-[#2f2c55] cursor-pointer"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          <p className="text-center text-[11px] font-medium text-slate-400">
            {isPaused ? "Slideshow paused" : "Changes automatically every 5 seconds"}
          </p>
        </div>
      </section>
    </aside>
  );
};