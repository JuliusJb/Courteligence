import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

type RouteContext = {
  params: Promise<{ id: string; jobId: string }>;
};

export async function GET(_request: NextRequest, context: RouteContext) {
  const { id: clubId, jobId } = await context.params;

  try {
    const job = await prisma.importJob.findFirst({
      where: {
        id: jobId,
        clubId,
      },
      include: {
        rawRows: {
          take: 10,
          orderBy: { createdAt: 'desc' },
        },
        snapshots: {
          orderBy: { createdAt: 'desc' },
          take: 5,
        },
      },
    });

    if (!job) {
      return NextResponse.json({ error: 'Import job not found' }, { status: 404 });
    }

    return NextResponse.json({
      ...job,
      rawRowCount: job.rawRows.length,
    });
  } catch {
    return NextResponse.json({ error: 'Failed to fetch import job' }, { status: 500 });
  }
}
