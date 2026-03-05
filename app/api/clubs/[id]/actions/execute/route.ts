import { NextRequest, NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { actionExecuteSchema } from '@/lib/schemas/coach';
import { executeCoachAction } from '@/lib/server/actions';
import { guardCoachFeature } from '@/lib/server/coach-guard';

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function POST(request: NextRequest, context: RouteContext) {
  const { id: clubId } = await context.params;

  try {
    const blocked = await guardCoachFeature(clubId);
    if (blocked) {
      return blocked;
    }

    const body = await request.json();
    const input = actionExecuteSchema.parse(body);

    if (input.previewOnly) {
      return NextResponse.json(
        {
          ok: true,
          preview: true,
          actionType: input.actionType,
          payload: input.payload,
        },
        { status: 200 }
      );
    }

    const execution = await executeCoachAction(clubId, input);
    return NextResponse.json(execution, { status: 201 });
  } catch (error: unknown) {
    if (error instanceof ZodError) {
      return NextResponse.json({ error: error.issues[0]?.message ?? 'Invalid request body' }, { status: 400 });
    }

    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : 'Failed to execute action',
        executionLogId:
          typeof error === 'object' && error !== null && 'executionLogId' in error
            ? (error as { executionLogId?: string }).executionLogId
            : undefined,
      },
      { status: 400 }
    );
  }
}
