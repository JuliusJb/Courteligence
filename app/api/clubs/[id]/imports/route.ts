import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(_request: NextRequest, context: RouteContext) {
  const { id: clubId } = await context.params;

  try {
    const imports = await prisma.importJob.findMany({
      where: { clubId },
      include: {
        _count: {
          select: { rawRows: true },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 20,
    });

    return NextResponse.json(imports);
  } catch {
    return NextResponse.json({ error: 'Failed to fetch import jobs' }, { status: 500 });
  }
}
