import { createClubSchema } from '@/lib/schemas/clubs';
import { Club } from '@/lib/types/entities';
import { getMockStore, createMockId } from '@/mock/data';
import { withLatency } from './_shared';

export async function getClubs(): Promise<Club[]> {
  const store = getMockStore();
  return withLatency([...store.clubs].sort((a, b) => a.name.localeCompare(b.name)));
}

export async function getClubById(clubId: string): Promise<Club | null> {
  const store = getMockStore();
  return withLatency(store.clubs.find((club) => club.id === clubId) ?? null);
}

export async function createClub(input: unknown): Promise<Club> {
  const parsed = createClubSchema.parse(input);
  const store = getMockStore();

  const created: Club = {
    id: createMockId('club'),
    ...parsed,
    primeHoursDefinitionJson: JSON.stringify({ weekdays: ['17:00-22:00'], weekends: ['09:00-13:00'] }),
    createdAt: new Date().toISOString(),
  };

  store.clubs.push(created);

  return withLatency(created);
}
