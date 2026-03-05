import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { reportScheduleSchema } from '@/lib/schemas/expansion';
import { zodErrorResponse } from '@/lib/server/expansion';

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function POST(request: NextRequest, context: RouteContext) {
  const { id: clubId } = await context.params;

  try {
    const body = await request.json();
    const input = reportScheduleSchema.parse(body);

    const schedule = await prisma.scheduledReport.create({
      data: {
        clubId,
        templateId: input.templateId,
        recipientsJson: input.recipients,
        frequency: input.frequency,
        nextRunAt: input.nextRunAt,
        format: input.format,
      },
    });

    return NextResponse.json(schedule, { status: 201 });
  } catch (error: unknown) {
    return NextResponse.json({ error: zodErrorResponse(error)[0] }, { status: 400 });
  }
}
