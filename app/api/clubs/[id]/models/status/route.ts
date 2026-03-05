import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(_request: NextRequest, context: RouteContext) {
  const { id: clubId } = await context.params;

  try {
    const latestJob = await prisma.modelRefreshJob.findFirst({
      where: { clubId },
      orderBy: { createdAt: 'desc' },
    });

    const queueDepth = await prisma.modelRefreshJob.count({
      where: {
        clubId,
        status: {
          in: ['queued', 'running'],
        },
      },
    });

    return NextResponse.json({ latestJob, queueDepth });
  } catch {
    return NextResponse.json({ error: 'Failed to fetch model status' }, { status: 500 });
  }
}
