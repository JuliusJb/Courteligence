import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { computeDashboardMetrics } from '@/metrics';

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

export async function GET() {
  try {
    const clubs = await prisma.club.findMany({
      where: {
        deletedAt: null,
        active: true,
      },
      orderBy: { name: 'asc' },
    });

    const rows = await Promise.all(
      clubs.map(async (club) => {
        const [players, bookings] = await Promise.all([
          prisma.player.findMany({ where: { clubId: club.id } }),
          prisma.booking.findMany({ where: { clubId: club.id }, include: { player: true } }),
        ]);

        const metrics = computeDashboardMetrics({
          club,
          players,
          bookings,
        });

        return {
          clubId: club.id,
          clubName: club.name,
          sportType: club.sportType,
          totalBookings: metrics.clubMetrics.totalBookings,
          uniquePlayers: metrics.clubMetrics.uniquePlayers,
          revenueEstimate: metrics.clubMetrics.revenueEstimate,
          avgFillRate: round2(
            bookings
              .filter((booking) => (booking.capacity ?? 0) > 0)
              .reduce((sum, booking) => sum + (booking.enrolled ?? 0) / Math.max(booking.capacity ?? 1, 1), 0) /
              Math.max(bookings.filter((booking) => (booking.capacity ?? 0) > 0).length, 1)
          ),
          repeatRate: metrics.clubMetrics.repeatBookingRate,
          primeShare:
            bookings.length > 0
              ? round2(bookings.filter((booking) => booking.isPrimeTime).length / bookings.length)
              : 0,
        };
      })
    );

    return NextResponse.json({
      clubs: rows,
      portfolioAverage: {
        totalBookings: round2(rows.reduce((sum, row) => sum + row.totalBookings, 0) / Math.max(rows.length, 1)),
        uniquePlayers: round2(rows.reduce((sum, row) => sum + row.uniquePlayers, 0) / Math.max(rows.length, 1)),
        revenueEstimate: round2(rows.reduce((sum, row) => sum + row.revenueEstimate, 0) / Math.max(rows.length, 1)),
        avgFillRate: round2(rows.reduce((sum, row) => sum + row.avgFillRate, 0) / Math.max(rows.length, 1)),
        repeatRate: round2(rows.reduce((sum, row) => sum + row.repeatRate, 0) / Math.max(rows.length, 1)),
        primeShare: round2(rows.reduce((sum, row) => sum + row.primeShare, 0) / Math.max(rows.length, 1)),
      },
    });
  } catch {
    return NextResponse.json({ error: 'Failed to compare clubs' }, { status: 500 });
  }
}
