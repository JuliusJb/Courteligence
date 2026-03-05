import { NextRequest, NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { coachTaskCreateSchema } from '@/lib/schemas/coach';
import { createCoachTask, listCoachTasks } from '@/lib/server/actions';
import { guardCoachFeature } from '@/lib/server/coach-guard';

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(_request: NextRequest, context: RouteContext) {
  const { id: clubId } = await context.params;

  try {
    const blocked = await guardCoachFeature(clubId);
    if (blocked) {
      return blocked;
    }

    const tasks = await listCoachTasks(clubId);
    return NextResponse.json(tasks);
  } catch {
    return NextResponse.json({ error: 'Failed to fetch coach tasks' }, { status: 500 });
  }
}

export async function POST(request: NextRequest, context: RouteContext) {
  const { id: clubId } = await context.params;

  try {
    const blocked = await guardCoachFeature(clubId);
    if (blocked) {
      return blocked;
    }

    const body = await request.json();
    const input = coachTaskCreateSchema.parse(body);
    const created = await createCoachTask({
      clubId,
      ownerUserId: input.ownerUserId,
      title: input.title,
      dueAt: input.dueAt,
      relatedEntityType: input.relatedEntityType,
      relatedEntityId: input.relatedEntityId,
    });

    return NextResponse.json(created, { status: 201 });
  } catch (error: unknown) {
    if (error instanceof ZodError) {
      return NextResponse.json({ error: error.issues[0]?.message ?? 'Invalid request body' }, { status: 400 });
    }

    return NextResponse.json({ error: 'Failed to create coach task' }, { status: 500 });
  }
}
