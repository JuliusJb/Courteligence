'use client';

import { useEffect, useState } from 'react';
import { Card, CardBody, CardHeader, CardTitle, Table, TBody, TD, TH, THead, TR } from '@/components/ui';
import { formatCurrency, formatPercent } from '@/lib/utils/format';

interface LifecycleSummary {
  distribution: Record<string, number>;
  avgRetentionScore: number;
  avgWtpScore: number;
  playerCount: number;
}

interface PlayerDetail {
  player: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
  };
  profile?: {
    lifecycleStage: string;
    retentionScore: number;
    estimatedLtv: number;
    wtpScore: number;
  };
  stats: {
    totalBookings: number;
    totalRevenue: number;
    avgSpend: number;
    latestBookingAt?: string;
  };
}

export default function LifecycleClient({ clubId }: { clubId: string }) {
  const [summary, setSummary] = useState<LifecycleSummary | null>(null);
  const [players, setPlayers] = useState<Array<{ id: string; firstName: string; lastName: string }>>([]);
  const [selectedPlayer, setSelectedPlayer] = useState<string>('');
  const [detail, setDetail] = useState<PlayerDetail | null>(null);

  useEffect(() => {
    void Promise.all([
      fetch(`/api/clubs/${clubId}/lifecycle/summary`).then((res) => res.json()),
      fetch(`/api/clubs/${clubId}/players`).then((res) => res.json()),
    ]).then(([summaryJson, playersJson]) => {
      setSummary(summaryJson as LifecycleSummary);
      setPlayers((playersJson as Array<{ id: string; firstName: string; lastName: string }>).slice(0, 100));
    });
  }, [clubId]);

  useEffect(() => {
    if (!selectedPlayer) {
      setDetail(null);
      return;
    }

    void fetch(`/api/clubs/${clubId}/lifecycle/players/${selectedPlayer}`)
      .then((res) => res.json())
      .then((json: PlayerDetail) => setDetail(json));
  }, [clubId, selectedPlayer]);

  return (
    <div className="space-y-4 animate-[fadeIn_220ms_ease-out]">
      <div className="grid gap-4 md:grid-cols-4">
        <Card variant="elevated">
          <CardBody>
            <p className="text-[11px] uppercase tracking-[0.08em] text-[var(--text-muted)]">Players</p>
            <p className="kpi-value mt-2 text-2xl">{summary?.playerCount ?? 0}</p>
          </CardBody>
        </Card>
        <Card variant="elevated">
          <CardBody>
            <p className="text-[11px] uppercase tracking-[0.08em] text-[var(--text-muted)]">Avg Retention</p>
            <p className="kpi-value mt-2 text-2xl">{formatPercent(summary?.avgRetentionScore ?? 0)}</p>
          </CardBody>
        </Card>
        <Card variant="elevated">
          <CardBody>
            <p className="text-[11px] uppercase tracking-[0.08em] text-[var(--text-muted)]">Avg WTP</p>
            <p className="kpi-value mt-2 text-2xl">{formatPercent(summary?.avgWtpScore ?? 0)}</p>
          </CardBody>
        </Card>
        <Card variant="elevated">
          <CardBody>
            <p className="text-[11px] uppercase tracking-[0.08em] text-[var(--text-muted)]">At-Risk + Churned</p>
            <p className="kpi-value mt-2 text-2xl">
              {(summary?.distribution?.at_risk ?? 0) + (summary?.distribution?.churned ?? 0)}
            </p>
          </CardBody>
        </Card>
      </div>

      <Card variant="elevated">
        <CardHeader className="flex items-center justify-between">
          <CardTitle>Lifecycle Segment Distribution</CardTitle>
          <select className="ops-control w-64" value={selectedPlayer} onChange={(event) => setSelectedPlayer(event.target.value)}>
            <option value="">Select player for drill-down</option>
            {players.map((player) => (
              <option key={player.id} value={player.id}>{player.firstName} {player.lastName}</option>
            ))}
          </select>
        </CardHeader>
        <CardBody>
          <Table>
            <THead>
              <TR>
                <TH>Stage</TH>
                <TH>Count</TH>
              </TR>
            </THead>
            <TBody>
              {Object.entries(summary?.distribution ?? {}).map(([stage, count]) => (
                <TR key={stage}>
                  <TD>{stage}</TD>
                  <TD>{count}</TD>
                </TR>
              ))}
            </TBody>
          </Table>
        </CardBody>
      </Card>

      {detail ? (
        <Card variant="elevated">
          <CardHeader>
            <CardTitle>Player Lifecycle Detail</CardTitle>
          </CardHeader>
          <CardBody>
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
              <div>
                <p className="text-xs text-[var(--text-muted)]">Player</p>
                <p className="font-semibold">{detail.player.firstName} {detail.player.lastName}</p>
                <p className="text-xs text-[var(--text-muted)]">{detail.player.email}</p>
              </div>
              <div>
                <p className="text-xs text-[var(--text-muted)]">Lifecycle Stage</p>
                <p className="font-semibold">{detail.profile?.lifecycleStage ?? 'n/a'}</p>
              </div>
              <div>
                <p className="text-xs text-[var(--text-muted)]">Estimated LTV</p>
                <p className="font-semibold">{formatCurrency(detail.profile?.estimatedLtv ?? 0)}</p>
              </div>
              <div>
                <p className="text-xs text-[var(--text-muted)]">WTP Score</p>
                <p className="font-semibold">{formatPercent(detail.profile?.wtpScore ?? 0)}</p>
              </div>
            </div>

            <div className="mt-4 grid gap-3 md:grid-cols-3">
              <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elev-2)] p-3">
                <p className="text-xs text-[var(--text-muted)]">Total Bookings</p>
                <p className="kpi-value mt-1 text-xl">{detail.stats.totalBookings}</p>
              </div>
              <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elev-2)] p-3">
                <p className="text-xs text-[var(--text-muted)]">Total Revenue</p>
                <p className="kpi-value mt-1 text-xl">{formatCurrency(detail.stats.totalRevenue)}</p>
              </div>
              <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elev-2)] p-3">
                <p className="text-xs text-[var(--text-muted)]">Avg Spend</p>
                <p className="kpi-value mt-1 text-xl">{formatCurrency(detail.stats.avgSpend)}</p>
              </div>
            </div>
          </CardBody>
        </Card>
      ) : null}
    </div>
  );
}
