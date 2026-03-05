import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import {
  buildCompetitiveDensityStub,
  buildGeoIntelStub,
  computeDashboardMetrics,
} from '@/metrics';

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(_request: NextRequest, context: RouteContext) {
  const { id: clubId } = await context.params;

  try {
    const [club, players, bookings, nearbyClubs, densityRecords] = await Promise.all([
      prisma.club.findUnique({ where: { id: clubId } }),
      prisma.player.findMany({ where: { clubId } }),
      prisma.booking.findMany({ where: { clubId }, include: { player: true } }),
      prisma.geoIntelNearbyClub.findMany({ where: { clubId } }),
      prisma.competitiveProgramDensityIndex.findMany({ where: { clubId } }),
    ]);

    if (!club) {
      return NextResponse.json({ error: 'Club not found' }, { status: 404 });
    }

    const dashboard = computeDashboardMetrics({
      club,
      players,
      bookings,
    });

    return NextResponse.json({
      ...dashboard,
      advancedIntelligence: {
        geoIntel: buildGeoIntelStub(nearbyClubs),
        competitiveDensity: buildCompetitiveDensityStub(densityRecords),
      },
    });
  } catch {
    return NextResponse.json({ error: 'Failed to compute dashboard metrics' }, { status: 500 });
  }
}
