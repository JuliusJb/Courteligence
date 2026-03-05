import { NextRequest, NextResponse } from 'next/server';
import { getHealthIntelligence } from '@/lib/server/expansion';

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(_request: NextRequest, context: RouteContext) {
  const { id: clubId } = await context.params;

  try {
    const payload = await getHealthIntelligence(clubId);
    return NextResponse.json(payload);
  } catch {
    return NextResponse.json({ error: 'Failed to compute health intelligence' }, { status: 500 });
  }
}
