import { NextResponse } from 'next/server';
import { COACH_INTERACTIVE_FLAG, isCoachInteractiveEnabled } from '@/lib/server/feature-flags';

export async function guardCoachFeature(clubId: string): Promise<NextResponse | null> {
  const enabled = await isCoachInteractiveEnabled(clubId);
  if (enabled) {
    return null;
  }

  return NextResponse.json(
    {
      error: 'coach_interactive_v1 is not enabled for this club',
      featureFlag: COACH_INTERACTIVE_FLAG,
    },
    { status: 403 }
  );
}
