'use client';

import { ReactNode, Suspense, useMemo } from 'react';
import { usePathname } from 'next/navigation';
import { Sidebar } from './Sidebar';
import { TopBar } from './TopBar';
import { CoachActionRail, CoachOnboardingTour } from '@/components/coach';
import { TrialBanner } from '@/components/TrialBanner';

function extractClubId(pathname: string): string | undefined {
  const match = pathname.match(/^\/clubs\/([^/]+)/);
  return match?.[1];
}

function shouldUseShell(pathname: string): boolean {
  if (pathname === '/login') {
    return false;
  }
  return pathname.startsWith('/clubs') || pathname.startsWith('/portfolio');
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const clubId = useMemo(() => extractClubId(pathname), [pathname]);

  if (!shouldUseShell(pathname)) {
    return <>{children}</>;
  }

  return (
    <div className="flex min-h-screen bg-transparent">
      <Sidebar clubId={clubId} />
      <div className="flex min-h-screen flex-1 flex-col">
        {clubId ? <TrialBanner clubId={clubId} /> : null}
        <Suspense fallback={<div className="h-[58px] border-b border-[var(--border-subtle)] bg-[var(--bg-elev-1)]" />}>
          <TopBar clubId={clubId} />
        </Suspense>
        <main className="flex-1 p-4 sm:p-5">{children}</main>
      </div>
      {clubId ? <CoachActionRail clubId={clubId} /> : null}
      {clubId ? <CoachOnboardingTour clubId={clubId} /> : null}
    </div>
  );
}
