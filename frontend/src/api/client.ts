import { Booking, BookingWithEvent, Event, SearchFilters, User } from '../types';

const API_BASE = import.meta.env.VITE_API_URL ?? '/api';

export interface AuthResponse {
  user: User;
  token: string;
}

class ApiClient {
  private getToken(): string | null {
    return localStorage.getItem('eventhub_token');
  }

  private async request<T>(path: string, options: RequestInit = {}): Promise<T> {
    const token = this.getToken();
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(options.headers as Record<string, string> | undefined),
    };

    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    const res = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers,
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || `Request failed with status ${res.status}`);
    }
    return data as T;
  }

  register(name: string, email: string, password: string): Promise<AuthResponse> {
    return this.request<AuthResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password }),
    });
  }

  login(email: string, password: string): Promise<AuthResponse> {
    return this.request<AuthResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  }

  getUpcomingEvents(): Promise<{ events: Event[] }> {
    return this.request<{ events: Event[] }>('/events');
  }

  searchEvents(filters: SearchFilters): Promise<{ events: Event[] }> {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== '') {
        params.set(key, String(value));
      }
    });
    const qs = params.toString();
    return this.request<{ events: Event[] }>(`/events/search${qs ? `?${qs}` : ''}`);
  }

  createEvent(payload: {
    eventCode: string;
    name: string;
    venue: string;
    category: string;
    dateTime: string;
    ticketPrice: number;
    seatsAvailable: number;
  }): Promise<{ event: Event }> {
    return this.request<{ event: Event }>('/events', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  updateEvent(
    id: number,
    payload: Partial<{
      eventCode: string;
      name: string;
      venue: string;
      category: string;
      dateTime: string;
      ticketPrice: number;
      seatsAvailable: number;
    }>
  ): Promise<{ event: Event }> {
    return this.request<{ event: Event }>(`/events/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  }

  deleteEvent(id: number): Promise<{ message: string }> {
    return this.request<{ message: string }>(`/events/${id}`, {
      method: 'DELETE',
    });
  }

  addSeats(id: number, seats: number): Promise<{ event: Event }> {
    return this.request<{ event: Event }>(`/events/${id}/add-seats`, {
      method: 'POST',
      body: JSON.stringify({ seats }),
    });
  }

  bookTickets(eventId: number, tickets: number): Promise<{ booking: Booking }> {
    return this.request<{ booking: Booking }>(`/events/${eventId}/book`, {
      method: 'POST',
      body: JSON.stringify({ tickets }),
    });
  }

  getMyBookings(): Promise<{ bookings: BookingWithEvent[] }> {
    return this.request<{ bookings: BookingWithEvent[] }>('/bookings/me');
  }

  cancelBooking(bookingId: number): Promise<{ booking: Booking }> {
    return this.request<{ booking: Booking }>(`/bookings/${bookingId}/cancel`, {
      method: 'POST',
    });
  }
}

export const api = new ApiClient();
