import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { createClient } from '@supabase/supabase-js';

const PUBLIC_PATHS = ['/', '/login', '/onboarding', '/upgrade'];

function isPublicPath(pathname: string) {
  return PUBLIC_PATHS.some((p) => pathname === p || pathname.startsWith(p + '/'));
}

// Extract club ID from paths like /clubs/[id]/... or /api/clubs/[id]/...
function extractClubId(pathname: string): string | null {
  const match = pathname.match(/^(?:\/api)?\/clubs\/([^/]+)/);
  if (!match) return null;
  const id = match[1];
  // Exclude non-ID segments
  if (!id || id === 'new' || id === 'list') return null;
  return id;
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Always allow public paths, auth APIs, and static assets
  if (isPublicPath(pathname) || pathname.startsWith('/api/auth') || pathname.startsWith('/_next')) {
    return NextResponse.next();
  }

  let response = NextResponse.next({ request });

  // Build session-aware Supabase client
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Not logged in — redirect to login
  if (!user) {
    const loginUrl = new URL('/login', request.url);
    loginUrl.searchParams.set('redirect', pathname);
    return NextResponse.redirect(loginUrl);
  }

  // Club ownership check: does this URL reference a specific club?
  const urlClubId = extractClubId(pathname);
  if (urlClubId) {
    const admin = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      { auth: { autoRefreshToken: false, persistSession: false } }
    );

    const { data: userRecord } = await admin
      .from('User')
      .select('clubId, role')
      .eq('supabaseId', user.id)
      .maybeSingle();

    // Admin users can access any club
    const isAdmin = userRecord?.role === 'admin';

    if (!isAdmin && userRecord?.clubId !== urlClubId) {
      // API routes → 403 JSON
      if (pathname.startsWith('/api/')) {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
      }
      // Page routes → redirect to own club or home
      if (userRecord?.clubId) {
        return NextResponse.redirect(new URL(`/clubs/${userRecord.clubId}/dashboard`, request.url));
      }
      return NextResponse.redirect(new URL('/', request.url));
    }
  }

  return response;
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};
