import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { MappingEntity } from '@prisma/client';
import { ColumnMappingSchema } from '@/lib/schemas';

type RouteContext = {
  params: Promise<{ id: string }>;
};

function parseEntity(value: string | null): MappingEntity {
  if (value === 'players') {
    return MappingEntity.players;
  }
  if (value === 'bookings') {
    return MappingEntity.bookings;
  }
  return MappingEntity.mixed;
}

export async function GET(request: NextRequest, context: RouteContext) {
  const { id: clubId } = await context.params;
  const sourceSystem = request.nextUrl.searchParams.get('sourceSystem') ?? 'custom';
  const entity = parseEntity(request.nextUrl.searchParams.get('type'));

  try {
    const mapping = await prisma.columnMapping.findUnique({
      where: {
        clubId_sourceSystem_entity: {
          clubId,
          sourceSystem,
          entity,
        },
      },
    });

    return NextResponse.json({ mapping: mapping?.mappingJson ?? null });
  } catch {
    return NextResponse.json({ error: 'Failed to fetch mapping' }, { status: 500 });
  }
}

export async function POST(request: NextRequest, context: RouteContext) {
  const { id: clubId } = await context.params;

  try {
    const body = await request.json();
    const sourceSystem = (body.sourceSystem as string | undefined)?.trim() || 'custom';
    const entity = parseEntity((body.type as string | undefined) ?? 'mixed');
    const mapping = ColumnMappingSchema.parse(body.mapping ?? {});

    const stored = await prisma.columnMapping.upsert({
      where: {
        clubId_sourceSystem_entity: {
          clubId,
          sourceSystem,
          entity,
        },
      },
      update: {
        mappingJson: mapping,
      },
      create: {
        clubId,
        sourceSystem,
        entity,
        mappingJson: mapping,
      },
    });

    return NextResponse.json(stored);
  } catch {
    return NextResponse.json({ error: 'Failed to persist mapping' }, { status: 500 });
  }
}
