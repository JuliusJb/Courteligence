'use client';

import { useEffect, useMemo, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { executeCoachAction, previewProgramAssistant, trackCoachInteraction } from '@/lib/api/coach';
import { getDashboard } from '@/lib/api/dashboard';
import { DashboardPayload } from '@/lib/types/entities';
import { formatCurrency, formatPercent } from '@/lib/utils/format';
import { parseFiltersFromSearchParams, withUpdatedQuery } from '@/lib/utils/query';
import {
  Badge,
  Card,
  CardBody,
  CardHeader,
  CardTitle,
  Modal,
  Skeleton,
  Table,
  TBody,
  TD,
  TH,
  THead,
  TR,
} from '@/components/ui';
import { ChatPanel } from '@/components/ChatPanel';
import { useToast } from '@/components/ui/Toast';
import { chartTheme } from '@/lib/ui/chartTheme';

function optionLabel(value: string): string {
  return value.replace(/_/g, ' ');
}

function TrendBadge({ delta, unit, currency }: { delta: number; unit: string; currency?: boolean }) {
  if (delta === 0) {
    return <p className="mt-1 text-xs text-[var(--text-muted)]">— no change vs last week</p>;
  }
  const isUp = delta > 0;
  const formatted = currency
    ? `$${Math.abs(delta).toLocaleString('en-US', { maximumFractionDigits: 0 })}`
    : `${Math.abs(delta)}${unit}`;
  return (
    <p className={`mt-1 text-xs font-medium ${isUp ? 'text-emerald-400' : 'text-red-400'}`}>
      {isUp ? '↑' : '↓'} {formatted} vs last week
    </p>
  );
}

interface DashboardActionCard {
  id: string;
  title: string;
  message: string;
  payload: {
    name: string;
    type: string;
    schedule: string;
    pricing: number;
    capacity: number;
    targetSegment: string;
    rationale: string;
  };
}

export default function DashboardClient({ clubId }: { clubId: string }) {
  const { pushToast } = useToast();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const filters = useMemo(() => parseFiltersFromSearchParams(searchParams), [searchParams]);

  const [data, setData] = useState<DashboardPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [dismissedCards, setDismissedCards] = useState<string[]>([]);
  const [sampleBannerDismissed, setSampleBannerDismissed] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewCard, setPreviewCard] = useState<DashboardActionCard | null>(null);
  const [previewResult, setPreviewResult] = useState<{
    confidence: number;
    projectedFillRate: number;
    projectedRevenueImpact: number;
    rationale: string;
  } | null>(null);

  useEffect(() => {
    setLoading(true);
    void getDashboard(clubId, filters).then((payload) => {
      setData(payload);
      setLoading(false);
    });
  }, [clubId, filters]);

  const updateFilter = (updates: Record<string, string | undefined>) => {
    const query = withUpdatedQuery(searchParams, updates);
    router.replace(query.length > 0 ? `${pathname}?${query}` : pathname);
  };

  const actionCards = useMemo<DashboardActionCard[]>(() => {
    if (!data) {
      return [];
    }

    const cards: DashboardActionCard[] = [];

    if (data.kpis.prime_time_share < 0.5) {
      cards.push({
        id: 'prime_underutilization',
        title: 'Prime underutilization detected',
        message: 'Create a conversion block to lift prime-hour adoption and improve court-hour yield.',
        payload: {
          name: 'Prime Conversion Block',
          type: 'clinic',
          schedule: 'Wed 19:00',
          pricing: 39,
          capacity: 12,
          targetSegment: 'active',
          rationale: 'Responding to low prime share from dashboard signals.',
        },
      });
    }

    if (data.kpis.no_show_rate > 0.16) {
      cards.push({
        id: 'no_show_risk',
        title: 'No-show risk is elevated',
        message: 'Launch a high-accountability session format and attendance intervention block.',
        payload: {
          name: 'Attendance Recovery Ladder',
          type: 'league',
          schedule: 'Thu 18:30',
          pricing: 34,
          capacity: 10,
          targetSegment: 'at_risk',
          rationale: 'Targets no-show trend with commitment-focused session format.',
        },
      });
    }

    if (data.kpis.revenue_estimate < 15000) {
      cards.push({
        id: 'revenue_push',
        title: 'Revenue trajectory below target',
        message: 'Introduce a recurring premium session to increase predictable weekly yield.',
        payload: {
          name: 'Recurring Premium Drill',
          type: 'lesson',
          schedule: 'Sun 11:00',
          pricing: 49,
          capacity: 8,
          targetSegment: 'high_value',
          rationale: 'Revenue booster based on low current estimate.',
        },
      });
    }

    return cards;
  }, [data]);

  const visibleActionCards = useMemo(
    () => actionCards.filter((card) => !dismissedCards.includes(card.id)),
    [actionCards, dismissedCards]
  );

  const onPreviewImpact = async (card: DashboardActionCard) => {
    try {
      const preview = await previewProgramAssistant(clubId, card.payload);
      setPreviewCard(card);
      setPreviewResult({
        confidence: preview.confidence,
        projectedFillRate: preview.projectedFillRate,
        projectedRevenueImpact: preview.projectedRevenueImpact,
        rationale: preview.rationale,
      });
      setPreviewOpen(true);
      await trackCoachInteraction(clubId, 'recommendation_previewed', { source: 'dashboard_action_card', cardId: card.id }).catch(
        () => undefined
      );
    } catch (error: unknown) {
      pushToast(error instanceof Error ? error.message : 'Preview failed', 'error');
    }
  };

  const onApplyDraft = async (card: DashboardActionCard) => {
    try {
      const execution = await executeCoachAction(clubId, {
        actionType: 'create_program_draft',
        payload: card.payload,
      });

      pushToast(execution.resultSummary ?? 'Draft applied', execution.resultStatus === 'failed' ? 'error' : 'success');
      await trackCoachInteraction(clubId, 'recommendation_applied', { source: 'dashboard_action_card', cardId: card.id }).catch(
        () => undefined
      );
    } catch (error: unknown) {
      pushToast(error instanceof Error ? error.message : 'Apply failed', 'error');
    }
  };

  const onDismissCard = async (card: DashboardActionCard) => {
    setDismissedCards((current) => [...current, card.id]);
    await trackCoachInteraction(clubId, 'recommendation_dismissed', {
      source: 'dashboard_action_card',
      cardId: card.id,
    }).catch(() => undefined);
  };

  if (loading || !data) {
    return (
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 8 }).map((_, index) => (
          <Skeleton key={index} className="h-32" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-5 animate-[fadeIn_220ms_ease-out]">
      {!sampleBannerDismissed && (
        <div className="flex items-center justify-between gap-3 rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-amber-400" />
            <p className="text-sm text-amber-300">
              <span className="font-semibold">Showing sample data.</span>{' '}
              <a href={`/clubs/${clubId}/imports`} className="underline hover:text-amber-200">Import your CSV</a>{' '}
              to see your real club stats.
            </p>
          </div>
          <button
            onClick={() => setSampleBannerDismissed(true)}
            className="text-amber-400 hover:text-amber-200 text-lg leading-none"
            aria-label="Dismiss"
          >
            ×
          </button>
        </div>
      )}

      <div className="grid gap-4 xl:grid-cols-4">
        <div className="space-y-4 xl:col-span-3">
          <Card variant="elevated">
            <CardBody compact className="flex flex-wrap items-center gap-2">
              <select
                value={filters.bookingType ?? 'all'}
                onChange={(event) => updateFilter({ bookingType: event.target.value })}
                className="ops-control w-auto"
              >
                <option value="all">all booking types</option>
                <option value="open_play">open play</option>
                <option value="league">league</option>
                <option value="lesson">lesson</option>
                <option value="clinic">clinic</option>
                <option value="private_lesson">private lesson</option>
                <option value="tournament">tournament</option>
                <option value="court_rental">court rental</option>
                <option value="membership">membership</option>
              </select>

              <select
                value={filters.bookingStatus ?? 'all'}
                onChange={(event) => updateFilter({ status: event.target.value })}
                className="ops-control w-auto"
              >
                <option value="all">all statuses</option>
                <option value="open">open</option>
                <option value="sold_out">sold out</option>
                <option value="waitlist">waitlist</option>
                <option value="completed">completed</option>
                <option value="cancelled">cancelled</option>
              </select>

              <select
                value={filters.primeTime ?? 'all'}
                onChange={(event) => updateFilter({ primeTime: event.target.value })}
                className="ops-control w-auto"
              >
                <option value="all">all slots</option>
                <option value="prime">prime</option>
                <option value="off">off-peak</option>
              </select>
            </CardBody>
          </Card>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
            <Card interactive variant="elevated">
              <CardBody>
                <p className="text-[11px] uppercase tracking-[0.08em] text-[var(--text-muted)]">Total Bookings</p>
                <p className="kpi-value mt-3 text-2xl text-[var(--text-primary)]">{data.kpis.total_bookings}</p>
                <TrendBadge delta={data.trends.total_bookings_delta} unit="" />
              </CardBody>
            </Card>

            <Card interactive variant="elevated">
              <CardBody>
                <p className="text-[11px] uppercase tracking-[0.08em] text-[var(--text-muted)]">Unique Players</p>
                <p className="kpi-value mt-3 text-2xl text-[var(--text-primary)]">{data.kpis.unique_players}</p>
              </CardBody>
            </Card>

            <Card interactive variant="elevated">
              <CardBody>
                <p className="text-[11px] uppercase tracking-[0.08em] text-[var(--text-muted)]">Revenue Estimate</p>
                <p className="kpi-value mt-3 text-2xl text-[var(--text-primary)]">{formatCurrency(data.kpis.revenue_estimate)}</p>
                <TrendBadge delta={data.trends.revenue_delta} unit="$" currency />
              </CardBody>
            </Card>

            <Card interactive variant="elevated">
              <CardBody>
                <p className="text-[11px] uppercase tracking-[0.08em] text-[var(--text-muted)]">Prime Time Share</p>
                <p className="kpi-value mt-3 text-2xl text-[var(--text-primary)]">{formatPercent(data.kpis.prime_time_share)}</p>
                <TrendBadge delta={data.trends.prime_time_delta} unit="pp" />
              </CardBody>
            </Card>

            <Card interactive variant="elevated">
              <CardBody>
                <p className="text-[11px] uppercase tracking-[0.08em] text-[var(--text-muted)]">No-Show Rate</p>
                <p className="kpi-value mt-3 text-2xl text-[var(--text-primary)]">{formatPercent(data.kpis.no_show_rate)}</p>
              </CardBody>
            </Card>
          </div>
        </div>

        <div className="h-96 xl:h-auto">
          <ChatPanel clubId={clubId} />
        </div>
      </div>

      {/* Risks */}
      {data.risks.length > 0 ? (
        <Card variant="elevated" className="animate-[slideUp_185ms_ease-out]">
          <CardHeader>
            <CardTitle>Risks</CardTitle>
            <p className="text-xs text-[var(--text-muted)]">Auto-detected issues that need your attention.</p>
          </CardHeader>
          <CardBody className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {data.risks.map((risk) => (
              <div key={risk.id} className={`rounded-lg border p-4 ${risk.severity === 'high' ? 'border-red-500/40 bg-red-500/10' : 'border-amber-500/40 bg-amber-500/10'}`}>
                <div className="flex items-start gap-2">
                  <span className={`mt-0.5 h-2 w-2 flex-shrink-0 rounded-full ${risk.severity === 'high' ? 'bg-red-400' : 'bg-amber-400'}`} />
                  <div>
                    <p className="text-sm font-semibold text-[var(--text-primary)]">{risk.title}</p>
                    <p className="mt-1 text-xs text-[var(--text-muted)]">{risk.description}</p>
                  </div>
                </div>
              </div>
            ))}
          </CardBody>
        </Card>
      ) : (
        <div className="flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-3">
          <span className="h-2 w-2 rounded-full bg-emerald-400" />
          <p className="text-sm text-emerald-400">All clear — no major risks detected.</p>
        </div>
      )}

      <Card variant="elevated" className="animate-[slideUp_190ms_ease-out]">
        <CardHeader>
          <CardTitle>Opportunities</CardTitle>
          <p className="text-xs text-[var(--text-muted)]">Apply high-priority recommendations in one click.</p>
        </CardHeader>
        <CardBody className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {visibleActionCards.length === 0 ? (
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elev-1)] p-4">
              <p className="text-sm text-[var(--text-muted)]">No open action cards for current filters.</p>
            </div>
          ) : null}

          {visibleActionCards.map((card) => (
            <div key={card.id} className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elev-1)] p-4">
              <p className="text-sm font-semibold text-[var(--text-primary)]">{card.title}</p>
              <p className="mt-2 text-xs text-[var(--text-muted)]">{card.message}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button className="ops-btn ops-btn-secondary !py-1.5 text-xs" onClick={() => void onPreviewImpact(card)}>
                  Preview Impact
                </button>
                <button className="ops-btn ops-btn-primary !py-1.5 text-xs" onClick={() => void onApplyDraft(card)}>
                  Apply Draft
                </button>
                <button className="ops-btn ops-btn-danger !py-1.5 text-xs" onClick={() => void onDismissCard(card)}>
                  Dismiss
                </button>
              </div>
            </div>
          ))}
        </CardBody>
      </Card>

      <div className="grid gap-4 xl:grid-cols-3">
        <Card variant="elevated" className="animate-[slideUp_200ms_ease-out] xl:col-span-2">
          <CardHeader>
            <CardTitle>Revenue Over Time</CardTitle>
          </CardHeader>
          <CardBody className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.revenueSeries}>
                <CartesianGrid strokeDasharray="3 3" stroke={chartTheme.grid} />
                <XAxis dataKey="date" fontSize={11} tickLine={false} axisLine={false} stroke={chartTheme.axis} />
                <YAxis fontSize={11} tickLine={false} axisLine={false} stroke={chartTheme.axis} />
                <Tooltip
                  contentStyle={{
                    background: chartTheme.tooltipBg,
                    border: `1px solid ${chartTheme.tooltipBorder}`,
                    borderRadius: '10px',
                    color: '#e7eef9',
                  }}
                  labelStyle={{ color: '#94a8c6' }}
                />
                <Area type="monotone" dataKey="revenue" stroke={chartTheme.revenueStroke} fill={chartTheme.revenueFill} />
              </AreaChart>
            </ResponsiveContainer>
          </CardBody>
        </Card>

        <Card variant="elevated" className="animate-[slideUp_220ms_ease-out]">
          <CardHeader>
            <CardTitle>Booking Type Breakdown</CardTitle>
          </CardHeader>
          <CardBody className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data.bookingTypeBreakdown}
                  dataKey="count"
                  nameKey="bookingType"
                  innerRadius={52}
                  outerRadius={86}
                  paddingAngle={2}
                >
                  {data.bookingTypeBreakdown.map((point, index) => (
                    <Cell key={point.bookingType} fill={chartTheme.pie[index % chartTheme.pie.length]} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value, name) => [value, optionLabel(name as string)]}
                  contentStyle={{
                    background: chartTheme.tooltipBg,
                    border: `1px solid ${chartTheme.tooltipBorder}`,
                    borderRadius: '10px',
                    color: '#e7eef9',
                  }}
                  labelStyle={{ color: '#94a8c6' }}
                />
              </PieChart>
            </ResponsiveContainer>
          </CardBody>
        </Card>
      </div>

      <Card variant="elevated" className="animate-[slideUp_240ms_ease-out]">
        <CardHeader className="flex items-center justify-between">
          <CardTitle>Attendance Rate by Day</CardTitle>
          <Badge variant="info">Present / Total</Badge>
        </CardHeader>
        <CardBody className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data.attendanceRateByDay}>
              <CartesianGrid strokeDasharray="3 3" stroke={chartTheme.grid} />
              <XAxis dataKey="day" fontSize={11} tickLine={false} axisLine={false} stroke={chartTheme.axis} />
              <YAxis fontSize={11} tickLine={false} axisLine={false} stroke={chartTheme.axis} />
              <Tooltip
                formatter={(value: any) => formatPercent(Number(value ?? 0))}
                contentStyle={{
                  background: chartTheme.tooltipBg,
                  border: `1px solid ${chartTheme.tooltipBorder}`,
                  borderRadius: '10px',
                  color: '#e7eef9',
                }}
                labelStyle={{ color: '#94a8c6' }}
              />
              <Bar dataKey="attendanceRate" fill={chartTheme.attendanceBar} radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </CardBody>
      </Card>

      <div className="grid gap-4 xl:grid-cols-2">
        <Card variant="elevated" className="animate-[slideUp_260ms_ease-out]">
          <CardHeader>
            <CardTitle>Top Players by LTV</CardTitle>
          </CardHeader>
          <CardBody>
            <Table>
              <THead>
                <TR>
                  <TH>Player</TH>
                  <TH>Bookings</TH>
                  <TH>LTV</TH>
                  <TH>Avg Spend</TH>
                </TR>
              </THead>
              <TBody>
                {data.topPlayersByLtv.map((player) => (
                  <TR key={player.playerId}>
                    <TD className="font-medium">{player.playerName}</TD>
                    <TD>{player.bookings}</TD>
                    <TD className="kpi-value">{formatCurrency(player.ltv)}</TD>
                    <TD>{formatCurrency(player.avgSpend)}</TD>
                  </TR>
                ))}
              </TBody>
            </Table>
          </CardBody>
        </Card>

        <Card variant="elevated" className="animate-[slideUp_280ms_ease-out]">
          <CardHeader>
            <CardTitle>Worst No-Show Players</CardTitle>
          </CardHeader>
          <CardBody>
            <Table>
              <THead>
                <TR>
                  <TH>Player</TH>
                  <TH>Bookings</TH>
                  <TH>Absences</TH>
                  <TH>No-Show Rate</TH>
                </TR>
              </THead>
              <TBody>
                {data.worstNoShowPlayers.map((player) => (
                  <TR key={player.playerId}>
                    <TD className="font-medium">{player.playerName}</TD>
                    <TD>{player.bookings}</TD>
                    <TD>{player.absences}</TD>
                    <TD className="kpi-value text-[var(--danger)]">{formatPercent(player.noShowRate)}</TD>
                  </TR>
                ))}
              </TBody>
            </Table>
          </CardBody>
        </Card>
      </div>

      <Modal open={previewOpen} onClose={() => setPreviewOpen(false)} title="Projected Impact Preview">
        <div className="space-y-3">
          <p className="text-sm font-semibold text-[var(--text-primary)]">{previewCard?.title}</p>
          <p className="text-sm text-[var(--text-muted)]">{previewCard?.message}</p>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elev-2)] p-3">
              <p className="text-[11px] uppercase tracking-[0.08em] text-[var(--text-muted)]">Confidence</p>
              <p className="kpi-value mt-1">{previewResult ? formatPercent(previewResult.confidence) : '-'}</p>
            </div>
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elev-2)] p-3">
              <p className="text-[11px] uppercase tracking-[0.08em] text-[var(--text-muted)]">Projected Fill</p>
              <p className="kpi-value mt-1">{previewResult ? formatPercent(previewResult.projectedFillRate) : '-'}</p>
            </div>
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elev-2)] p-3">
              <p className="text-[11px] uppercase tracking-[0.08em] text-[var(--text-muted)]">Revenue Impact</p>
              <p className="kpi-value mt-1">{previewResult ? formatCurrency(previewResult.projectedRevenueImpact) : '-'}</p>
            </div>
          </div>

          <p className="text-xs text-[var(--text-muted)]">{previewResult?.rationale}</p>
        </div>
      </Modal>

    </div>
  );
}
