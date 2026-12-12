import { useState } from 'react';
import { Calendar, MapPin, Users, Pencil, Trash2, PlusCircle, Ticket } from 'lucide-react';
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
  concert: 'bg-purple-500/15 text-purple-300 border-purple-500/30',
  conference: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  sports: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  theatre: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
};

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

  const badgeStyle =
    CATEGORY_COLORS[event.category.toLowerCase()] ??
    'bg-slate-700/40 text-slate-300 border-slate-600';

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
    <div className="bg-slate-900/90 border border-slate-800 hover:border-slate-700 rounded-2xl p-5 flex flex-col justify-between transition shadow-lg">
      <div>
        <div className="flex items-start justify-between gap-2 mb-3">
          <span className={`px-2.5 py-0.5 text-xs font-medium rounded-full border capitalize ${badgeStyle}`}>
            {event.category}
          </span>
          <span className="text-xs font-mono text-slate-400 bg-slate-950 px-2 py-0.5 rounded border border-slate-800">
            {event.eventCode}
          </span>
        </div>

        <h3 className="text-lg font-bold text-white mb-2 leading-snug">{event.name}</h3>

        <div className="space-y-1.5 text-sm text-slate-400 mb-4">
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-indigo-400 shrink-0" />
            <span className="truncate">{event.venue}</span>
          </div>
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-indigo-400 shrink-0" />
            <span>{new Date(event.dateTime).toLocaleString()}</span>
          </div>
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-indigo-400 shrink-0" />
            <span className={isSoldOut ? 'text-rose-400 font-medium' : 'text-slate-300'}>
              {isSoldOut ? 'Sold Out' : `${event.seatsAvailable} seats available`}
            </span>
          </div>
        </div>
      </div>

      <div className="pt-4 border-t border-slate-800 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <span className="text-xs text-slate-400 block">Price / ticket</span>
            <span className="text-xl font-bold text-white">${event.ticketPrice.toFixed(2)}</span>
          </div>

          <div className="flex items-center gap-2">
            <input
              type="number"
              min={1}
              max={Math.max(1, event.seatsAvailable)}
              value={tickets}
              disabled={bookDisabled}
              onChange={(e) => setTickets(Math.max(1, parseInt(e.target.value, 10) || 1))}
              aria-label={`Ticket count for ${event.name}`}
              className="w-16 px-2.5 py-2 bg-slate-950 border border-slate-800 rounded-xl text-sm text-center text-white disabled:opacity-40"
            />
            <button
              type="button"
              disabled={bookDisabled}
              onClick={handleBook}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-800 disabled:text-slate-500 text-white text-sm font-semibold flex items-center gap-1.5 transition cursor-pointer disabled:cursor-not-allowed"
            >
              <Ticket className="w-4 h-4" />
              {isPast ? 'Ended' : isSoldOut ? 'Sold Out' : booking ? 'Booking...' : 'Book'}
            </button>
          </div>
        </div>

        {isAdmin && (
          <div className="flex items-center gap-2 pt-2 border-t border-slate-800/70">
            <button
              type="button"
              onClick={() => onEdit(event)}
              className="flex-1 py-1.5 px-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 flex items-center justify-center gap-1 cursor-pointer"
            >
              <Pencil className="w-3.5 h-3.5" />
              Edit
            </button>
            <button
              type="button"
              onClick={() => onAddSeats(event)}
              className="flex-1 py-1.5 px-2.5 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-xs text-emerald-300 flex items-center justify-center gap-1 cursor-pointer"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              + Seats
            </button>
            <button
              type="button"
              onClick={() => onDelete(event.id)}
              className="py-1.5 px-2.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-xs text-rose-300 flex items-center justify-center cursor-pointer"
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
