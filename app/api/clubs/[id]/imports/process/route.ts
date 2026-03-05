import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import {
  CANONICAL_BOOKING_COLUMNS,
  CANONICAL_PLAYER_COLUMNS,
  applyMapping,
  parseCsvText,
} from '@/ingest';
import { ImportProcessSchema } from '@/lib/schemas';
import { computeDashboardMetrics } from '@/metrics';
import { persistNormalizedData, validateBookingRows, validatePlayerRows } from '@/normalize';
import { ImportStatus, ImportType, MappingEntity } from '@prisma/client';

type RouteContext = {
  params: Promise<{ id: string }>;
};

function toImportType(value: 'players' | 'bookings' | 'mixed'): ImportType {
  if (value === 'players') {
    return ImportType.players;
  }
  if (value === 'bookings') {
    return ImportType.bookings;
  }
  return ImportType.mixed;
}

function toMappingEntity(value: 'players' | 'bookings' | 'mixed'): MappingEntity {
  if (value === 'players') {
    return MappingEntity.players;
  }
  if (value === 'bookings') {
    return MappingEntity.bookings;
  }
  return MappingEntity.mixed;
}

export async function POST(request: NextRequest, context: RouteContext) {
  const { id: clubId } = await context.params;

  let importJobId: string | null = null;

  try {
    const body = await request.json();
    const validatedBody = ImportProcessSchema.parse(body);

    const parsed = parseCsvText(validatedBody.csvText);

    const importType = toImportType(validatedBody.type);

    const importJob = await prisma.importJob.create({
      data: {
        clubId,
        sourceSystem: validatedBody.sourceSystem,
        type: importType,
        status: ImportStatus.processing,
        fileName: validatedBody.fileName,
      },
    });
    importJobId = importJob.id;

    if (parsed.rows.length > 0) {
      await prisma.rawRow.createMany({
        data: parsed.rows.map((row) => ({
          importJobId: importJob.id,
          rowJson: row,
        })),
      });
    }

    const mappedPlayerRows: Array<{ rowNumber: number; row: Record<string, string | undefined> }> = [];
    const mappedBookingRows: Array<{ rowNumber: number; row: Record<string, string | undefined> }> = [];

    for (let index = 0; index < parsed.rows.length; index += 1) {
      const row = parsed.rows[index];
      const rowNumber = index + 2;

      if (validatedBody.type === 'players' || validatedBody.type === 'mixed') {
        mappedPlayerRows.push({
          rowNumber,
          row: applyMapping(row, validatedBody.mapping, CANONICAL_PLAYER_COLUMNS),
        });
      }

      if (validatedBody.type === 'bookings' || validatedBody.type === 'mixed') {
        const mappedBooking = applyMapping(row, validatedBody.mapping, CANONICAL_BOOKING_COLUMNS);

        if (!mappedBooking.player_email && mappedBookingRows.length < mappedPlayerRows.length) {
          const previousPlayerRow = mappedPlayerRows[mappedPlayerRows.length - 1];
          mappedBooking.player_email = previousPlayerRow?.row.email;
        }

        mappedBookingRows.push({ rowNumber, row: mappedBooking });
      }
    }

    const playerRowsForValidation =
      validatedBody.type === 'bookings'
        ? []
        : validatedBody.type === 'mixed'
          ? mappedPlayerRows.filter(
              ({ row }) => Boolean(row.first_name || row.last_name || row.email)
            )
          : mappedPlayerRows;

    const playerValidation = validatePlayerRows(
      playerRowsForValidation.map((item) => item.row),
      playerRowsForValidation.map((item) => item.rowNumber)
    );

    const bookingRowsForValidation =
      validatedBody.type === 'players'
        ? []
        : validatedBody.type === 'mixed'
          ? mappedBookingRows.filter(
              ({ row }) => Boolean(row.booking_type || row.start_at || row.end_at)
            )
          : mappedBookingRows;

    const bookingValidation = validateBookingRows(
      bookingRowsForValidation.map((item) => item.row),
      bookingRowsForValidation.map((item) => item.rowNumber)
    );

    const allErrors = [...playerValidation.errors, ...bookingValidation.errors].sort(
      (a, b) => a.rowNumber - b.rowNumber
    );

    if (allErrors.length > 0) {
      await prisma.importJob.update({
        where: { id: importJob.id },
        data: { status: ImportStatus.failed },
      });

      return NextResponse.json(
        {
          importJobId: importJob.id,
          status: 'failed',
          errors: allErrors,
        },
        { status: 400 }
      );
    }

    await prisma.columnMapping.upsert({
      where: {
        clubId_sourceSystem_entity: {
          clubId,
          sourceSystem: validatedBody.sourceSystem,
          entity: toMappingEntity(validatedBody.type),
        },
      },
      update: {
        mappingJson: validatedBody.mapping,
      },
      create: {
        clubId,
        sourceSystem: validatedBody.sourceSystem,
        entity: toMappingEntity(validatedBody.type),
        mappingJson: validatedBody.mapping,
      },
    });

    const persistResult = await persistNormalizedData({
      prisma,
      clubId,
      sourceSystem: validatedBody.sourceSystem,
      importType,
      importJobId: importJob.id,
      players: playerValidation.validRows,
      bookings: bookingValidation.validRows,
    });

    await prisma.importJob.update({
      where: { id: importJob.id },
      data: { status: ImportStatus.completed },
    });

    const [club, players, bookings] = await Promise.all([
      prisma.club.findUnique({ where: { id: clubId } }),
      prisma.player.findMany({ where: { clubId } }),
      prisma.booking.findMany({ where: { clubId }, include: { player: true } }),
    ]);

    if (!club) {
      return NextResponse.json({ error: 'Club not found' }, { status: 404 });
    }

    const dashboardMetrics = computeDashboardMetrics({
      club,
      players,
      bookings,
    });

    return NextResponse.json({
      importJobId: importJob.id,
      status: 'completed',
      summary: {
        rawRowsSaved: parsed.rows.length,
        playersValidated: playerValidation.validRows.length,
        bookingsValidated: bookingValidation.validRows.length,
        ...persistResult,
      },
      metrics: dashboardMetrics,
    });
  } catch (error: unknown) {
    if (importJobId) {
      await prisma.importJob.update({
        where: { id: importJobId },
        data: { status: ImportStatus.failed },
      });
    }

    if (error && typeof error === 'object' && 'name' in error && error.name === 'ZodError') {
      return NextResponse.json({ error: 'Invalid import payload' }, { status: 400 });
    }

    return NextResponse.json({ error: 'Import processing failed' }, { status: 500 });
  }
}
