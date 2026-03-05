import { NextRequest, NextResponse } from 'next/server';
import { processManualProgramImport, zodErrorResponse } from '@/lib/server/expansion';

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function POST(request: NextRequest, context: RouteContext) {
  const { id: clubId } = await context.params;

  try {
    const body = await request.json();
    const result = await processManualProgramImport(clubId, body);

    if (result.status === 'failed') {
      return NextResponse.json(result, { status: 400 });
    }

    return NextResponse.json(result, { status: 201 });
  } catch (error: unknown) {
    return NextResponse.json({ error: zodErrorResponse(error)[0] }, { status: 400 });
  }
}
