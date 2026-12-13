import { useState } from 'react';
import { Calendar, MapPin, Users, Pencil, Trash2, PlusCircle, Ticket, Minus, Plus } from 'lucide-react';
import { Event } from '../types';

interface EventCardProps {
  event: Event;
  isAdmin: boolean;
  onBook: (eventId: number, tickets: number) => Promise<void>;
  onEdit: (event: Event) => void;
  onDelete: (eventId: number) => void;
  onAddSeats: (event: Event) => void;
}

const CATEGORY_COLORS: Record<string, string> = {
  concert:
    'bg-fuchsia-500/10 text-fuchsia-700 border-fuchsia-500/30 dark:bg-fuchsia-500/15 dark:text-fuchsia-300',
  conference:
    'bg-cyan-500/10 text-cyan-700 border-cyan-500/30 dark:bg-cyan-500/15 dark:text-cyan-300',
  sports:
    'bg-emerald-500/10 text-emerald-700 border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300',
  theatre:
    'bg-amber-500/10 text-amber-700 border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300',
};

const MAX_TICKETS_PER_BOOKING = 20;

export function EventCard({
  event,
  isAdmin,
  onBook,
  onEdit,
  onDelete,
  onAddSeats,
}: EventCardProps) {
  const [tickets, setTickets] = useState(1);
  const [booking, setBooking] = useState(false);

  const isPast = new Date(event.dateTime).getTime() <= Date.now();
  const isSoldOut = event.seatsAvailable <= 0;
  const bookDisabled = isPast || isSoldOut || booking;
  const maxTickets = Math.min(MAX_TICKETS_PER_BOOKING, Math.max(1, event.seatsAvailable));

  const badgeStyle =
    CATEGORY_COLORS[event.category.toLowerCase()] ??
    'bg-stone-200/70 text-stone-700 border-stone-300 dark:bg-zinc-700/40 dark:text-zinc-300 dark:border-zinc-600';

  const handleDecrease = () => {
    setTickets((prev) => Math.max(1, prev - 1));
  };

  const handleIncrease = () => {
    setTickets((prev) => Math.min(maxTickets, prev + 1));
  };

  const handleBook = async () => {
    setBooking(true);
    try {
      await onBook(event.id, tickets);
      setTickets(1);
    } finally {
      setBooking(false);
    }
  };

  return (
    <div className="bg-white dark:bg-zinc-900/90 border border-stone-200 dark:border-zinc-800 hover:border-teal-400/60 dark:hover:border-teal-500/40 rounded-2xl p-5 flex flex-col justify-between transition shadow-md dark:shadow-lg">
      <div>
        <div className="flex items-start justify-between gap-2 mb-3">
          <span
            className={`px-2.5 py-0.5 text-xs font-medium rounded-full border capitalize ${badgeStyle}`}
          >
            {event.category}
          </span>
          <span className="text-xs font-mono text-stone-500 dark:text-zinc-400 bg-stone-100 dark:bg-zinc-950 px-2 py-0.5 rounded border border-stone-200 dark:border-zinc-800">
            {event.eventCode}
          </span>
        </div>

        <h3 className="text-lg font-bold text-stone-900 dark:text-white mb-2 leading-snug">
          {event.name}
        </h3>

        <div className="space-y-1.5 text-sm text-stone-600 dark:text-zinc-400 mb-4">
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
            <span className="truncate">{event.venue}</span>
          </div>
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
            <span>{new Date(event.dateTime).toLocaleString()}</span>
          </div>
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
            <span
              className={
                isSoldOut
                  ? 'text-rose-600 dark:text-rose-400 font-medium'
                  : 'text-stone-700 dark:text-zinc-300'
              }
            >
              {isSoldOut ? 'Sold Out' : `${event.seatsAvailable} seats available`}
            </span>
          </div>
        </div>
      </div>

      <div className="pt-4 border-t border-stone-200 dark:border-zinc-800 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <span className="text-xs text-stone-500 dark:text-zinc-400 block">Price / ticket</span>
            <span className="text-xl font-bold text-stone-900 dark:text-white">
              ${event.ticketPrice.toFixed(2)}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <div className="inline-flex items-center bg-stone-100 dark:bg-zinc-950 border border-stone-200 dark:border-zinc-800 rounded-xl overflow-hidden">
              <button
                type="button"
                onClick={handleDecrease}
                disabled={bookDisabled || tickets <= 1}
                aria-label={`Decrease tickets for ${event.name}`}
                className="px-2.5 py-2 text-stone-700 dark:text-zinc-200 hover:bg-stone-200 dark:hover:bg-zinc-800 disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <span
                aria-label={`Ticket count for ${event.name}`}
                className="w-8 text-center text-sm font-semibold text-stone-900 dark:text-white select-none"
              >
                {tickets}
              </span>
              <button
                type="button"
                onClick={handleIncrease}
                disabled={bookDisabled || tickets >= maxTickets}
                aria-label={`Increase tickets for ${event.name}`}
                className="px-2.5 py-2 text-stone-700 dark:text-zinc-200 hover:bg-stone-200 dark:hover:bg-zinc-800 disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>

            <button
              type="button"
              disabled={bookDisabled}
              onClick={handleBook}
              className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-500 disabled:bg-stone-200 dark:disabled:bg-zinc-800 disabled:text-stone-400 dark:disabled:text-zinc-500 text-white text-sm font-semibold flex items-center gap-1.5 transition cursor-pointer disabled:cursor-not-allowed"
            >
              <Ticket className="w-4 h-4" />
              {isPast ? 'Ended' : isSoldOut ? 'Sold Out' : booking ? 'Booking...' : 'Book'}
            </button>
          </div>
        </div>

        {isAdmin && (
          <div className="flex items-center gap-2 pt-2 border-t border-stone-200/80 dark:border-zinc-800/70">
            <button
              type="button"
              onClick={() => onEdit(event)}
              className="flex-1 py-1.5 px-2.5 rounded-lg bg-stone-100 hover:bg-stone-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-xs text-stone-700 dark:text-zinc-200 flex items-center justify-center gap-1 cursor-pointer"
            >
              <Pencil className="w-3.5 h-3.5" />
              Edit
            </button>
            <button
              type="button"
              onClick={() => onAddSeats(event)}
              className="flex-1 py-1.5 px-2.5 rounded-lg bg-teal-500/10 hover:bg-teal-500/20 border border-teal-500/30 text-xs text-teal-700 dark:text-teal-300 flex items-center justify-center gap-1 cursor-pointer"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              + Seats
            </button>
            <button
              type="button"
              onClick={() => onDelete(event.id)}
              className="py-1.5 px-2.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-xs text-rose-600 dark:text-rose-300 flex items-center justify-center cursor-pointer"
              title="Delete event"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
