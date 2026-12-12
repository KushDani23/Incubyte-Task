import { Calendar, MapPin, XCircle, CheckCircle2, Ban } from 'lucide-react';
import { BookingWithEvent } from '../types';

interface MyBookingsViewProps {
  bookings: BookingWithEvent[];
  onCancel: (bookingId: number) => Promise<void>;
}

export function MyBookingsView({ bookings, onCancel }: MyBookingsViewProps) {
  if (bookings.length === 0) {
    return (
      <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-12 text-center">
        <p className="text-slate-300 font-medium mb-1">No bookings yet</p>
        <p className="text-sm text-slate-500">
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
            className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div className="space-y-1.5">
              <div className="flex items-center gap-2.5 flex-wrap">
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium border ${
                    isConfirmed
                      ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                      : 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                  }`}
                >
                  {isConfirmed ? (
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  ) : (
                    <Ban className="w-3.5 h-3.5" />
                  )}
                  {b.status}
                </span>
                <span className="text-xs font-mono text-slate-400">{b.eventCode}</span>
              </div>

              <h3 className="text-lg font-bold text-white">{b.eventName}</h3>

              <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-slate-400">
                <span className="flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-indigo-400" />
                  {b.venue}
                </span>
                <span className="flex items-center gap-1.5">
                  <Calendar className="w-4 h-4 text-indigo-400" />
                  {new Date(b.eventDateTime).toLocaleString()}
                </span>
              </div>

              <p className="text-xs text-slate-500">
                Booked on {new Date(b.bookedAt).toLocaleString()} &bull; {b.tickets}{' '}
                {b.tickets === 1 ? 'ticket' : 'tickets'} &bull; Total:{' '}
                <span className="text-slate-200 font-semibold">${b.totalPrice.toFixed(2)}</span>
              </p>
            </div>

            {canCancel && (
              <button
                type="button"
                onClick={() => onCancel(b.id)}
                className="px-4 py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-300 text-sm font-medium flex items-center gap-1.5 self-start sm:self-center cursor-pointer transition"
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
