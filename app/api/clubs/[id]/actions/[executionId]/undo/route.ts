import { NextRequest, NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { actionUndoSchema } from '@/lib/schemas/coach';
import { undoCoachAction } from '@/lib/server/actions';
import { guardCoachFeature } from '@/lib/server/coach-guard';

type RouteContext = {
  params: Promise<{ id: string; executionId: string }>;
};

export async function POST(request: NextRequest, context: RouteContext) {
  const { id: clubId, executionId } = await context.params;

  try {
    const blocked = await guardCoachFeature(clubId);
    if (blocked) {
      return blocked;
    }

    const body = await request.json().catch(() => ({}));
    actionUndoSchema.parse(body);

    const undone = await undoCoachAction(clubId, executionId);
    return NextResponse.json(undone);
  } catch (error: unknown) {
    if (error instanceof ZodError) {
      return NextResponse.json({ error: error.issues[0]?.message ?? 'Invalid request body' }, { status: 400 });
    }

    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to undo action' },
      { status: 400 }
    );
  }
}
