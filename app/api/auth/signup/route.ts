import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient } from '@supabase/supabase-js';

function adminClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } }
  );
}

const signupSchema = z.object({
  supabaseId: z.string(),
  email: z.string().email(),
  clubName: z.string().min(1),
  city: z.string().min(1),
  country: z.string().min(1),
  timezone: z.string().min(1),
  totalCourts: z.number().int().min(1),
  subscriptionTier: z.enum(['starter', 'professional', 'enterprise']).default('starter'),
  sportType: z.enum(['pickleball', 'padel']).default('pickleball'),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = signupSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid request data', details: parsed.error.issues },
        { status: 400 }
      );
    }

    const { supabaseId, email, clubName, city, country, timezone, totalCourts, subscriptionTier, sportType } =
      parsed.data;

    const db = adminClient();

    // Check if user already exists
    const { data: existingUser } = await db
      .from('User')
      .select('id')
      .eq('supabaseId', supabaseId)
      .maybeSingle();

    if (existingUser) {
      return NextResponse.json({ error: 'User already registered' }, { status: 409 });
    }

    const now = new Date();
    const trialEndsAt = new Date(now);
    trialEndsAt.setDate(trialEndsAt.getDate() + 14);

    const clubId = crypto.randomUUID();
    const { error: clubError } = await db.from('Club').insert({
      id: clubId,
      name: clubName,
      sportType,
      city,
      country,
      timezone,
      totalCourts,
      trialStartedAt: now.toISOString(),
      trialEndsAt: trialEndsAt.toISOString(),
      subscriptionStatus: 'trial',
      subscriptionTier,
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
    });

    if (clubError) {
      console.error('[auth/signup] Club insert error:', clubError);
      return NextResponse.json({ error: 'Failed to create club' }, { status: 500 });
    }

    const userId = crypto.randomUUID();
    const { error: userError } = await db.from('User').insert({
      id: userId,
      email,
      passwordHash: '',
      supabaseId,
      clubId,
      role: 'club_manager',
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
    });

    if (userError) {
      console.error('[auth/signup] User insert error:', userError);
      // Clean up the club we just created
      await db.from('Club').delete().eq('id', clubId);
      return NextResponse.json({ error: 'Failed to create user' }, { status: 500 });
    }

    return NextResponse.json({ clubId }, { status: 201 });
  } catch (err) {
    console.error('[auth/signup]', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
