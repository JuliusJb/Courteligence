import { NextRequest, NextResponse } from 'next/server';
import { listCoachAlerts } from '@/lib/server/actions';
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

    const alerts = await listCoachAlerts(clubId);
    return NextResponse.json(alerts);
  } catch {
    return NextResponse.json({ error: 'Failed to fetch coach alerts' }, { status: 500 });
  }
}
