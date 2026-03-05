import { NextRequest, NextResponse } from 'next/server';
import { runProviderSync, zodErrorResponse } from '@/lib/server/expansion';

type RouteContext = {
  params: Promise<{ id: string; provider: string }>;
};

export async function POST(request: NextRequest, context: RouteContext) {
  const { id: clubId, provider } = await context.params;

  try {
    const body = await request.json();
    const result = await runProviderSync(clubId, provider, body);
    return NextResponse.json(result, { status: 201 });
  } catch (error: unknown) {
    return NextResponse.json({ error: zodErrorResponse(error)[0] }, { status: 400 });
  }
}
