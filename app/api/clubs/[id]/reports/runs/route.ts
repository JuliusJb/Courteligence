import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { runDueReportSchedules } from '@/lib/server/expansion';

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(_request: NextRequest, context: RouteContext) {
  const { id: clubId } = await context.params;

  try {
    await runDueReportSchedules(clubId);

    const runs = await prisma.reportRun.findMany({
      where: { clubId },
      orderBy: { createdAt: 'desc' },
      take: 100,
      include: {
        template: true,
        scheduledReport: true,
      },
    });

    return NextResponse.json(runs);
  } catch {
    return NextResponse.json({ error: 'Failed to fetch report runs' }, { status: 500 });
  }
}
