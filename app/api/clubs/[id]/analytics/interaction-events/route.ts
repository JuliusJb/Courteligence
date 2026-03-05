import { NextRequest, NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { interactionEventSchema } from '@/lib/schemas/coach';
import { recordInteractionEvent } from '@/lib/server/actions';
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
    const input = interactionEventSchema.parse(body);

    await recordInteractionEvent({
      clubId,
      userId: input.userId,
      sessionId: input.sessionId,
      eventName: input.eventName,
      metadata: input.metadata,
    });

    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (error: unknown) {
    if (error instanceof ZodError) {
      return NextResponse.json({ error: error.issues[0]?.message ?? 'Invalid request body' }, { status: 400 });
    }

    return NextResponse.json({ error: 'Failed to record interaction event' }, { status: 500 });
  }
}
