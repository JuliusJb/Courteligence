import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { portfolioClubCreateSchema } from '@/lib/schemas/expansion';
import { toSportType, zodErrorResponse } from '@/lib/server/expansion';

export async function GET() {
  try {
    const clubs = await prisma.club.findMany({
      where: {
        deletedAt: null,
      },
      include: {
        portfolio: true,
      },
      orderBy: [{ portfolioId: 'asc' }, { name: 'asc' }],
    });

    return NextResponse.json(clubs);
  } catch {
    return NextResponse.json({ error: 'Failed to fetch portfolio clubs' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const payload = await request.json();
    const input = portfolioClubCreateSchema.parse(payload);

    const portfolio = input.portfolioId
      ? await prisma.portfolio.findUnique({ where: { id: input.portfolioId } })
      : await prisma.portfolio.create({
          data: {
            consultantOrgId: input.consultantOrgId ?? 'default_consultant_org',
            name: input.portfolioName ?? 'Default Portfolio',
          },
        });

    if (!portfolio) {
      return NextResponse.json({ error: 'Portfolio not found' }, { status: 404 });
    }

    const club = await prisma.club.create({
      data: {
        portfolioId: portfolio.id,
        name: input.name,
        sportType: toSportType(input.sportType),
        city: input.city,
        country: input.country,
        timezone: input.timezone,
        totalCourts: input.totalCourts,
        primeHoursDefinitionJson: input.primeHourDefinition ?? null,
        primeHourDefinition: input.primeHourDefinition,
        pricingPrime: input.pricingPrime,
        pricingOffPeak: input.pricingOffPeak,
        benchmarkOptIn: input.benchmarkOptIn,
      },
    });

    return NextResponse.json({ portfolio, club }, { status: 201 });
  } catch (error: unknown) {
    return NextResponse.json({ error: zodErrorResponse(error)[0] }, { status: 400 });
  }
}
