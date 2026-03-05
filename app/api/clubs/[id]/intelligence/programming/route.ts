import { NextRequest, NextResponse } from 'next/server';
import { getProgrammingIntelligence } from '@/lib/server/expansion';

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(_request: NextRequest, context: RouteContext) {
  const { id: clubId } = await context.params;

  try {
    const payload = await getProgrammingIntelligence(clubId);
    return NextResponse.json(payload);
  } catch {
    return NextResponse.json({ error: 'Failed to compute programming intelligence' }, { status: 500 });
  }
}
