import { NextResponse } from 'next/server';
import { createClient as createServerClient } from '@/lib/supabase/server';
import { createClient } from '@supabase/supabase-js';

function adminClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } }
  );
}

export async function GET() {
  try {
    const supabase = await createServerClient();
    const {
      data: { user: supabaseUser },
    } = await supabase.auth.getUser();

    if (!supabaseUser) {
      return NextResponse.json({ error: 'Unauthenticated' }, { status: 401 });
    }

    const db = adminClient();

    const { data: user, error: userError } = await db
      .from('User')
      .select('id, email, role, clubId')
      .eq('supabaseId', supabaseUser.id)
      .maybeSingle();

    if (userError || !user || !user.clubId) {
      return NextResponse.json({ error: 'User or club not found' }, { status: 404 });
    }

    const { data: club, error: clubError } = await db
      .from('Club')
      .select('id, name, sportType, city, country, totalCourts, trialStartedAt, trialEndsAt, subscriptionStatus, subscriptionTier')
      .eq('id', user.clubId)
      .maybeSingle();

    if (clubError || !club) {
      return NextResponse.json({ error: 'Club not found' }, { status: 404 });
    }

    // Auto-expire trial if past end date
    if (club.subscriptionStatus === 'trial' && club.trialEndsAt && new Date() > new Date(club.trialEndsAt)) {
      await db
        .from('Club')
        .update({ subscriptionStatus: 'expired', updatedAt: new Date().toISOString() })
        .eq('id', club.id);
      club.subscriptionStatus = 'expired';
    }

    const trialDaysRemaining = club.trialEndsAt
      ? Math.max(0, Math.ceil((new Date(club.trialEndsAt).getTime() - Date.now()) / (1000 * 60 * 60 * 24)))
      : null;

    return NextResponse.json({
      user: { id: user.id, email: user.email, role: user.role },
      club: { ...club, trialDaysRemaining },
    });
  } catch (err) {
    console.error('[auth/me]', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
