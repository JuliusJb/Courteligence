import { BookingType, ImportType, MemberStatus } from '@prisma/client';
import { persistNormalizedData } from '@/normalize/engine';
import { NormalizedBookingRow } from '@/normalize/validation';

function createMockPrisma() {
  const state = {
    players: [] as Array<any>,
    bookings: [] as Array<any>,
    snapshots: [] as Array<any>,
    tags: [] as Array<any>,
  };

  const tx = {
    player: {
      findUnique: jest.fn(async ({ where }: any) => {
        const email = where.clubId_email.email;
        const clubId = where.clubId_email.clubId;
        return state.players.find((player) => player.clubId === clubId && player.email === email) ?? null;
      }),
      create: jest.fn(async ({ data }: any) => {
        const record = { id: `p_${state.players.length + 1}`, ...data };
        state.players.push(record);
        return record;
      }),
      update: jest.fn(async ({ where, data }: any) => {
        const player = state.players.find((item) => item.id === where.id);
        Object.assign(player, data);
        return player;
      }),
      findMany: jest.fn(async ({ where }: any) => {
        return state.players.filter((player) => player.clubId === where.clubId);
      }),
    },
    dataSnapshot: {
      create: jest.fn(async ({ data }: any) => {
        const record = { id: `s_${state.snapshots.length + 1}`, ...data };
        state.snapshots.push(record);
        return record;
      }),
    },
    booking: {
      findUnique: jest.fn(async ({ where }: any) => {
        const key = where.clubId_sourceRowId.sourceRowId;
        const clubId = where.clubId_sourceRowId.clubId;
        return state.bookings.find((booking) => booking.clubId === clubId && booking.sourceRowId === key) ?? null;
      }),
      create: jest.fn(async ({ data }: any) => {
        const record = { id: `b_${state.bookings.length + 1}`, ...data };
        state.bookings.push(record);
        return record;
      }),
      update: jest.fn(async ({ where, data }: any) => {
        const booking = state.bookings.find((item) => item.id === where.id);
        Object.assign(booking, data);
        return booking;
      }),
      findMany: jest.fn(async ({ where }: any) => {
        return state.bookings.filter((booking) => booking.clubId === where.clubId);
      }),
    },
    playerSegmentTag: {
      upsert: jest.fn(async ({ create }: any) => {
        const exists = state.tags.find(
          (item) => item.playerId === create.playerId && item.tag === create.tag
        );
        if (!exists) {
          state.tags.push(create);
        }
        return create;
      }),
    },
  };

  return {
    state,
    prisma: {
      $transaction: async (callback: any) => callback(tx),
    },
  };
}

describe('player auto-creation during booking import', () => {
  it('auto-creates a player if booking email does not exist', async () => {
    const { prisma, state } = createMockPrisma();

    const bookings: NormalizedBookingRow[] = [
      {
        playerEmail: 'new.person@example.com',
        bookingType: BookingType.league,
        programName: 'Ladder Night',
        startAt: new Date('2024-03-10T18:00:00Z'),
        endAt: new Date('2024-03-10T20:00:00Z'),
        courtNumber: '1',
        capacity: 4,
        enrolled: 4,
        waitlist: 0,
        price: 30,
        status: 'completed',
        isPrimeTime: true,
        sourceRowId: '1',
      },
    ];

    const result = await persistNormalizedData({
      prisma: prisma as any,
      clubId: 'club_1',
      sourceSystem: 'courtreserve',
      importType: ImportType.bookings,
      importJobId: 'job_1',
      players: [],
      bookings,
    });

    expect(result.createdPlayers).toBe(1);
    expect(state.players).toHaveLength(1);
    expect(state.players[0].email).toBe('new.person@example.com');
    expect(state.players[0].memberStatus).toBe(MemberStatus.non_member);
    expect(state.bookings).toHaveLength(1);
    expect(state.bookings[0].playerId).toBe(state.players[0].id);
  });
});
