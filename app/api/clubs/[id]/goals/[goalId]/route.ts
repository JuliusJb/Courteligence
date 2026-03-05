import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { goalPatchSchema } from '@/lib/schemas/expansion';
import { zodErrorResponse } from '@/lib/server/expansion';

type RouteContext = {
  params: Promise<{ id: string; goalId: string }>;
};

export async function PATCH(request: NextRequest, context: RouteContext) {
  const { id: clubId, goalId } = await context.params;

  try {
    const body = await request.json();
    const input = goalPatchSchema.parse(body);

    const updated = await prisma.clubGoal.updateMany({
      where: {
        id: goalId,
        clubId,
      },
      data: input,
    });

    if (updated.count === 0) {
      return NextResponse.json({ error: 'Goal not found' }, { status: 404 });
    }

    const goal = await prisma.clubGoal.findUnique({ where: { id: goalId } });
    return NextResponse.json(goal);
  } catch (error: unknown) {
    return NextResponse.json({ error: zodErrorResponse(error)[0] }, { status: 400 });
  }
}

export async function DELETE(_request: NextRequest, context: RouteContext) {
  const { id: clubId, goalId } = await context.params;

  try {
    const deleted = await prisma.clubGoal.deleteMany({
      where: {
        id: goalId,
        clubId,
      },
    });

    if (deleted.count === 0) {
      return NextResponse.json({ error: 'Goal not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: 'Failed to delete goal' }, { status: 500 });
  }
}
