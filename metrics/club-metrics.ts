import { BookingType, Club, Player } from '@prisma/client';
import { BookingWithPlayer, ClubMetric } from './types';

function roundTwo(value: number): number {
  return Math.round(value * 100) / 100;
}

function makeEmptyBreakdown(): Record<BookingType, number> {
  return {
    open_play: 0,
    league: 0,
    lesson: 0,
    clinic: 0,
    private_lesson: 0,
    tournament: 0,
    court_rental: 0,
    membership: 0,
  };
}

export function computeClubMetrics(club: Club, players: Player[], bookings: BookingWithPlayer[]): ClubMetric {
  const totalBookings = bookings.length;
  const uniquePlayers = new Set(bookings.map((booking) => booking.playerId).filter(Boolean)).size;

  const revenueEstimate = roundTwo(
    bookings.reduce((sum, booking) => sum + (booking.revenueEstimate ?? 0), 0)
  );

  const bookingTypeBreakdown = makeEmptyBreakdown();
  for (const booking of bookings) {
    bookingTypeBreakdown[booking.bookingType] += 1;
  }

  const repeatEligiblePlayers = new Map<string, number>();
  for (const booking of bookings) {
    if (!booking.playerId) {
      continue;
    }

    const count = repeatEligiblePlayers.get(booking.playerId) ?? 0;
    repeatEligiblePlayers.set(booking.playerId, count + 1);
  }

  const repeatBookingCount = Array.from(repeatEligiblePlayers.values()).reduce((sum, count) => {
    if (count <= 1) {
      return sum;
    }
    return sum + (count - 1);
  }, 0);

  const memberCount = players.filter((player) => player.memberStatus === 'member').length;
  const nonMemberCount = players.length - memberCount;

  const earliestStart = bookings.length > 0 ? Math.min(...bookings.map((booking) => booking.startAt.getTime())) : 0;
  const latestEnd = bookings.length > 0 ? Math.max(...bookings.map((booking) => booking.endAt.getTime())) : 0;
  const periodHours = Math.max((latestEnd - earliestStart) / (1000 * 60 * 60), 1);
  const occupiedCourtHours = bookings.reduce((sum, booking) => {
    return sum + Math.max((booking.endAt.getTime() - booking.startAt.getTime()) / (1000 * 60 * 60), 0);
  }, 0);

  const courtUtilizationEstimate = roundTwo(
    Math.min(1, occupiedCourtHours / Math.max(club.totalCourts * periodHours, 1))
  );

  return {
    totalBookings,
    uniquePlayers,
    revenueEstimate,
    courtUtilizationEstimate,
    memberVsNonMemberRatio: {
      member: memberCount,
      nonMember: nonMemberCount,
      ratio: nonMemberCount > 0 ? roundTwo(memberCount / nonMemberCount) : null,
    },
    bookingTypeBreakdown,
    repeatBookingRate: totalBookings > 0 ? roundTwo(repeatBookingCount / totalBookings) : 0,
  };
}
