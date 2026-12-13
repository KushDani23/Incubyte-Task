import { Calendar, MapPin, XCircle, CheckCircle2, Ban } from 'lucide-react';
import { BookingWithEvent } from '../types';

interface MyBookingsViewProps {
  bookings: BookingWithEvent[];
  onCancel: (bookingId: number) => Promise<void>;
}

export function MyBookingsView({ bookings, onCancel }: MyBookingsViewProps) {
  if (bookings.length === 0) {
    return (
      <div className="bg-white dark:bg-zinc-900/70 border border-stone-200 dark:border-zinc-800 rounded-2xl p-12 text-center shadow-sm">
        <p className="text-stone-700 dark:text-zinc-300 font-medium mb-1">No bookings yet</p>
        <p className="text-sm text-stone-500 dark:text-zinc-500">
          Head over to Upcoming Events to reserve your first tickets.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {bookings.map((b) => {
        const isConfirmed = b.status === 'confirmed';
        const isPast = new Date(b.eventDateTime).getTime() <= Date.now();
        const canCancel = isConfirmed && !isPast;

        return (
          <div
            key={b.id}
            className="bg-white dark:bg-zinc-900/90 border border-stone-200 dark:border-zinc-800 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm"
          >
            <div className="space-y-1.5">
              <div className="flex items-center gap-2.5 flex-wrap">
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium border ${
                    isConfirmed
                      ? 'bg-teal-500/10 text-teal-700 border-teal-500/30 dark:bg-teal-500/15 dark:text-teal-300'
                      : 'bg-rose-500/10 text-rose-700 border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300'
                  }`}
                >
                  {isConfirmed ? (
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  ) : (
                    <Ban className="w-3.5 h-3.5" />
                  )}
                  {b.status}
                </span>
                <span className="text-xs font-mono text-stone-500 dark:text-zinc-400">
                  {b.eventCode}
                </span>
              </div>

              <h3 className="text-lg font-bold text-stone-900 dark:text-white">{b.eventName}</h3>

              <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-stone-600 dark:text-zinc-400">
                <span className="flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                  {b.venue}
                </span>
                <span className="flex items-center gap-1.5">
                  <Calendar className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                  {new Date(b.eventDateTime).toLocaleString()}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1 text-sm text-stone-600 dark:text-zinc-400">
                <span>Booked on {new Date(b.bookedAt).toLocaleString()}</span>
                <span className="text-stone-400 dark:text-zinc-600">&bull;</span>
                <span className="px-2.5 py-0.5 rounded-lg font-semibold bg-stone-100 text-stone-800 border border-stone-300 dark:bg-zinc-800 dark:text-zinc-100 dark:border-zinc-700">
                  {b.tickets} {b.tickets === 1 ? 'Ticket' : 'Tickets'}
                </span>
                <span className="text-stone-400 dark:text-zinc-600">&bull;</span>
                <span className="px-2.5 py-0.5 rounded-lg font-bold bg-teal-50 text-teal-800 border border-teal-200 dark:bg-teal-500/15 dark:text-teal-300 dark:border-teal-500/30">
                  Total ${b.totalPrice.toFixed(2)}
                </span>
              </div>
            </div>

            {canCancel && (
              <button
                type="button"
                onClick={() => onCancel(b.id)}
                className="px-4 py-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-600 dark:text-rose-300 text-sm font-medium flex items-center gap-1.5 self-start sm:self-center cursor-pointer transition"
              >
                <XCircle className="w-4 h-4" />
                Cancel Booking
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}
