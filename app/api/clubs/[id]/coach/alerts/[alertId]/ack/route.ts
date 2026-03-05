import { NextRequest, NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { coachAlertAckSchema } from '@/lib/schemas/coach';
import { acknowledgeCoachAlert } from '@/lib/server/actions';
import { guardCoachFeature } from '@/lib/server/coach-guard';

type RouteContext = {
  params: Promise<{ id: string; alertId: string }>;
};

export async function POST(request: NextRequest, context: RouteContext) {
  const { id: clubId, alertId } = await context.params;

  try {
    const blocked = await guardCoachFeature(clubId);
    if (blocked) {
      return blocked;
    }

    const body = await request.json().catch(() => ({}));
    const parsed = coachAlertAckSchema.parse(body);
    await acknowledgeCoachAlert(clubId, alertId, parsed.reason);
    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    if (error instanceof ZodError) {
      return NextResponse.json({ error: error.issues[0]?.message ?? 'Invalid request body' }, { status: 400 });
    }

    if (error instanceof Error && error.message === 'Alert not found') {
      return NextResponse.json({ error: 'Alert not found' }, { status: 404 });
    }

    return NextResponse.json({ error: 'Failed to acknowledge alert' }, { status: 500 });
  }
}
