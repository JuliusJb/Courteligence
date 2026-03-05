'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

interface TrialInfo {
  subscriptionStatus: string;
  trialDaysRemaining: number | null;
}

export function TrialBanner({ clubId }: { clubId: string }) {
  const [trial, setTrial] = useState<TrialInfo | null>(null);

  useEffect(() => {
    fetch('/api/auth/me')
      .then((r) => r.json())
      .then((data) => {
        if (data.club) {
          setTrial({
            subscriptionStatus: data.club.subscriptionStatus,
            trialDaysRemaining: data.club.trialDaysRemaining,
          });
        }
      })
      .catch(() => {});
  }, [clubId]);

  if (!trial || trial.subscriptionStatus !== 'trial') return null;

  const days = trial.trialDaysRemaining ?? 0;
  const isExpiringSoon = days <= 3;

  return (
    <div
      className={`flex items-center justify-between px-4 py-2 text-sm font-medium ${
        isExpiringSoon
          ? 'bg-amber-500/15 border-b border-amber-500/30 text-amber-300'
          : 'bg-[var(--accent-subtle)] border-b border-[var(--border-subtle)] text-[var(--text-secondary)]'
      }`}
    >
      <span>
        {days > 0
          ? `Free trial · ${days} day${days === 1 ? '' : 's'} remaining`
          : 'Your free trial has ended'}
      </span>
      <Link
        href="/upgrade"
        className={`ml-4 rounded px-2.5 py-0.5 text-xs font-semibold transition ${
          isExpiringSoon
            ? 'bg-amber-500 text-white hover:bg-amber-600'
            : 'bg-[var(--accent)] text-white hover:opacity-90'
        }`}
      >
        Upgrade
      </Link>
    </div>
  );
}
