import {
  BookingType,
  ImportType,
  MemberStatus,
  Prisma,
  PrismaClient,
} from '@prisma/client';
import { NormalizedBookingRow, NormalizedPlayerRow } from './validation';
import { buildPlayerSegmentationTags } from '@/metrics/segmentation';

export interface PersistNormalizedParams {
  prisma: PrismaClient;
  clubId: string;
  sourceSystem: string;
  importType: ImportType;
  importJobId: string;
  players: NormalizedPlayerRow[];
  bookings: NormalizedBookingRow[];
}

export interface PersistNormalizedResult {
  createdPlayers: number;
  updatedPlayers: number;
  createdBookings: number;
  updatedBookings: number;
  snapshotId?: string;
}

export function inferNameFromEmail(email: string): { firstName: string; lastName: string } {
  const localPart = email.split('@')[0] ?? '';
  const pieces = localPart
    .split(/[._-]/)
    .map((piece) => piece.trim())
    .filter(Boolean);

  if (pieces.length === 0) {
    return { firstName: 'Unknown', lastName: 'Player' };
  }

  const firstName = pieces[0][0].toUpperCase() + pieces[0].slice(1);
  const lastName = pieces[1]
    ? pieces[1][0].toUpperCase() + pieces[1].slice(1)
    : 'Player';

  return { firstName, lastName };
}

function roundTwo(value: number): number {
  return Math.round(value * 100) / 100;
}

export function deriveRevenueEstimate(
  bookingType: BookingType,
  price: number,
  enrolled?: number,
  capacity?: number
): number {
  const singleBookingTypes = new Set<BookingType>([
    BookingType.court_rental,
    BookingType.membership,
    BookingType.private_lesson,
  ]);

  const quantity =
    enrolled && enrolled > 0
      ? enrolled
      : singleBookingTypes.has(bookingType)
        ? 1
        : capacity && capacity > 0
          ? capacity
          : 1;

  return roundTwo(price * quantity);
}

async function upsertPlayer(
  tx: Prisma.TransactionClient,
  clubId: string,
  sourceSystem: string,
  player: NormalizedPlayerRow
): Promise<{ playerId: string; created: boolean }> {
  if (!player.email) {
    const created = await tx.player.create({
      data: {
        clubId,
        firstName: player.firstName,
        lastName: player.lastName,
        phone: player.phone,
        skillRating: player.skillRating,
        memberStatus: player.memberStatus,
        sourceSystem,
        createdAt: player.createdAt ?? undefined,
      },
    });

    return { playerId: created.id, created: true };
  }

  const existing = await tx.player.findUnique({
    where: {
      clubId_email: {
        clubId,
        email: player.email,
      },
    },
  });

  if (existing) {
    await tx.player.update({
      where: { id: existing.id },
      data: {
        firstName: player.firstName,
        lastName: player.lastName,
        phone: player.phone,
        skillRating: player.skillRating,
        memberStatus: player.memberStatus,
        sourceSystem,
      },
    });

    return { playerId: existing.id, created: false };
  }

  const created = await tx.player.create({
    data: {
      clubId,
      firstName: player.firstName,
      lastName: player.lastName,
      email: player.email,
      phone: player.phone,
      skillRating: player.skillRating,
      memberStatus: player.memberStatus,
      sourceSystem,
      createdAt: player.createdAt ?? undefined,
    },
  });

  return { playerId: created.id, created: true };
}

async function resolvePlayerIdForBooking(
  tx: Prisma.TransactionClient,
  clubId: string,
  sourceSystem: string,
  playerEmail?: string
): Promise<{ playerId?: string; autoCreated: boolean }> {
  if (!playerEmail) {
    return { playerId: undefined, autoCreated: false };
  }

  const existing = await tx.player.findUnique({
    where: {
      clubId_email: {
        clubId,
        email: playerEmail,
      },
    },
  });

  if (existing) {
    return { playerId: existing.id, autoCreated: false };
  }

  const inferredName = inferNameFromEmail(playerEmail);

  const created = await tx.player.create({
    data: {
      clubId,
      email: playerEmail,
      firstName: inferredName.firstName,
      lastName: inferredName.lastName,
      memberStatus: MemberStatus.non_member,
      sourceSystem,
    },
  });

  return { playerId: created.id, autoCreated: true };
}

