import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { recomputeLifecycleProfiles } from '@/lib/server/expansion';

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(_request: NextRequest, context: RouteContext) {
  const { id: clubId } = await context.params;

  try {
    await recomputeLifecycleProfiles(clubId);

    const [profiles, players] = await Promise.all([
      prisma.playerLifecycleProfile.findMany({ where: { clubId } }),
      prisma.player.findMany({ where: { clubId } }),
    ]);

    const distribution = {
      new: 0,
      active: 0,
      at_risk: 0,
      churned: 0,
      high_value: 0,
      price_sensitive: 0,
    };

    profiles.forEach((profile) => {
      distribution[profile.lifecycleStage] += 1;
    });

    return NextResponse.json({
      distribution,
      avgRetentionScore:
        profiles.length > 0
          ? profiles.reduce((sum, profile) => sum + profile.retentionScore, 0) / profiles.length
          : 0,
      avgWtpScore:
        profiles.length > 0 ? profiles.reduce((sum, profile) => sum + profile.wtpScore, 0) / profiles.length : 0,
      playerCount: players.length,
    });
  } catch {
    return NextResponse.json({ error: 'Failed to compute lifecycle summary' }, { status: 500 });
  }
}
