import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { reportTemplateSchema } from '@/lib/schemas/expansion';
import { zodErrorResponse } from '@/lib/server/expansion';

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(_request: NextRequest, context: RouteContext) {
  const { id: clubId } = await context.params;

  try {
    const templates = await prisma.reportTemplate.findMany({
      where: { clubId },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json(templates);
  } catch {
    return NextResponse.json({ error: 'Failed to fetch report templates' }, { status: 500 });
  }
}

export async function POST(request: NextRequest, context: RouteContext) {
  const { id: clubId } = await context.params;

  try {
    const body = await request.json();
    const input = reportTemplateSchema.parse(body);

    const template = await prisma.reportTemplate.create({
      data: {
        clubId,
        name: input.name,
        configJson: input.configJson,
      },
    });

    return NextResponse.json(template, { status: 201 });
  } catch (error: unknown) {
    return NextResponse.json({ error: zodErrorResponse(error)[0] }, { status: 400 });
  }
}
