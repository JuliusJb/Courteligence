import { NextRequest, NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { onboardingStepCompleteSchema } from '@/lib/schemas/coach';
import { completeOnboardingStep } from '@/lib/server/actions';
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
    const input = onboardingStepCompleteSchema.parse(body);
    const updated = await completeOnboardingStep({
      clubId,
      userId: input.userId,
      role: input.role,
      stepKey: input.stepKey,
    });

    return NextResponse.json(updated);
  } catch (error: unknown) {
    if (error instanceof ZodError) {
      return NextResponse.json({ error: error.issues[0]?.message ?? 'Invalid request body' }, { status: 400 });
    }

    return NextResponse.json({ error: 'Failed to update onboarding step' }, { status: 500 });
  }
}