export async function persistNormalizedData(params: PersistNormalizedParams): Promise<PersistNormalizedResult> {
  const { prisma, clubId, sourceSystem, importJobId, importType, players, bookings } = params;

  return prisma.$transaction(async (tx) => {
    let createdPlayers = 0;
    let updatedPlayers = 0;
    let createdBookings = 0;
    let updatedBookings = 0;

    for (const player of players) {
      const result = await upsertPlayer(tx, clubId, sourceSystem, player);
      if (result.created) {
        createdPlayers += 1;
      } else {
        updatedPlayers += 1;
      }
    }

    let snapshotId: string | undefined;

    if (bookings.length > 0) {
      const starts = bookings.map((booking) => booking.startAt.getTime());
      const ends = bookings.map((booking) => booking.endAt.getTime());

      const snapshot = await tx.dataSnapshot.create({
        data: {
          clubId,
          periodStart: new Date(Math.min(...starts)),
          periodEnd: new Date(Math.max(...ends)),
        },
      });

      snapshotId = snapshot.id;
    }

    for (let index = 0; index < bookings.length; index += 1) {
      const booking = bookings[index];
      const sourceRowId = `${importJobId}:${booking.sourceRowId}:${index}`;

      const player = await resolvePlayerIdForBooking(tx, clubId, sourceSystem, booking.playerEmail);
      if (player.autoCreated) {
        createdPlayers += 1;
      }

      const revenueEstimate = deriveRevenueEstimate(
        booking.bookingType,
        booking.price,
        booking.enrolled,
        booking.capacity
      );

      const existing = await tx.booking.findUnique({
        where: {
          clubId_sourceRowId: {
            clubId,
            sourceRowId,
          },
        },
      });

      if (existing) {
        await tx.booking.update({
          where: { id: existing.id },
          data: {
            snapshotId,
            playerId: player.playerId,
            bookingType: booking.bookingType,
            programName: booking.programName,
            startAt: booking.startAt,
            endAt: booking.endAt,
            courtNumber: booking.courtNumber,
            price: booking.price,
            capacity: booking.capacity,
            enrolled: booking.enrolled,
            waitlist: booking.waitlist,
            status: booking.status,
            isPrimeTime: booking.isPrimeTime,
            revenueEstimate,
            sourceSystem,
          },
        });
        updatedBookings += 1;
      } else {
        await tx.booking.create({
          data: {
            clubId,
            snapshotId,
            playerId: player.playerId,
            bookingType: booking.bookingType,
            programName: booking.programName,
            startAt: booking.startAt,
            endAt: booking.endAt,
            courtNumber: booking.courtNumber,
            price: booking.price,
            capacity: booking.capacity,
            enrolled: booking.enrolled,
            waitlist: booking.waitlist,
            status: booking.status,
            isPrimeTime: booking.isPrimeTime,
            revenueEstimate,
            sourceSystem,
            sourceRowId,
          },
        });
        createdBookings += 1;
      }
    }

    if (importType !== ImportType.players) {
      const playersForSegmentation = await tx.player.findMany({ where: { clubId } });
      const bookingsForSegmentation = await tx.booking.findMany({ where: { clubId } });
      const segmentTags = buildPlayerSegmentationTags(playersForSegmentation, bookingsForSegmentation);

      for (const tag of segmentTags) {
        await tx.playerSegmentTag.upsert({
          where: {
            playerId_tag: {
              playerId: tag.playerId,
              tag: tag.tag,
            },
          },
          update: {},
          create: {
            clubId,
            playerId: tag.playerId,
            tag: tag.tag,
          },
        });
      }
    }

    return {
      createdPlayers,
      updatedPlayers,
      createdBookings,
      updatedBookings,
      snapshotId,
    };
  });
}
