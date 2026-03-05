import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { refreshAIOutputs } from '@/lib/server/expansion';

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(_request: NextRequest, context: RouteContext) {
  const { id: clubId } = await context.params;

  try {
    await refreshAIOutputs(clubId);
    const insights = await prisma.aIInsight.findMany({
      where: { clubId },
      orderBy: [{ severity: 'desc' }, { createdAt: 'desc' }],
      take: 100,
    });

    return NextResponse.json(insights);
  } catch {
    return NextResponse.json({ error: 'Failed to fetch AI insights' }, { status: 500 });
  }
}
