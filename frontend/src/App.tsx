import { useCallback, useEffect, useState } from 'react';
import {
  CalendarDays,
  LogOut,
  Plus,
  ShieldCheck,
  Ticket,
  BookmarkCheck,
  Sun,
  Moon,
} from 'lucide-react';
import { api } from './api/client';
import { BookingWithEvent, Event, SearchFilters, User } from './types';
import { AuthView } from './components/AuthView';
import { SearchFilterBar } from './components/SearchFilterBar';
import { EventCard } from './components/EventCard';
import { MyBookingsView } from './components/MyBookingsView';
import { AdminEventModal } from './components/AdminEventModal';

export function App() {
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const saved = localStorage.getItem('eventhub_theme');
    return saved === 'light' ? 'light' : 'dark';
  });
  const [user, setUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('eventhub_user');
    return saved ? (JSON.parse(saved) as User) : null;
  });
  const [tab, setTab] = useState<'events' | 'bookings'>('events');
  const [events, setEvents] = useState<Event[]>([]);
  const [bookings, setBookings] = useState<BookingWithEvent[]>([]);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const [showEventModal, setShowEventModal] = useState(false);
  const [editingEvent, setEditingEvent] = useState<Event | null>(null);
  const [seatsTarget, setSeatsTarget] = useState<Event | null>(null);
  const [seatsToAdd, setSeatsToAdd] = useState('25');

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    localStorage.setItem('eventhub_theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const notify = (type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 4000);
  };

  const loadEvents = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const res = await api.getUpcomingEvents();
      setEvents(res.events);
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to load events');
    } finally {
      setLoading(false);
    }
  }, [user]);

  const loadBookings = useCallback(async () => {
    if (!user) return;
    try {
      const res = await api.getMyBookings();
      setBookings(res.bookings);
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to load bookings');
    }
  }, [user]);

  useEffect(() => {
    if (user) {
      loadEvents();
      loadBookings();
    }
  }, [user, loadEvents, loadBookings]);

  const handleAuthSuccess = (loggedInUser: User, token: string) => {
    localStorage.setItem('eventhub_token', token);
    localStorage.setItem('eventhub_user', JSON.stringify(loggedInUser));
    setUser(loggedInUser);
    setTab('events');
  };

  const handleLogout = () => {
    localStorage.removeItem('eventhub_token');
    localStorage.removeItem('eventhub_user');
    setUser(null);
    setEvents([]);
    setBookings([]);
  };

  const handleSearch = async (filters: SearchFilters) => {
    setLoading(true);
    try {
      const res = await api.searchEvents(filters);
      setEvents(res.events);
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Search failed');
    } finally {
      setLoading(false);
    }
  };

  const handleBook = async (eventId: number, tickets: number) => {
    try {
      await api.bookTickets(eventId, tickets);
      notify('success', `Booked ${tickets} ${tickets === 1 ? 'ticket' : 'tickets'} successfully!`);
      await Promise.all([loadEvents(), loadBookings()]);
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Booking failed');
    }
  };

  const handleCancelBooking = async (bookingId: number) => {
    try {
      await api.cancelBooking(bookingId);
      notify('success', 'Booking cancelled and seats returned.');
      await Promise.all([loadEvents(), loadBookings()]);
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Cancellation failed');
    }
  };

  const handleSaveEvent = async (payload: {
    eventCode: string;
    name: string;
    venue: string;
    category: string;
    dateTime: string;
    ticketPrice: number;
    seatsAvailable: number;
  }) => {
    if (editingEvent) {
      await api.updateEvent(editingEvent.id, payload);
      notify('success', 'Event updated successfully.');
    } else {
      await api.createEvent(payload);
      notify('success', 'Event created successfully.');
    }
    await loadEvents();
  };

  const handleDeleteEvent = async (eventId: number) => {
    try {
      await api.deleteEvent(eventId);
      notify('success', 'Event deleted.');
      await loadEvents();
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Delete failed');
    }
  };

  const handleAddSeatsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!seatsTarget) return;
    try {
      await api.addSeats(seatsTarget.id, Number(seatsToAdd));
      notify('success', `Added ${seatsToAdd} seats to ${seatsTarget.name}.`);
      setSeatsTarget(null);
      await loadEvents();
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to add seats');
    }
  };

  if (!user) {
    return <AuthView onSuccess={handleAuthSuccess} theme={theme} onToggleTheme={toggleTheme} />;
  }

  const isAdmin = user.role === 'admin';

  return (
    <div className="min-h-screen bg-stone-50 dark:bg-zinc-950 text-stone-900 dark:text-zinc-100 transition-colors">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-white/85 dark:bg-zinc-950/85 backdrop-blur border-b border-stone-200 dark:border-zinc-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-teal-500/15 border border-teal-500/30 text-teal-600 dark:text-teal-400">
              <Ticket className="w-5 h-5" />
            </div>
            <span className="text-lg font-bold tracking-tight text-stone-900 dark:text-white">
              EventHub
            </span>
          </div>

          <nav className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setTab('events')}
              className={`px-3.5 py-2 rounded-xl text-sm font-medium flex items-center gap-1.5 transition cursor-pointer ${
                tab === 'events'
                  ? 'bg-teal-600 text-white'
                  : 'text-stone-600 dark:text-zinc-400 hover:text-stone-900 dark:hover:text-white hover:bg-stone-100 dark:hover:bg-zinc-900'
              }`}
            >
              <CalendarDays className="w-4 h-4" />
              Upcoming Events
            </button>
            <button
              type="button"
              onClick={() => setTab('bookings')}
              className={`px-3.5 py-2 rounded-xl text-sm font-medium flex items-center gap-1.5 transition cursor-pointer ${
                tab === 'bookings'
                  ? 'bg-teal-600 text-white'
                  : 'text-stone-600 dark:text-zinc-400 hover:text-stone-900 dark:hover:text-white hover:bg-stone-100 dark:hover:bg-zinc-900'
              }`}
            >
              <BookmarkCheck className="w-4 h-4" />
              My Bookings
              {bookings.filter((b) => b.status === 'confirmed').length > 0 && (
                <span className="ml-1 px-1.5 py-0.5 text-xs rounded-full bg-teal-500/20 text-teal-700 dark:text-teal-200">
                  {bookings.filter((b) => b.status === 'confirmed').length}
                </span>
              )}
            </button>
          </nav>

          <div className="flex items-center gap-2.5">
            {isAdmin && (
              <button
                type="button"
                onClick={() => {
                  setEditingEvent(null);
                  setShowEventModal(true);
                }}
                className="px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-sm font-semibold flex items-center gap-1.5 transition cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span className="hidden sm:inline">New Event</span>
              </button>
            )}

            <button
              type="button"
              onClick={toggleTheme}
              title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              className="p-2 rounded-xl bg-stone-100 hover:bg-stone-200 dark:bg-zinc-900 dark:hover:bg-zinc-800 border border-stone-200 dark:border-zinc-800 text-stone-600 dark:text-zinc-300 hover:text-teal-600 dark:hover:text-teal-400 transition cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-stone-100 dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 text-xs">
              {isAdmin && <ShieldCheck className="w-4 h-4 text-amber-500 dark:text-amber-400" />}
              <span className="text-stone-800 dark:text-zinc-200 font-medium">{user.name}</span>
              <span className="text-stone-500 dark:text-zinc-500 uppercase">{user.role}</span>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="p-2 rounded-xl bg-stone-100 hover:bg-stone-200 dark:bg-zinc-900 dark:hover:bg-zinc-800 border border-stone-200 dark:border-zinc-800 text-stone-500 dark:text-zinc-400 hover:text-stone-900 dark:hover:text-white transition cursor-pointer"
              title="Sign out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50">
          <div
            className={`px-4 py-3 rounded-xl shadow-2xl border text-sm font-medium ${
              toast.type === 'success'
                ? 'bg-teal-50 border-teal-300 text-teal-800 dark:bg-teal-950/95 dark:border-teal-500/40 dark:text-teal-200'
                : 'bg-rose-50 border-rose-300 text-rose-800 dark:bg-rose-950/95 dark:border-rose-500/40 dark:text-rose-200'
            }`}
          >
            {toast.message}
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {tab === 'events' ? (
          <>
            <div className="mb-6">
              <h1 className="text-2xl sm:text-3xl font-bold text-stone-900 dark:text-white">
                Upcoming Events
              </h1>
              <p className="text-sm text-stone-500 dark:text-zinc-400 mt-1">
                Discover concerts, conferences, sports, and theatre shows near you.
              </p>
            </div>

            <SearchFilterBar onSearch={handleSearch} onReset={loadEvents} />

            {loading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {[1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="h-64 rounded-2xl bg-stone-200/70 dark:bg-zinc-900/60 border border-stone-200 dark:border-zinc-800 animate-pulse"
                  />
                ))}
              </div>
            ) : events.length === 0 ? (
              <div className="bg-white dark:bg-zinc-900/70 border border-stone-200 dark:border-zinc-800 rounded-2xl p-12 text-center shadow-sm">
                <p className="text-stone-700 dark:text-zinc-300 font-medium">
                  No matching events found
                </p>
                <p className="text-sm text-stone-500 dark:text-zinc-500 mt-1">
                  Try adjusting your search filters or reset to view all upcoming events.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {events.map((ev) => (
                  <EventCard
                    key={ev.id}
                    event={ev}
                    isAdmin={isAdmin}
                    onBook={handleBook}
                    onEdit={(e) => {
                      setEditingEvent(e);
                      setShowEventModal(true);
                    }}
                    onDelete={handleDeleteEvent}
                    onAddSeats={(e) => {
                      setSeatsTarget(e);
                      setSeatsToAdd('25');
                    }}
                  />
                ))}
              </div>
            )}
          </>
        ) : (
          <>
            <div className="mb-6">
              <h1 className="text-2xl sm:text-3xl font-bold text-stone-900 dark:text-white">
                My Bookings
              </h1>
              <p className="text-sm text-stone-500 dark:text-zinc-400 mt-1">
                View your confirmed reservations or cancel upcoming tickets.
              </p>
            </div>
            <MyBookingsView bookings={bookings} onCancel={handleCancelBooking} />
          </>
        )}
      </main>

      {/* Admin Create/Edit Event Modal */}
      {showEventModal && (
        <AdminEventModal
          event={editingEvent}
          onClose={() => {
            setShowEventModal(false);
            setEditingEvent(null);
          }}
          onSave={handleSaveEvent}
        />
      )}

      {/* Admin Add Seats Modal */}
      {seatsTarget && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleAddSeatsSubmit}
            className="w-full max-w-sm bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 rounded-2xl p-6 shadow-2xl space-y-4"
          >
            <h2 className="text-lg font-bold text-stone-900 dark:text-white">
              Add Seats — {seatsTarget.name}
            </h2>
            <p className="text-xs text-stone-500 dark:text-zinc-400">
              Current seats available: {seatsTarget.seatsAvailable}
            </p>
            <input
              type="number"
              min="1"
              step="1"
              required
              value={seatsToAdd}
              onChange={(e) => setSeatsToAdd(e.target.value)}
              className="w-full px-3 py-2 bg-stone-50 dark:bg-zinc-950 border border-stone-200 dark:border-zinc-800 rounded-xl text-sm text-stone-900 dark:text-white"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setSeatsTarget(null)}
                className="px-4 py-2 rounded-xl bg-stone-100 hover:bg-stone-200 dark:bg-zinc-800 text-sm text-stone-700 dark:text-zinc-300 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-500 text-sm font-semibold text-white cursor-pointer"
              >
                Add Seats
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

export default App;
