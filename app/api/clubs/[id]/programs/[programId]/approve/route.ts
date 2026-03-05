import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { ProgramCatalogStatus } from '@prisma/client';

type RouteContext = {
  params: Promise<{ id: string; programId: string }>;
};

export async function POST(_request: NextRequest, context: RouteContext) {
  const { id: clubId, programId } = await context.params;

  try {
    const updated = await prisma.programCatalog.updateMany({
      where: {
        id: programId,
        clubId,
      },
      data: {
        status: ProgramCatalogStatus.approved,
      },
    });

    if (updated.count === 0) {
      return NextResponse.json({ error: 'Program not found' }, { status: 404 });
    }

    const program = await prisma.programCatalog.findUnique({ where: { id: programId } });
    return NextResponse.json(program);
  } catch {
    return NextResponse.json({ error: 'Failed to approve program' }, { status: 500 });
  }
}
