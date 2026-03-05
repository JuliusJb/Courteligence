import { NextRequest, NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { assistantPreviewSchema } from '@/lib/schemas/coach';
import { previewProgramAssistant } from '@/lib/server/actions';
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

    const body = await request.json().catch(() => ({}));
    const input = assistantPreviewSchema.parse(body);
    const preview = await previewProgramAssistant(clubId, input);
    return NextResponse.json(preview);
  } catch (error: unknown) {
    if (error instanceof ZodError) {
      return NextResponse.json({ error: error.issues[0]?.message ?? 'Invalid request body' }, { status: 400 });
    }

    return NextResponse.json({ error: 'Failed to preview assistant recommendation' }, { status: 500 });
  }
}
