import { Player } from '@/lib/types/entities';
import { createMockId, getMockStore } from '@/mock/data';
import { withLatency } from './_shared';

export interface PlayerFilters {
  query?: string;
  memberStatus?: 'all' | 'member' | 'non_member' | 'dropin';
}

export async function getPlayers(clubId: string, filters?: PlayerFilters): Promise<Player[]> {
  const store = getMockStore();

  let players = store.players.filter((player) => player.clubId === clubId);

  if (filters?.memberStatus && filters.memberStatus !== 'all') {
    players = players.filter((player) => player.memberStatus === filters.memberStatus);
  }

  if (filters?.query) {
    const normalized = filters.query.trim().toLowerCase();
    players = players.filter((player) => {
      const fullName = `${player.firstName} ${player.lastName}`.toLowerCase();
      return fullName.includes(normalized) || player.email.toLowerCase().includes(normalized);
    });
  }

  players = [...players].sort((a, b) => {
    const aName = `${a.firstName} ${a.lastName}`;
    const bName = `${b.firstName} ${b.lastName}`;
    return aName.localeCompare(bName);
  });

  return withLatency(players);
}

export async function quickCreatePlayer(
  clubId: string,
  payload: { firstName: string; lastName: string; email: string }
): Promise<Player> {
  const store = getMockStore();

  const existing = store.players.find(
    (player) => player.clubId === clubId && player.email.toLowerCase() === payload.email.toLowerCase()
  );

  if (existing) {
    return withLatency(existing);
  }

  const created: Player = {
    id: createMockId('player'),
    clubId,
    firstName: payload.firstName,
    lastName: payload.lastName,
    email: payload.email,
    phone: undefined,
    memberStatus: 'dropin',
    skillRating: undefined,
    createdAt: new Date().toISOString(),
    sourceSystem: 'walk_in',
    sourcePlayerId: createMockId('walkin_player'),
  };

  store.players.push(created);

  return withLatency(created);
}
