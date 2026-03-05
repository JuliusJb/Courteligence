import { NextRequest, NextResponse } from 'next/server';
import { getCoachOnboarding } from '@/lib/server/actions';
import { guardCoachFeature } from '@/lib/server/coach-guard';

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(request: NextRequest, context: RouteContext) {
  const { id: clubId } = await context.params;

  try {
    const blocked = await guardCoachFeature(clubId);
    if (blocked) {
      return blocked;
    }

    const userId = request.nextUrl.searchParams.get('userId') ?? 'demo_head_coach';
    const role = request.nextUrl.searchParams.get('role') ?? 'head_coach';
    const onboarding = await getCoachOnboarding(clubId, userId, role);
    return NextResponse.json(onboarding);
  } catch {
    return NextResponse.json({ error: 'Failed to fetch onboarding progress' }, { status: 500 });
  }
}
