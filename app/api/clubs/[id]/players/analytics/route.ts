import { NextRequest, NextResponse } from 'next/server';
import { getMockStore } from '@/mock/data';
import prisma from '@/lib/prisma';

export interface PlayerAnalytics {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  memberStatus: 'member' | 'non_member' | 'dropin';
  skillRating: number | null;
  totalVisits: number;
  ltv: number;
  avgSpend: number;
  firstSeen: string | null;
  lastSeen: string | null;
  daysSinceLastVisit: number | null;
  healthStatus: 'active' | 'at_risk' | 'churned';
  favoriteBookingType: string | null;
  joinedAt: string;
  recentBookings: Array<{
    date: string;
    type: string;
    programName: string | null;
    price: number;
  }>;
}

interface PlayerRow {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  memberStatus: string;
  skillRating: number | null;
  createdAt: string;
}

interface BookingRow {
  id: string;
  playerId: string | undefined;
  bookingType: string;
  programName: string | null | undefined;
  startAt: string;
  revenueEstimate: number;
}

function computeAnalytics(players: PlayerRow[], bookings: BookingRow[]): PlayerAnalytics[] {
  const now = new Date();

  return players.map((player) => {
    const playerBookings = bookings
      .filter((b) => b.playerId === player.id)
      .sort((a, b) => new Date(b.startAt).getTime() - new Date(a.startAt).getTime());

    const totalVisits = playerBookings.length;
    const ltv = Number(playerBookings.reduce((s, b) => s + b.revenueEstimate, 0).toFixed(2));
    const avgSpend = totalVisits > 0 ? Number((ltv / totalVisits).toFixed(2)) : 0;

    const firstSeen = playerBookings.length > 0 ? playerBookings[playerBookings.length - 1].startAt : null;
    const lastSeen = playerBookings.length > 0 ? playerBookings[0].startAt : null;

    const daysSinceLastVisit = lastSeen
      ? Math.floor((now.getTime() - new Date(lastSeen).getTime()) / (1000 * 60 * 60 * 24))
      : null;

    let healthStatus: 'active' | 'at_risk' | 'churned';
    if (daysSinceLastVisit === null) {
      healthStatus = 'churned';
    } else if (daysSinceLastVisit <= 30) {
      healthStatus = 'active';
    } else if (daysSinceLastVisit <= 90) {
      healthStatus = 'at_risk';
    } else {
      healthStatus = 'churned';
    }

    const typeCounts = new Map<string, number>();
    playerBookings.forEach((b) => {
      typeCounts.set(b.bookingType, (typeCounts.get(b.bookingType) ?? 0) + 1);
    });
    const favoriteBookingType = typeCounts.size > 0
      ? [...typeCounts.entries()].sort((a, b) => b[1] - a[1])[0][0]
      : null;

    const recentBookings = playerBookings.slice(0, 10).map((b) => ({
      date: b.startAt,
      type: b.bookingType,
      programName: b.programName ?? null,
      price: b.revenueEstimate,
    }));

    return {
      id: player.id,
      firstName: player.firstName,
      lastName: player.lastName,
      email: player.email,
      memberStatus: player.memberStatus as PlayerAnalytics['memberStatus'],
      skillRating: player.skillRating,
      totalVisits,
      ltv,
      avgSpend,
      firstSeen,
      lastSeen,
      daysSinceLastVisit,
      healthStatus,
      favoriteBookingType,
      joinedAt: player.createdAt,
      recentBookings,
    };
  });
}

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: clubId } = await params;

    let players: PlayerRow[];
    let bookings: BookingRow[];

    try {
      const dbPlayers = await prisma.player.findMany({ where: { clubId } });
      const dbBookings = await prisma.booking.findMany({ where: { clubId } });

      if (dbPlayers.length > 0 || dbBookings.length > 0) {
        players = dbPlayers.map((p) => ({
          id: p.id,
          firstName: p.firstName,
          lastName: p.lastName,
          email: p.email ?? '',
          memberStatus: p.memberStatus,
          skillRating: p.skillRating,
          createdAt: p.createdAt.toISOString(),
        }));
        bookings = dbBookings.map((b) => ({
          id: b.id,
          playerId: b.playerId ?? undefined,
          bookingType: b.bookingType,
          programName: b.programName,
          startAt: b.startAt.toISOString(),
          revenueEstimate: b.revenueEstimate,
        }));
      } else {
        const store = getMockStore();
        players = store.players
          .filter((p) => p.clubId === clubId)
          .map((p) => ({ ...p, email: p.email ?? '', skillRating: p.skillRating ?? null }));
        bookings = store.bookings
          .filter((b) => b.clubId === clubId)
          .map((b) => ({ ...b, playerId: b.playerId ?? undefined, programName: b.programName ?? null }));
      }
    } catch {
      const store = getMockStore();
      players = store.players
        .filter((p) => p.clubId === clubId)
        .map((p) => ({ ...p, email: p.email ?? '', skillRating: p.skillRating ?? null }));
      bookings = store.bookings
        .filter((b) => b.clubId === clubId)
        .map((b) => ({ ...b, playerId: b.playerId ?? undefined, programName: b.programName ?? null }));
    }

    return NextResponse.json(computeAnalytics(players, bookings));
  } catch (error) {
    console.error('[GET /api/clubs/[id]/players/analytics]', error);
    return NextResponse.json({ error: 'Failed to compute player analytics' }, { status: 500 });
  }
}
