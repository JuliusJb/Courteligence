import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { ClubSchema } from '@/lib/schemas';

export async function GET() {
  try {
    const clubs = await prisma.club.findMany({
      where: { deletedAt: null, active: true },
      orderBy: { createdAt: 'desc' },
    });
    return NextResponse.json(clubs);
  } catch (err) {
    console.error('[GET /api/clubs]', err);
    return NextResponse.json({ error: 'Failed to fetch clubs' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const validated = ClubSchema.parse(body);

    const club = await prisma.club.create({
      data: {
        name: validated.name,
        sportType: validated.sportType || 'pickleball',
        city: validated.city,
        country: validated.country,
        timezone: validated.timezone,
        totalCourts: validated.totalCourts,
      },
    });

    return NextResponse.json(club, { status: 201 });
  } catch (error: unknown) {
    if (error && typeof error === 'object' && 'name' in error && error.name === 'ZodError') {
      return NextResponse.json(
        { error: 'Validation failed', details: (error as { errors?: unknown }).errors },
        { status: 400 }
      );
    }
    console.error('[POST /api/clubs]', error);
    return NextResponse.json({ error: 'Failed to create club' }, { status: 500 });
  }
}
