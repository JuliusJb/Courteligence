import { NextRequest, NextResponse } from 'next/server';
import { modelRefreshSchema } from '@/lib/schemas/expansion';
import { triggerModelRefresh, zodErrorResponse } from '@/lib/server/expansion';

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function POST(request: NextRequest, context: RouteContext) {
  const { id: clubId } = await context.params;

  try {
    const body = await request.json();
    const input = modelRefreshSchema.parse(body);
    const job = await triggerModelRefresh(clubId, input.trigger, input.reason);
    return NextResponse.json(job, { status: 201 });
  } catch (error: unknown) {
    return NextResponse.json({ error: zodErrorResponse(error)[0] }, { status: 400 });
  }
}
