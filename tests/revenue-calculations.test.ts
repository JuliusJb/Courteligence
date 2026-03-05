import { BookingType } from '@prisma/client';
import { deriveRevenueEstimate } from '@/normalize/engine';

describe('revenue calculations', () => {
  it('uses enrolled for multi-seat program types', () => {
    expect(deriveRevenueEstimate(BookingType.league, 25, 4, 8)).toBe(100);
  });

  it('falls back to single quantity for court rentals and memberships', () => {
    expect(deriveRevenueEstimate(BookingType.court_rental, 75, undefined, 4)).toBe(75);
    expect(deriveRevenueEstimate(BookingType.membership, 120, undefined, 10)).toBe(120);
  });

  it('uses capacity when enrolled is missing and booking type is multi-seat', () => {
    expect(deriveRevenueEstimate(BookingType.clinic, 20, undefined, 6)).toBe(120);
  });
});
