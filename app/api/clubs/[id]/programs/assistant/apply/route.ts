import { NextRequest, NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { assistantApplySchema } from '@/lib/schemas/coach';
import { applyProgramAssistant } from '@/lib/server/actions';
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
    const input = assistantApplySchema.parse(body);
    const execution = await applyProgramAssistant(clubId, input);
    return NextResponse.json(execution, { status: 201 });
  } catch (error: unknown) {
    if (error instanceof ZodError) {
      return NextResponse.json({ error: error.issues[0]?.message ?? 'Invalid request body' }, { status: 400 });
    }

    return NextResponse.json({ error: error instanceof Error ? error.message : 'Failed to apply assistant' }, { status: 400 });
  }
}
