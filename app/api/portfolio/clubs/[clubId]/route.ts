import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

type RouteContext = {
  params: Promise<{ clubId: string }>;
};

export async function DELETE(_request: NextRequest, context: RouteContext) {
  const { clubId } = await context.params;

  try {
    await prisma.club.update({
      where: { id: clubId },
      data: {
        active: false,
        deletedAt: new Date(),
      },
    });

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: 'Failed to delete club' }, { status: 500 });
  }
}
