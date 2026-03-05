import { BookingType } from '@prisma/client';
import { mapBookingType } from '@/normalize/booking-type';

describe('booking type enum mapping', () => {
  it('maps known values and variants to BookingType enum', () => {
    expect(mapBookingType('open_play')).toBe(BookingType.open_play);
    expect(mapBookingType('Open Play')).toBe(BookingType.open_play);
    expect(mapBookingType('private lesson')).toBe(BookingType.private_lesson);
    expect(mapBookingType('court rental')).toBe(BookingType.court_rental);
    expect(mapBookingType('membership')).toBe(BookingType.membership);
  });

  it('returns null for unknown booking type', () => {
    expect(mapBookingType('drop-in social')).toBeNull();
  });
});
