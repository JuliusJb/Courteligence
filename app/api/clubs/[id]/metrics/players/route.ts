import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { computePlayerMetrics } from '@/metrics';

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(_request: NextRequest, context: RouteContext) {
  const { id: clubId } = await context.params;

  try {
    const [players, bookings] = await Promise.all([
      prisma.player.findMany({ where: { clubId } }),
      prisma.booking.findMany({ where: { clubId }, include: { player: true } }),
    ]);

    const metrics = computePlayerMetrics(players, bookings);
    return NextResponse.json(metrics);
  } catch {
    return NextResponse.json({ error: 'Failed to compute player metrics' }, { status: 500 });
  }
}
