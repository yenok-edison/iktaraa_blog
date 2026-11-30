import React, { useEffect } from "react";
import type { MusicEvent } from "../../features/blog/data/blogs.ts";
import {
  X,
  Calendar,
  MapPin,
  Clock,
  Ticket,
  Users,
  ArrowUpRight,
} from "lucide-react";

interface EventModalProps {
  event: MusicEvent | null;
  onClose: () => void;
  /** No longer used: registration now happens on the event's own page. Kept optional so existing callers still compile. */
  onConfirm?: (eventTitle: string, attendeeName: string) => void;
}

/**
 * Resolves the registration link from the event record.
 * Checks the common field names; tell me the real one and this can be simplified.
 */
const getEventLink = (event: MusicEvent): string | undefined => {
  const e = event as MusicEvent & {
    url?: string;
    link?: string;
    registerUrl?: string;
    registrationUrl?: string;
    ticketUrl?: string;
  };
  return (
    e.registrationUrl || e.registerUrl || e.ticketUrl || e.link || e.url || undefined
  );
};

const DetailRow: React.FC<{
  icon: React.ReactNode;
  label: string;
  children: React.ReactNode;
}> = ({ icon, label, children }) => (
  <div className="flex items-start gap-3.5">
    <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-[#23a2b3]">
      {icon}
    </span>
    <div className="min-w-0">
      <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
        {label}
      </p>
      <p className="text-sm font-semibold leading-snug text-[#22203e]">
        {children}
      </p>
    </div>
  </div>
);

export const EventModal: React.FC<EventModalProps> = ({ event, onClose }) => {
  // Close on Escape
  useEffect(() => {
    if (!event) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [event, onClose]);

  if (!event) return null;

  const link = getEventLink(event);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#22203e]/70 p-4 backdrop-blur-xs animate-in fade-in"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="event-modal-title"
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-lg overflow-hidden rounded-3xl bg-white"
      >
        {/* Header */}
        <div className="relative bg-[#22203e] px-6 pb-7 pt-6 sm:px-8 sm:pt-8">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="absolute right-4 top-4 rounded-full border border-white/15 bg-white/10 p-2 text-slate-200 transition-colors hover:bg-white/20 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>

          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-[#7fd6e0]">
            <Ticket className="h-3.5 w-3.5" />
            Upcoming event
          </span>

          <h3
            id="event-modal-title"
            className="mt-4 pr-8 text-2xl font-bold leading-tight tracking-tight text-white"
          >
            {event.title}
          </h3>

          <p className="mt-2 text-sm font-medium text-slate-300">
            {event.city}
            {event.genre ? ` · ${event.genre}` : ""}
          </p>
        </div>

        {/* Details */}
        <div className="space-y-5 px-6 py-6 sm:px-8">
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <DetailRow icon={<Calendar className="h-4 w-4" />} label="Date">
              {event.date}
            </DetailRow>
            <DetailRow icon={<Clock className="h-4 w-4" />} label="Time">
              {event.time}
            </DetailRow>
          </div>

          <DetailRow icon={<MapPin className="h-4 w-4" />} label="Venue">
            {event.location}
          </DetailRow>

          <div className="flex items-center justify-between gap-4 rounded-2xl border border-slate-200 px-4 py-3.5">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Pass price
              </p>
              <p className="text-lg font-bold text-[#22203e]">{event.price}</p>
            </div>
            {event.spotsLeft !== undefined && event.spotsLeft !== null && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#e34060]/10 px-3 py-1.5 text-xs font-semibold text-[#e34060]">
                <Users className="h-3.5 w-3.5" />
                Only {event.spotsLeft} seats left
              </span>
            )}
          </div>

          {/* Actions */}
          <div className="flex flex-col-reverse gap-3 pt-1 sm:flex-row sm:items-center sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              className="rounded-full border border-slate-200 px-6 py-2.5 text-sm font-semibold text-slate-600 transition-colors hover:border-slate-300 hover:text-[#22203e] cursor-pointer"
            >
              Close
            </button>

            {link ? (
              <a
                href={link}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-full bg-[#e34060] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#cf3454]"
              >
                Register for this event
                <ArrowUpRight className="h-4 w-4" />
              </a>
            ) : (
              <button
                type="button"
                disabled
                className="inline-flex cursor-not-allowed items-center justify-center gap-2 rounded-full bg-slate-200 px-6 py-2.5 text-sm font-semibold text-slate-500"
              >
                Registration link coming soon
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};