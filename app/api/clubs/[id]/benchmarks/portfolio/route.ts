import { NextRequest, NextResponse } from 'next/server';
import { BenchmarkScope } from '@prisma/client';
import { getBenchmarkView, recomputeBenchmarks } from '@/lib/server/expansion';

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(_request: NextRequest, context: RouteContext) {
  const { id: clubId } = await context.params;

  try {
    await recomputeBenchmarks(clubId);
    const payload = await getBenchmarkView(clubId, BenchmarkScope.portfolio);
    return NextResponse.json(payload);
  } catch {
    return NextResponse.json({ error: 'Failed to fetch portfolio benchmark' }, { status: 500 });
  }
}
