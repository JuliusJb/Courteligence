import { Player } from '@prisma/client';
import { BookingWithPlayer, PlayerMetric } from './types';

function roundTwo(value: number): number {
  return Math.round(value * 100) / 100;
}

export function computePlayerMetrics(players: Player[], bookings: BookingWithPlayer[]): PlayerMetric[] {
  const bookingsByPlayer = new Map<string, BookingWithPlayer[]>();

  for (const booking of bookings) {
    if (!booking.playerId) {
      continue;
    }

    const existing = bookingsByPlayer.get(booking.playerId) ?? [];
    existing.push(booking);
    bookingsByPlayer.set(booking.playerId, existing);
  }

  return players.map((player) => {
    const playerBookings = bookingsByPlayer.get(player.id) ?? [];
    const totalBookings = playerBookings.length;

    const lifetimeValue = roundTwo(
      playerBookings.reduce((sum, booking) => sum + (booking.revenueEstimate ?? 0), 0)
    );

    const primeBookings = playerBookings.filter((booking) => booking.isPrimeTime).length;
    const lastActivity =
      playerBookings.length > 0
        ? new Date(Math.max(...playerBookings.map((booking) => booking.endAt.getTime())))
        : null;

    return {
      playerId: player.id,
      fullName: `${player.firstName} ${player.lastName}`.trim(),
      email: player.email ?? undefined,
      memberStatus: player.memberStatus,
      totalBookings,
      lifetimeValue,
      avgSpendPerBooking: totalBookings > 0 ? roundTwo(lifetimeValue / totalBookings) : 0,
      repeatRate: totalBookings > 1 ? roundTwo((totalBookings - 1) / totalBookings) : 0,
      primeTimeShare: totalBookings > 0 ? roundTwo(primeBookings / totalBookings) : 0,
      lastActivityDate: lastActivity,
    };
  });
}
