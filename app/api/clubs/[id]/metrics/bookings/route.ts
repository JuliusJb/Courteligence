import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { computeBookingMetrics } from '@/metrics';

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(_request: NextRequest, context: RouteContext) {
  const { id: clubId } = await context.params;

  try {
    const bookings = await prisma.booking.findMany({ where: { clubId } });
    const metrics = computeBookingMetrics(bookings);
    return NextResponse.json(metrics);
  } catch {
    return NextResponse.json({ error: 'Failed to compute booking metrics' }, { status: 500 });
  }
}
