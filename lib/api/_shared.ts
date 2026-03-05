import { Booking, DashboardFilters } from '@/lib/types/entities';
import { inDateRange } from '@/lib/utils/time';

export const API_LATENCY_MS = 120;

export async function withLatency<T>(value: T, latencyMs = API_LATENCY_MS): Promise<T> {
  await new Promise((resolve) => setTimeout(resolve, latencyMs));
  return value;
}

export function applyBookingFilters(bookings: Booking[], filters?: DashboardFilters): Booking[] {
  if (!filters) {
    return bookings;
  }

  return bookings.filter((booking) => {
    if (!inDateRange(booking.startAt, filters.startDate, filters.endDate)) {
      return false;
    }

    if (filters.bookingType && filters.bookingType !== 'all' && booking.bookingType !== filters.bookingType) {
      return false;
    }

    if (filters.bookingStatus && filters.bookingStatus !== 'all' && booking.status !== filters.bookingStatus) {
      return false;
    }

    if (filters.primeTime === 'prime' && !booking.isPrimeTime) {
      return false;
    }

    if (filters.primeTime === 'off' && booking.isPrimeTime) {
      return false;
    }

    return true;
  });
}
