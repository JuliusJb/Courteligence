import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(_request: NextRequest, context: RouteContext) {
  const { id: clubId } = await context.params;

  try {
    const programs = await prisma.programCatalog.findMany({
      where: { clubId },
      orderBy: { createdAt: 'desc' },
      take: 200,
    });

    return NextResponse.json(programs);
  } catch {
    return NextResponse.json({ error: 'Failed to fetch program catalog' }, { status: 500 });
  }
}
