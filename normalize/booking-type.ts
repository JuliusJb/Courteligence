import { BookingType, BookingStatus } from '@prisma/client';

const BOOKING_TYPE_MAP: Record<string, BookingType> = {
  open_play: BookingType.open_play,
  openplay: BookingType.open_play,
  'open play': BookingType.open_play,
  league: BookingType.league,
  lesson: BookingType.lesson,
  clinic: BookingType.clinic,
  private_lesson: BookingType.private_lesson,
  'private lesson': BookingType.private_lesson,
  tournament: BookingType.tournament,
  court_rental: BookingType.court_rental,
  'court rental': BookingType.court_rental,
  membership: BookingType.membership,
};

const BOOKING_STATUS_MAP: Record<string, BookingStatus> = {
  open: BookingStatus.open,
  sold_out: BookingStatus.sold_out,
  soldout: BookingStatus.sold_out,
  waitlist: BookingStatus.waitlist,
  completed: BookingStatus.completed,
  cancelled: BookingStatus.cancelled,
  canceled: BookingStatus.cancelled,
};

function normalizeValue(value: string): string {
  return value.trim().toLowerCase();
}

export function mapBookingType(rawBookingType: string): BookingType | null {
  if (!rawBookingType) {
    return null;
  }

  const normalized = normalizeValue(rawBookingType);
  return BOOKING_TYPE_MAP[normalized] ?? null;
}

export function mapBookingStatus(rawStatus: string): BookingStatus {
  if (!rawStatus) {
    return BookingStatus.open;
  }

  const normalized = normalizeValue(rawStatus);
  return BOOKING_STATUS_MAP[normalized] ?? BookingStatus.open;
}
