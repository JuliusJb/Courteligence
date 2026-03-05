import { NextRequest, NextResponse } from 'next/server';
import { acceptRecommendationAsDraft, zodErrorResponse } from '@/lib/server/expansion';

type RouteContext = {
  params: Promise<{ id: string; recommendationId: string }>;
};

export async function POST(request: NextRequest, context: RouteContext) {
  const { id: clubId, recommendationId } = await context.params;

  try {
    const body = await request.json();
    const draft = await acceptRecommendationAsDraft(clubId, recommendationId, body);
    return NextResponse.json(draft, { status: 201 });
  } catch (error: unknown) {
    return NextResponse.json({ error: zodErrorResponse(error)[0] }, { status: 400 });
  }
}
