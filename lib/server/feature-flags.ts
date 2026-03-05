import prisma from '@/lib/prisma';

export const COACH_INTERACTIVE_FLAG = 'coach_interactive_v1';

function parsePilotClubIds(): string[] {
  const raw = process.env.COACH_INTERACTIVE_PILOT_CLUBS;
  if (!raw) {
    return [];
  }

  return raw
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean);
}

export async function isCoachInteractiveEnabled(clubId: string): Promise<boolean> {
  const configured = parsePilotClubIds();

  if (configured.length > 0) {
    return configured.includes(clubId);
  }

  const clubs = await prisma.club.findMany({
    where: {
      active: true,
      deletedAt: null,
    },
    orderBy: { createdAt: 'asc' },
    take: 5,
    select: { id: true },
  });

  if (clubs.length === 0) {
    return true;
  }

  return clubs.some((club) => club.id === clubId);
}
