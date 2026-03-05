import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { goalCreateSchema } from '@/lib/schemas/expansion';
import { parseGoalStatus, recomputeGoals, zodErrorResponse } from '@/lib/server/expansion';

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(_request: NextRequest, context: RouteContext) {
  const { id: clubId } = await context.params;

  try {
    await recomputeGoals(clubId);
    const goals = await prisma.clubGoal.findMany({
      where: { clubId },
      orderBy: [{ deadline: 'asc' }, { updatedAt: 'desc' }],
    });
    return NextResponse.json(goals);
  } catch {
    return NextResponse.json({ error: 'Failed to fetch goals' }, { status: 500 });
  }
}

export async function POST(request: NextRequest, context: RouteContext) {
  const { id: clubId } = await context.params;

  try {
    const body = await request.json();
    const input = goalCreateSchema.parse(body);

    const status = parseGoalStatus(input.baselineValue, input.baselineValue, input.targetValue);

    const goal = await prisma.clubGoal.create({
      data: {
        clubId,
        metricKey: input.metricKey,
        baselineValue: input.baselineValue,
        targetValue: input.targetValue,
        deadline: input.deadline,
        description: input.description,
        status,
        lastComputedValue: input.baselineValue,
      },
    });

    return NextResponse.json(goal, { status: 201 });
  } catch (error: unknown) {
    return NextResponse.json({ error: zodErrorResponse(error)[0] }, { status: 400 });
  }
}
