'use client';

import { useEffect, useMemo, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { getClubs } from '@/lib/api/clubs';
import { Club } from '@/lib/types/entities';
import { withUpdatedQuery } from '@/lib/utils/query';

interface TopBarProps {
  clubId?: string;
}

function getSectionTitle(pathname: string): string {
  if (pathname.endsWith('/dashboard')) return 'Dashboard';
  if (pathname.endsWith('/intelligence')) return 'Intelligence';
  if (pathname.endsWith('/players')) return 'Players';
  if (pathname.endsWith('/bookings')) return 'Bookings';
  if (pathname.endsWith('/events')) return 'Events';
  if (pathname.includes('/events/')) return 'Attendance Check-In';
  if (pathname.endsWith('/goals')) return 'Goals';
  if (pathname.endsWith('/lifecycle')) return 'Lifecycle';
  if (pathname.endsWith('/benchmarks')) return 'Benchmarks';
  if (pathname.endsWith('/ai')) return 'AI Center';
  if (pathname.endsWith('/programs')) return 'Programs';
  if (pathname.endsWith('/reports')) return 'Reports';
  if (pathname.endsWith('/models')) return 'Model Refresh';
  if (pathname.endsWith('/imports')) return 'Imports';
  if (pathname === '/portfolio') return 'Portfolio';
  if (pathname === '/clubs') return 'Clubs';
  return 'Courteligence';
}

function shouldShowDateRange(pathname: string): boolean {
  return pathname.includes('/dashboard') || pathname.includes('/bookings') || pathname.includes('/events');
}

export function TopBar({ clubId }: TopBarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();

  const [clubs, setClubs] = useState<Club[]>([]);

  useEffect(() => {
    void getClubs().then(setClubs);
  }, []);

  const selectedClub = useMemo(() => clubs.find((club) => club.id === clubId), [clubs, clubId]);

  const start = searchParams.get('start') ?? '';
  const end = searchParams.get('end') ?? '';

  const applyDate = (updates: Record<string, string | undefined>) => {
    const query = withUpdatedQuery(searchParams, updates);
    const nextPath = query.length > 0 ? `${pathname}?${query}` : pathname;
    router.replace(nextPath);
  };

  const handleClubSwitch = (nextClubId: string) => {
    if (!nextClubId) {
      return;
    }

    if (!clubId) {
      router.push(`/clubs/${nextClubId}/dashboard`);
      return;
    }

    const suffix = pathname.replace(`/clubs/${clubId}`, '');
    const target = `/clubs/${nextClubId}${suffix || '/dashboard'}`;
    const query = searchParams.toString();
    router.push(query.length > 0 ? `${target}?${query}` : target);
  };

  return (
    <header className="flex items-center justify-between border-b border-[var(--border-subtle)] bg-[color:rgba(10,19,34,0.88)] px-5 py-3 backdrop-blur-md">
      <div>
        <h1 className="text-base font-semibold tracking-[0.01em] text-[var(--text-primary)]">{getSectionTitle(pathname)}</h1>
        <p className="text-[11px] uppercase tracking-[0.08em] text-[var(--text-muted)]">
          {selectedClub ? selectedClub.name : 'Global workspace'}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {clubs.length > 1 ? (
          <select value={clubId ?? ''} onChange={(event) => handleClubSwitch(event.target.value)} className="ops-control w-auto">
            <option value="">Select club</option>
            {clubs.map((club) => (
              <option key={club.id} value={club.id}>
                {club.name}
              </option>
            ))}
          </select>
        ) : null}

        {shouldShowDateRange(pathname) ? (
          <>
            <input
              type="date"
              value={start}
              onChange={(event) => applyDate({ start: event.target.value || undefined })}
              className="ops-control w-auto"
            />
            <input
              type="date"
              value={end}
              onChange={(event) => applyDate({ end: event.target.value || undefined })}
              className="ops-control w-auto"
            />
          </>
        ) : null}
      </div>
    </header>
  );
}
