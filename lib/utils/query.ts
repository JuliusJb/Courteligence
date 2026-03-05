import { BookingStatus, BookingType, DashboardFilters } from '@/lib/types/entities';

const bookingTypes: Array<BookingType> = [
  'open_play',
  'league',
  'lesson',
  'clinic',
  'private_lesson',
  'tournament',
  'court_rental',
  'membership',
];

const bookingStatuses: Array<BookingStatus> = ['open', 'sold_out', 'waitlist', 'completed', 'cancelled'];

function readParam(params: URLSearchParams, key: string): string | undefined {
  const value = params.get(key);
  if (!value || value.trim().length === 0) {
    return undefined;
  }
  return value;
}

export function parseFiltersFromSearchParams(params: URLSearchParams): DashboardFilters {
  const bookingTypeParam = readParam(params, 'bookingType');
  const bookingStatusParam = readParam(params, 'status');
  const primeTimeParam = readParam(params, 'primeTime');

  return {
    startDate: readParam(params, 'start'),
    endDate: readParam(params, 'end'),
    bookingType:
      bookingTypeParam === 'all' || (bookingTypeParam && bookingTypes.includes(bookingTypeParam as BookingType))
        ? (bookingTypeParam as BookingType | 'all')
        : 'all',
    bookingStatus:
      bookingStatusParam === 'all' ||
      (bookingStatusParam && bookingStatuses.includes(bookingStatusParam as BookingStatus))
        ? (bookingStatusParam as BookingStatus | 'all')
        : 'all',
    primeTime:
      primeTimeParam === 'prime' || primeTimeParam === 'off' || primeTimeParam === 'all'
        ? primeTimeParam
        : 'all',
  };
}

export function withUpdatedQuery(
  currentParams: URLSearchParams,
  updates: Record<string, string | undefined>
): string {
  const next = new URLSearchParams(currentParams);

  Object.entries(updates).forEach(([key, value]) => {
    if (!value || value === 'all') {
      next.delete(key);
    } else {
      next.set(key, value);
    }
  });

  return next.toString();
}
