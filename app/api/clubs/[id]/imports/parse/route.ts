import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import {
  CANONICAL_BOOKING_COLUMNS,
  CANONICAL_PLAYER_COLUMNS,
  getPreviewRows,
  parseCsvText,
  suggestColumnMapping,
} from '@/ingest';
import { CsvParseSchema, ImportTypeEnum } from '@/lib/schemas';
import { MappingEntity } from '@prisma/client';
import { z } from 'zod';

type RouteContext = {
  params: Promise<{ id: string }>;
};

function typeToEntity(type: z.infer<typeof ImportTypeEnum>): MappingEntity {
  if (type === 'players') {
    return MappingEntity.players;
  }
  if (type === 'bookings') {
    return MappingEntity.bookings;
  }
  return MappingEntity.mixed;
}

export async function POST(request: NextRequest, context: RouteContext) {
  const { id: clubId } = await context.params;

  try {
    const body = await request.json();
    const parsedBody = CsvParseSchema.parse({ csvText: body.csvText });
    const type = ImportTypeEnum.parse(body.type ?? 'mixed');
    const sourceSystem = (body.sourceSystem as string | undefined)?.trim() || 'custom';

    const parsed = parseCsvText(parsedBody.csvText);
    const suggestedMapping = suggestColumnMapping(parsed.headers, type);

    const persisted = await prisma.columnMapping.findUnique({
      where: {
        clubId_sourceSystem_entity: {
          clubId,
          sourceSystem,
          entity: typeToEntity(type),
        },
      },
    });

    return NextResponse.json({
      headers: parsed.headers,
      previewRows: getPreviewRows(parsed.rows),
      totalRows: parsed.rows.length,
      canonicalColumns:
        type === 'players'
          ? CANONICAL_PLAYER_COLUMNS
          : type === 'bookings'
            ? CANONICAL_BOOKING_COLUMNS
            : [...CANONICAL_PLAYER_COLUMNS, ...CANONICAL_BOOKING_COLUMNS],
      suggestedMapping,
      persistedMapping: persisted?.mappingJson ?? null,
    });
  } catch (error: unknown) {
    if (error && typeof error === 'object' && 'name' in error && error.name === 'ZodError') {
      return NextResponse.json({ error: 'Invalid parse request' }, { status: 400 });
    }

    return NextResponse.json({ error: 'Failed to parse CSV' }, { status: 500 });
  }
}
