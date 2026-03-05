import { Booking } from '@prisma/client';
import { BookingMetric } from './types';

function roundTwo(value: number): number {
  return Math.round(value * 100) / 100;
}

export function computeSingleBookingMetric(booking: Booking): BookingMetric {
  const durationHours = Math.max(
    (booking.endAt.getTime() - booking.startAt.getTime()) / (1000 * 60 * 60),
    0.01
  );

  const fillRate =
    booking.capacity && booking.capacity > 0 && booking.enrolled !== null && booking.enrolled !== undefined
      ? roundTwo(booking.enrolled / booking.capacity)
      : null;

  return {
    bookingId: booking.id,
    fillRate,
    revenuePerHour: roundTwo((booking.revenueEstimate ?? 0) / durationHours),
    peakTimeDensity: booking.isPrimeTime ? 1 : 0,
  };
}

export function computeBookingMetrics(bookings: Booking[]): BookingMetric[] {
  return bookings.map((booking) => computeSingleBookingMetric(booking));
}
