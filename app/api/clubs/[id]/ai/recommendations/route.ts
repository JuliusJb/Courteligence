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
    const recommendations = await prisma.programRecommendation.findMany({
      where: { clubId },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });

    return NextResponse.json(recommendations);
  } catch {
    return NextResponse.json({ error: 'Failed to fetch AI recommendations' }, { status: 500 });
  }
}
