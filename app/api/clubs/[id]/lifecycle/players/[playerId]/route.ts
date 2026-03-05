import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

type RouteContext = {
  params: Promise<{ id: string; playerId: string }>;
};

export async function GET(_request: NextRequest, context: RouteContext) {
  const { id: clubId, playerId } = await context.params;

  try {
    const [profile, player, bookings] = await Promise.all([
      prisma.playerLifecycleProfile.findFirst({
        where: {
          clubId,
          playerId,
        },
      }),
      prisma.player.findFirst({ where: { id: playerId, clubId } }),
      prisma.booking.findMany({
        where: {
          clubId,
          playerId,
        },
        orderBy: { startAt: 'desc' },
        take: 100,
      }),
    ]);

    if (!player) {
      return NextResponse.json({ error: 'Player not found' }, { status: 404 });
    }

    return NextResponse.json({
      player,
      profile,
      stats: {
        totalBookings: bookings.length,
        totalRevenue: bookings.reduce((sum, booking) => sum + booking.revenueEstimate, 0),
        avgSpend:
          bookings.length > 0
            ? bookings.reduce((sum, booking) => sum + booking.revenueEstimate, 0) / bookings.length
            : 0,
        latestBookingAt: bookings[0]?.startAt ?? null,
      },
    });
  } catch {
    return NextResponse.json({ error: 'Failed to fetch lifecycle player detail' }, { status: 500 });
  }
}
