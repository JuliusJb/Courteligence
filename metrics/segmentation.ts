import { Booking, Player } from '@prisma/client';
import { SegmentationTag } from './types';

export function buildPlayerSegmentationTags(players: Player[], bookings: Booking[]): SegmentationTag[] {
  const bookingsByPlayer = new Map<string, Booking[]>();

  for (const booking of bookings) {
    if (!booking.playerId) {
      continue;
    }

    const existing = bookingsByPlayer.get(booking.playerId) ?? [];
    existing.push(booking);
    bookingsByPlayer.set(booking.playerId, existing);
  }

  const tags: SegmentationTag[] = [];

  for (const player of players) {
    const playerBookings = bookingsByPlayer.get(player.id) ?? [];
    const bookingCount = playerBookings.length;
    const totalRevenue = playerBookings.reduce((sum, booking) => sum + (booking.revenueEstimate ?? 0), 0);

    if (bookingCount >= 8) {
      tags.push({ playerId: player.id, tag: 'high_frequency' });
    }
    if (totalRevenue >= 1000) {
      tags.push({ playerId: player.id, tag: 'high_ltv' });
    }
    if (player.memberStatus === 'member') {
      tags.push({ playerId: player.id, tag: 'member' });
    }
    if (bookingCount === 1) {
      tags.push({ playerId: player.id, tag: 'first_time' });
    }
  }

  return tags;
}
