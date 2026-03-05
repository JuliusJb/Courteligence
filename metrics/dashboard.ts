import { BookingType } from '@prisma/client';
import { computeClubMetrics } from './club-metrics';
import { computePlayerMetrics } from './player-metrics';
import { DashboardMetrics, MetricsComputationInput } from './types';

function roundTwo(value: number): number {
  return Math.round(value * 100) / 100;
}

export function computeDashboardMetrics(input: MetricsComputationInput): DashboardMetrics {
  const { club, players, bookings } = input;

  const clubMetrics = computeClubMetrics(club, players, bookings);
  const playerMetrics = computePlayerMetrics(players, bookings);

  const revenueByDate = new Map<string, number>();
  for (const booking of bookings) {
    const dateKey = booking.startAt.toISOString().slice(0, 10);
    revenueByDate.set(dateKey, (revenueByDate.get(dateKey) ?? 0) + (booking.revenueEstimate ?? 0));
  }

  const revenueSeries = Array.from(revenueByDate.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, revenue]) => ({ date, revenue: roundTwo(revenue) }));

  const bookingTypePie = (Object.keys(clubMetrics.bookingTypeBreakdown) as BookingType[]).map((type) => ({
    type,
    value: clubMetrics.bookingTypeBreakdown[type],
  }));

  const primeVsOffPeak = bookings.reduce(
    (acc, booking) => {
      const revenue = booking.revenueEstimate ?? 0;
      if (booking.isPrimeTime) {
        acc.primeBookings += 1;
        acc.primeRevenue += revenue;
      } else {
        acc.offPeakBookings += 1;
        acc.offPeakRevenue += revenue;
      }
      return acc;
    },
    {
      primeBookings: 0,
      offPeakBookings: 0,
      primeRevenue: 0,
      offPeakRevenue: 0,
    }
  );

  const topPlayersByLtv = [...playerMetrics]
    .sort((a, b) => b.lifetimeValue - a.lifetimeValue)
    .slice(0, 10);

  return {
    clubMetrics,
    playerMetrics,
    revenueSeries,
    bookingTypePie,
    primeVsOffPeak: {
      primeBookings: primeVsOffPeak.primeBookings,
      offPeakBookings: primeVsOffPeak.offPeakBookings,
      primeRevenue: roundTwo(primeVsOffPeak.primeRevenue),
      offPeakRevenue: roundTwo(primeVsOffPeak.offPeakRevenue),
    },
    topPlayersByLtv,
  };
}
