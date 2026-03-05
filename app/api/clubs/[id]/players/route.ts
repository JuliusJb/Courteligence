import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { PlayerSchema } from '@/lib/schemas';

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(_request: NextRequest, context: RouteContext) {
  const { id: clubId } = await context.params;

  try {
    const players = await prisma.player.findMany({
      where: { clubId },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json(players);
  } catch {
    return NextResponse.json({ error: 'Failed to fetch players' }, { status: 500 });
  }
}

export async function POST(request: NextRequest, context: RouteContext) {
  const { id: clubId } = await context.params;

  try {
    const body = await request.json();
    const validated = PlayerSchema.parse(body);

    const email = validated.email?.trim() || undefined;

    if (email) {
      const player = await prisma.player.upsert({
        where: {
          clubId_email: {
            clubId,
            email,
          },
        },
        update: {
          firstName: validated.firstName,
          lastName: validated.lastName,
          phone: validated.phone,
          skillRating: validated.skillRating,
          memberStatus: validated.memberStatus,
          sourceSystem: validated.sourceSystem,
          sourcePlayerId: validated.sourcePlayerId,
        },
        create: {
          clubId,
          firstName: validated.firstName,
          lastName: validated.lastName,
          email,
          phone: validated.phone,
          skillRating: validated.skillRating,
          memberStatus: validated.memberStatus,
          sourceSystem: validated.sourceSystem,
          sourcePlayerId: validated.sourcePlayerId,
          createdAt: validated.createdAt,
        },
      });

      return NextResponse.json(player, { status: 201 });
    }

    const player = await prisma.player.create({
      data: {
        clubId,
        firstName: validated.firstName,
        lastName: validated.lastName,
        phone: validated.phone,
        skillRating: validated.skillRating,
        memberStatus: validated.memberStatus,
        sourceSystem: validated.sourceSystem,
        sourcePlayerId: validated.sourcePlayerId,
        createdAt: validated.createdAt,
      },
    });

    return NextResponse.json(player, { status: 201 });
  } catch (error: unknown) {
    if (error && typeof error === 'object' && 'name' in error && error.name === 'ZodError') {
      return NextResponse.json({ error: 'Validation failed' }, { status: 400 });
    }
    return NextResponse.json({ error: 'Failed to create player' }, { status: 500 });
  }
}
