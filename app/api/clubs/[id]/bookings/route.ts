import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { BookingSchema } from '@/lib/schemas';
import { deriveRevenueEstimate, inferNameFromEmail } from '@/normalize/engine';
import { MemberStatus } from '@prisma/client';

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(_request: NextRequest, context: RouteContext) {
  const { id: clubId } = await context.params;

  try {
    const bookings = await prisma.booking.findMany({
      where: { clubId },
      include: {
        player: true,
      },
      orderBy: { startAt: 'desc' },
    });

    return NextResponse.json(bookings);
  } catch {
    return NextResponse.json({ error: 'Failed to fetch bookings' }, { status: 500 });
  }
}

export async function POST(request: NextRequest, context: RouteContext) {
  const { id: clubId } = await context.params;

  try {
    const body = await request.json();
    const validated = BookingSchema.parse(body);

    let playerId: string | undefined;
    const playerEmail = validated.playerEmail?.trim();

    if (playerEmail) {
      const existing = await prisma.player.findUnique({
        where: {
          clubId_email: {
            clubId,
            email: playerEmail,
          },
        },
      });

      if (existing) {
        playerId = existing.id;
      } else {
        const inferred = inferNameFromEmail(playerEmail);
        const created = await prisma.player.create({
          data: {
            clubId,
            email: playerEmail,
            firstName: inferred.firstName,
            lastName: inferred.lastName,
            memberStatus: MemberStatus.non_member,
          },
        });
        playerId = created.id;
      }
    }

    const revenueEstimate =
      validated.revenueEstimate ??
      deriveRevenueEstimate(validated.bookingType, validated.price, validated.enrolled, validated.capacity);

    const booking = await prisma.booking.create({
      data: {
        clubId,
        playerId,
        bookingType: validated.bookingType,
        programName: validated.programName,
        startAt: validated.startAt,
        endAt: validated.endAt,
        courtNumber: validated.courtNumber,
        price: validated.price,
        capacity: validated.capacity,
        enrolled: validated.enrolled,
        waitlist: validated.waitlist,
        status: validated.status,
        isPrimeTime: validated.isPrimeTime,
        revenueEstimate,
        sourceSystem: validated.sourceSystem,
        sourceRowId: validated.sourceRowId,
      },
      include: {
        player: true,
      },
    });

    return NextResponse.json(booking, { status: 201 });
  } catch (error: unknown) {
    if (error && typeof error === 'object' && 'name' in error && error.name === 'ZodError') {
      return NextResponse.json({ error: 'Validation failed' }, { status: 400 });
    }
    return NextResponse.json({ error: 'Failed to create booking' }, { status: 500 });
  }
}
