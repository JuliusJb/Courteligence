import { BookingWithPlayer, DashboardFilters } from '@/lib/types/entities';
import { getMockStore } from '@/mock/data';
import { applyBookingFilters, withLatency } from './_shared';

export async function getBookings(clubId: string, filters?: DashboardFilters): Promise<BookingWithPlayer[]> {
  const store = getMockStore();

  const base = store.bookings.filter((booking) => booking.clubId === clubId);
  const filtered = applyBookingFilters(base, filters);

  const result = filtered
    .map((booking) => {
      const player = booking.playerId
        ? store.players.find((candidate) => candidate.id === booking.playerId)
        : undefined;

      return {
        ...booking,
        playerName: player ? `${player.firstName} ${player.lastName}` : undefined,
        playerEmail: player?.email,
      };
    })
    .sort((a, b) => new Date(b.startAt).getTime() - new Date(a.startAt).getTime());

  return withLatency(result);
}
