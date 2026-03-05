'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import type { PlayerAnalytics } from '@/app/api/clubs/[id]/players/analytics/route';
import { Badge, Card, CardBody, CardHeader, CardTitle } from '@/components/ui';

function healthBadge(status: PlayerAnalytics['healthStatus']) {
  if (status === 'active') return <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-xs font-medium text-emerald-400">● Active</span>;
  if (status === 'at_risk') return <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-xs font-medium text-amber-400">● At Risk</span>;
  return <span className="inline-flex items-center gap-1 rounded-full bg-red-500/15 px-2 py-0.5 text-xs font-medium text-red-400">● Churned</span>;
}

function memberBadge(status: PlayerAnalytics['memberStatus']) {
  const labels: Record<string, string> = { member: 'Member', non_member: 'Non-Member', dropin: 'Drop-in' };
  const variants: Record<string, 'success' | 'warning' | 'neutral'> = { member: 'success', non_member: 'neutral', dropin: 'warning' };
  return <Badge variant={variants[status]}>{labels[status]}</Badge>;
}

function formatCurrency(n: number) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(n);
}

function formatDate(iso: string | null) {
  if (!iso) return 'Never';
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function lastSeenLabel(days: number | null) {
  if (days === null) return 'Never';
  if (days === 0) return 'Today';
  if (days === 1) return 'Yesterday';
  return `${days}d ago`;
}

function SlideOver({ player, onClose }: { player: PlayerAnalytics; onClose: () => void }) {
  const overlayRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onKey(e: KeyboardEvent) { if (e.key === 'Escape') onClose(); }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div ref={overlayRef} className="absolute inset-0 bg-black/50" onClick={onClose} />
      {/* Panel */}
      <div className="relative z-10 flex h-full w-full max-w-md flex-col overflow-y-auto bg-[var(--bg-elev-1)] shadow-2xl animate-[slideInRight_180ms_ease-out]">
        {/* Header */}
        <div className="border-b border-[var(--border-subtle)] px-5 py-4">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-lg font-bold text-[var(--text-primary)]">{player.firstName} {player.lastName}</p>
              <p className="text-xs text-[var(--text-muted)]">{player.email}</p>
            </div>
            <button onClick={onClose} className="rounded-lg border border-[var(--border-subtle)] px-2 py-1 text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)]">✕</button>
          </div>
          <div className="mt-2 flex gap-2">
            {memberBadge(player.memberStatus)}
            {healthBadge(player.healthStatus)}
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-4 gap-px border-b border-[var(--border-subtle)] bg-[var(--border-subtle)]">
          {[
            { label: 'Visits', value: player.totalVisits },
            { label: 'LTV', value: formatCurrency(player.ltv) },
            { label: 'Avg/Visit', value: formatCurrency(player.avgSpend) },
            { label: 'Days Since', value: lastSeenLabel(player.daysSinceLastVisit) },
          ].map(({ label, value }) => (
            <div key={label} className="bg-[var(--bg-elev-1)] px-3 py-3 text-center">
              <p className="text-[10px] uppercase tracking-[0.08em] text-[var(--text-muted)]">{label}</p>
              <p className="mt-1 text-sm font-semibold text-[var(--text-primary)]">{value}</p>
            </div>
          ))}
        </div>

        {/* Details */}
        <div className="space-y-4 px-5 py-4">
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <p className="text-xs text-[var(--text-muted)]">First visit</p>
              <p className="font-medium text-[var(--text-primary)]">{formatDate(player.firstSeen)}</p>
            </div>
            <div>
              <p className="text-xs text-[var(--text-muted)]">Last visit</p>
              <p className="font-medium text-[var(--text-primary)]">{formatDate(player.lastSeen)}</p>
            </div>
            <div>
              <p className="text-xs text-[var(--text-muted)]">Favourite session</p>
              <p className="font-medium text-[var(--text-primary)]">{player.favoriteBookingType?.replace(/_/g, ' ') ?? '—'}</p>
            </div>
            {player.skillRating !== null && (
              <div>
                <p className="text-xs text-[var(--text-muted)]">Skill rating</p>
                <p className="font-medium text-[var(--text-primary)]">{player.skillRating}</p>
              </div>
            )}
          </div>

          {/* Booking timeline */}
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-[0.08em] text-[var(--text-muted)]">Last 10 bookings</p>
            {player.recentBookings.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)]">No bookings on record.</p>
            ) : (
              <div className="space-y-2">
                {player.recentBookings.map((b, i) => (
                  <div key={i} className="flex items-center justify-between rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elev-2)] px-3 py-2">
                    <div>
                      <p className="text-xs font-medium text-[var(--text-primary)]">{b.programName || b.type.replace(/_/g, ' ')}</p>
                      <p className="text-[11px] text-[var(--text-muted)]">{formatDate(b.date)}</p>
                    </div>
                    <p className="text-xs font-semibold text-[var(--text-primary)]">{formatCurrency(b.price)}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

type HealthFilter = 'all' | 'active' | 'at_risk' | 'churned';
type MemberFilter = 'all' | 'member' | 'non_member' | 'dropin';

export default function PlayersClient({ clubId }: { clubId: string }) {
  const [players, setPlayers] = useState<PlayerAnalytics[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [memberFilter, setMemberFilter] = useState<MemberFilter>('all');
  const [healthFilter, setHealthFilter] = useState<HealthFilter>('all');
  const [selected, setSelected] = useState<PlayerAnalytics | null>(null);

  useEffect(() => {
    setLoading(true);
    fetch(`/api/clubs/${clubId}/players/analytics`)
      .then((r) => r.json())
      .then((data) => {
        setPlayers(Array.isArray(data) ? data : []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [clubId]);

  const filtered = useMemo(() => {
    return players.filter((p) => {
      if (healthFilter !== 'all' && p.healthStatus !== healthFilter) return false;
      if (memberFilter !== 'all' && p.memberStatus !== memberFilter) return false;
      if (query) {
        const q = query.toLowerCase();
        if (!`${p.firstName} ${p.lastName} ${p.email}`.toLowerCase().includes(q)) return false;
      }
      return true;
    });
  }, [players, query, memberFilter, healthFilter]);

  const summary = useMemo(() => ({
    total: players.length,
    active: players.filter((p) => p.healthStatus === 'active').length,
    at_risk: players.filter((p) => p.healthStatus === 'at_risk').length,
    churned: players.filter((p) => p.healthStatus === 'churned').length,
  }), [players]);

  return (
    <>
      <div className="space-y-4 animate-[fadeIn_200ms_ease-out]">
        {/* Summary bar */}
        {!loading && (
          <div className="flex flex-wrap gap-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elev-1)] px-5 py-3">
            <span className="text-sm text-[var(--text-muted)]">Total: <span className="font-semibold text-[var(--text-primary)]">{summary.total}</span></span>
            <span className="text-sm text-[var(--text-muted)]">Active: <span className="font-semibold text-emerald-400">{summary.active}</span></span>
            <span className="text-sm text-[var(--text-muted)]">At Risk: <span className="font-semibold text-amber-400">{summary.at_risk}</span></span>
            <span className="text-sm text-[var(--text-muted)]">Churned: <span className="font-semibold text-red-400">{summary.churned}</span></span>
          </div>
        )}

        <Card variant="elevated">
          <CardHeader className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle>Players</CardTitle>
              <p className="mt-1 text-xs uppercase tracking-[0.08em] text-[var(--text-muted)]">Journey analytics — click any row for details</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <input
                placeholder="Search name or email"
                className="ops-control w-48"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              <select value={memberFilter} onChange={(e) => setMemberFilter(e.target.value as MemberFilter)} className="ops-control w-36">
                <option value="all">All statuses</option>
                <option value="member">Member</option>
                <option value="non_member">Non-member</option>
                <option value="dropin">Drop-in</option>
              </select>
              <select value={healthFilter} onChange={(e) => setHealthFilter(e.target.value as HealthFilter)} className="ops-control w-36">
                <option value="all">All health</option>
                <option value="active">Active</option>
                <option value="at_risk">At Risk</option>
                <option value="churned">Churned</option>
              </select>
            </div>
          </CardHeader>

          <CardBody>
            {loading ? (
              <p className="text-sm text-[var(--text-muted)]">Loading player analytics…</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-[var(--border-subtle)]">
                      {['Player', 'Status', 'Health', 'Visits', 'LTV', 'Avg/Visit', 'Last Seen'].map((h) => (
                        <th key={h} className="px-3 py-2 text-left text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-muted)]">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)]">
                    {filtered.map((player) => (
                      <tr
                        key={player.id}
                        onClick={() => setSelected(player)}
                        className="cursor-pointer transition-colors hover:bg-[var(--bg-elev-2)]"
                      >
                        <td className="px-3 py-2.5">
                          <p className="font-medium text-[var(--text-primary)]">{player.firstName} {player.lastName}</p>
                          <p className="text-[11px] text-[var(--text-muted)]">{player.email}</p>
                        </td>
                        <td className="px-3 py-2.5">{memberBadge(player.memberStatus)}</td>
                        <td className="px-3 py-2.5">{healthBadge(player.healthStatus)}</td>
                        <td className="px-3 py-2.5 text-[var(--text-primary)]">{player.totalVisits}</td>
                        <td className="px-3 py-2.5 font-semibold text-[var(--text-primary)]">{formatCurrency(player.ltv)}</td>
                        <td className="px-3 py-2.5 text-[var(--text-muted)]">{formatCurrency(player.avgSpend)}</td>
                        <td className="px-3 py-2.5 text-[var(--text-muted)]">{lastSeenLabel(player.daysSinceLastVisit)}</td>
                      </tr>
                    ))}
                    {filtered.length === 0 && (
                      <tr>
                        <td colSpan={7} className="px-3 py-6 text-center text-sm text-[var(--text-muted)]">No players match your filters.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </CardBody>
        </Card>
      </div>

      {selected && <SlideOver player={selected} onClose={() => setSelected(null)} />}
    </>
  );
}
