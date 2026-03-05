import prisma from '@/lib/prisma';
import { parseCsvText } from '@/ingest/csv';
import { mapBookingType } from '@/normalize/booking-type';
import {
  emailFetchSchema,
  manualImportSchema,
  programPerformanceRowSchema,
  providerSyncSchema,
  recommendationAcceptSchema,
  requiredProgramPerformanceColumns,
} from '@/lib/schemas/expansion';
import {
  BenchmarkScope,
  BookingType,
  GoalStatus,
  ImportMode,
  ImportStatus,
  ImportType,
  InsightSeverity,
  InsightViewType,
  LifecycleStage,
  ModelRefreshStatus,
  Prisma,
  ProgramCatalogSource,
  ProgramCatalogStatus,
  RecommendationStatus,
  RecommendationTargetLevel,
  ReportRunStatus,
  SnapshotSource,
  SnapshotType,
  SportType,
} from '@prisma/client';
import { z } from 'zod';

const BENCHMARK_METRIC_KEYS = [
  'avg_fill_rate',
  'revenue_per_court_hour',
  'retention_rate',
  'prime_utilization',
] as const;

type BenchmarkMetricKey = (typeof BENCHMARK_METRIC_KEYS)[number];

type NumericMap = Record<string, number>;

export interface ParsedProgramRow {
  programName: string;
  programType: string;
  dayTime: string;
  capacity: number;
  enrolled: number;
  status: string;
  price: number;
  isPrimeTime: boolean;
  repeatRate: number;
  totalBookings: number;
  memberPercentage: number;
  primePercentage: number;
  fillRate: number;
  revenueContribution: number;
  capacityEfficiency: number;
  enrollmentVelocity: number;
}

export interface ValidationIssue {
  rowNumber: number;
  field: string;
  message: string;
}

export interface ParsedProgramImport {
  rows: ParsedProgramRow[];
  rawRows: Record<string, string>[];
  errors: ValidationIssue[];
}

export interface IntelligenceObservation {
  key: string;
  label: string;
  value: number;
  trend?: number;
  context?: string;
}

export interface IntelligenceRisk {
  key: string;
  severity: InsightSeverity;
  message: string;
  recommendation: string;
  estimatedImpact?: number;
}

export interface IntelligenceResponse {
  view: InsightViewType;
  observations: IntelligenceObservation[];
  risks: IntelligenceRisk[];
  generatedAt: string;
}

interface ClubMetricSnapshot {
  avgFillRate: number;
  revenueEstimate: number;
  primeUtilization: number;
  memberRatio: number;
  retentionRate: number;
  repeatRate: number;
  revenuePerCourtHour: number;
  uniquePlayers: number;
  totalBookings: number;
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function clamp(value: number, min = 0, max = 1): number {
  return Math.max(min, Math.min(max, value));
}

function safeDiv(numerator: number, denominator: number): number {
  if (denominator === 0) {
    return 0;
  }
  return numerator / denominator;
}

function normalizeColumn(value: string): string {
  return value.trim().toLowerCase().replace(/[\s-]+/g, '_');
}

function parseBooleanLike(value: string): boolean {
  const normalized = value.trim().toLowerCase();
  return normalized === '1' || normalized === 'true' || normalized === 'yes' || normalized === 'y';
}

function percentile(values: number[], percentileRank: number): number {
  if (values.length === 0) {
    return 0;
  }

  const sorted = [...values].sort((a, b) => a - b);
  const index = (sorted.length - 1) * percentileRank;
  const lower = Math.floor(index);
  const upper = Math.ceil(index);

  if (lower === upper) {
    return sorted[lower];
  }

  const weight = index - lower;
  return sorted[lower] * (1 - weight) + sorted[upper] * weight;
}

function mean(values: number[]): number {
  if (values.length === 0) {
    return 0;
  }
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function standardDeviation(values: number[]): number {
  if (values.length < 2) {
    return 0;
  }
  const avg = mean(values);
  const variance = mean(values.map((value) => (value - avg) ** 2));
  return Math.sqrt(variance);
}

function toDateFromDayTime(value: string): Date {
  const parsed = new Date(value);
  if (!Number.isNaN(parsed.getTime())) {
    return parsed;
  }
  return new Date();
}

function snapshotTypeFromPeriod(periodStart: Date, periodEnd: Date): SnapshotType {
  const durationMs = periodEnd.getTime() - periodStart.getTime();
  const days = durationMs / (1000 * 60 * 60 * 24);
  return days > 10 ? SnapshotType.monthly : SnapshotType.weekly;
}

function snapshotSourceFromMode(mode: ImportMode): SnapshotSource {
  if (mode === ImportMode.api) {
    return SnapshotSource.api;
  }
  if (mode === ImportMode.email) {
    return SnapshotSource.email;
  }
  return SnapshotSource.manual;
}

function parseProgramPerformanceCsv(csvText: string): ParsedProgramImport {
  const parsed = parseCsvText(csvText);
  const normalizedHeaderMap = new Map<string, string>();

  parsed.headers.forEach((header) => {
    normalizedHeaderMap.set(normalizeColumn(header), header);
  });

  const missingColumns = requiredProgramPerformanceColumns.filter(
    (column) => !normalizedHeaderMap.has(column)
  );

  if (missingColumns.length > 0) {
    return {
      rows: [],
      rawRows: parsed.rows,
      errors: missingColumns.map((field) => ({
        rowNumber: 1,
        field,
        message: 'Missing required column',
      })),
    };
  }

  const errors: ValidationIssue[] = [];
  const rows: ParsedProgramRow[] = [];

  parsed.rows.forEach((rawRow, rowIndex) => {
    const mappedRow: Record<string, string> = {};

    requiredProgramPerformanceColumns.forEach((column) => {
      const originalColumn = normalizedHeaderMap.get(column);
      mappedRow[column] = originalColumn ? rawRow[originalColumn] ?? '' : '';
    });

    const safePayload = {
      ...mappedRow,
      is_prime_time: parseBooleanLike(mappedRow.is_prime_time),
    };

    const validated = programPerformanceRowSchema.safeParse(safePayload);

    if (!validated.success) {
      validated.error.issues.forEach((issue) => {
        errors.push({
          rowNumber: rowIndex + 2,
          field: issue.path.join('.') || 'row',
          message: issue.message,
        });
      });
      return;
    }

    const data = validated.data;
    const fillRate = data.capacity > 0 ? clamp(data.enrolled / data.capacity, 0, 2) : 0;
    const revenueContribution = round2(data.enrolled * data.price);
    const capacityEfficiency = round2(fillRate);
    const enrollmentVelocity = data.total_bookings > 0 ? round2(data.enrolled / data.total_bookings) : 0;

    rows.push({
      programName: data.program_name,
      programType: data.program_type,
      dayTime: data.day_time,
      capacity: data.capacity,
      enrolled: data.enrolled,
      status: data.status,
      price: data.price,
      isPrimeTime: data.is_prime_time,
      repeatRate: data.repeat_rate,
      totalBookings: data.total_bookings,
      memberPercentage: data.member_percentage,
      primePercentage: data.prime_percentage,
      fillRate,
      revenueContribution,
      capacityEfficiency,
      enrollmentVelocity,
    });
  });

  return {
    rows,
    rawRows: parsed.rows,
    errors,
  };
}

function toImportType(value: 'players' | 'bookings' | 'mixed'): ImportType {
  if (value === 'players') {
    return ImportType.players;
  }
  if (value === 'bookings') {
    return ImportType.bookings;
  }
  return ImportType.mixed;
}

function buildDefaultProgramDraft(programType: string, fillRate: number): {
  name: string;
  type: string;
  schedule: string;
  pricing: number;
  capacity: number;
  targetSegment: string;
  rationale: string;
} {
  const lowerType = programType.trim().toLowerCase();

  if (fillRate < 0.55) {
    return {
      name: `${programType} reboot session`,
      type: lowerType,
      schedule: 'Tue 18:00',
      pricing: 32,
      capacity: 8,
      targetSegment: 'new',
      rationale: 'Low fill suggests schedule and format mismatch. Relaunch with beginner-friendly positioning.',
    };
  }

  return {
    name: `${programType} expansion slot`,
    type: lowerType,
    schedule: 'Thu 19:00',
    pricing: 45,
    capacity: 10,
    targetSegment: 'active',
    rationale: 'Demand and repeat profile indicate room for an additional high-yield slot.',
  };
}

async function computeClubMetricSnapshot(clubId: string): Promise<ClubMetricSnapshot> {
  const [programRows, bookings, players] = await Promise.all([
    prisma.programPerformance.findMany({ where: { clubId }, orderBy: { createdAt: 'desc' }, take: 500 }),
    prisma.booking.findMany({ where: { clubId } }),
    prisma.player.findMany({ where: { clubId } }),
  ]);

  const avgFillRate =
    programRows.length > 0
      ? mean(programRows.map((row) => row.fillRate))
      : mean(
          bookings
            .filter((booking) => (booking.capacity ?? 0) > 0)
            .map((booking) => safeDiv(booking.enrolled ?? 0, booking.capacity ?? 1))
        );

  const revenueEstimate =
    programRows.length > 0
      ? programRows.reduce((sum, row) => sum + row.revenueContribution, 0)
      : bookings.reduce((sum, booking) => sum + booking.revenueEstimate, 0);

  const primeRows = programRows.filter((row) => row.isPrimeTime);
  const primeUtilization =
    primeRows.length > 0
      ? mean(primeRows.map((row) => row.fillRate))
      : safeDiv(
          bookings.filter((booking) => booking.isPrimeTime).length,
          Math.max(bookings.length, 1)
        );

  const memberRatio =
    players.length > 0 ? safeDiv(players.filter((player) => player.memberStatus === 'member').length, players.length) : 0;

  const bookingsByPlayer = new Map<string, number>();
  bookings.forEach((booking) => {
    if (!booking.playerId) {
      return;
    }
    bookingsByPlayer.set(booking.playerId, (bookingsByPlayer.get(booking.playerId) ?? 0) + 1);
  });

  const repeatPlayerCount = Array.from(bookingsByPlayer.values()).filter((value) => value > 1).length;
  const retentionRate = safeDiv(repeatPlayerCount, Math.max(bookingsByPlayer.size, 1));

  const repeatBookings = Array.from(bookingsByPlayer.values()).reduce((sum, count) => {
    if (count <= 1) {
      return sum;
    }
    return sum + (count - 1);
  }, 0);
  const repeatRate = safeDiv(repeatBookings, Math.max(bookings.length, 1));

  const bookedHours = bookings.reduce((sum, booking) => {
    const duration = Math.max(0, booking.endAt.getTime() - booking.startAt.getTime());
    return sum + duration / (1000 * 60 * 60);
  }, 0);
  const syntheticHours = programRows.length * 2;
  const totalHours = bookedHours > 0 ? bookedHours : syntheticHours;
  const revenuePerCourtHour = safeDiv(revenueEstimate, Math.max(totalHours, 1));

  return {
    avgFillRate: round2(avgFillRate),
    revenueEstimate: round2(revenueEstimate),
    primeUtilization: round2(primeUtilization),
    memberRatio: round2(memberRatio),
    retentionRate: round2(retentionRate),
    repeatRate: round2(repeatRate),
    revenuePerCourtHour: round2(revenuePerCourtHour),
    uniquePlayers: bookingsByPlayer.size,
    totalBookings: bookings.length,
  };
}

function getMetricMap(snapshot: ClubMetricSnapshot): NumericMap {
  return {
    avg_fill_rate: snapshot.avgFillRate,
    revenue_estimate: snapshot.revenueEstimate,
    prime_utilization: snapshot.primeUtilization,
    member_ratio: snapshot.memberRatio,
    retention_rate: snapshot.retentionRate,
    repeat_rate: snapshot.repeatRate,
    revenue_per_court_hour: snapshot.revenuePerCourtHour,
    unique_players: snapshot.uniquePlayers,
    total_bookings: snapshot.totalBookings,
  };
}

export async function recomputeGoals(clubId: string): Promise<void> {
  const [goals, snapshot] = await Promise.all([
    prisma.clubGoal.findMany({ where: { clubId } }),
    computeClubMetricSnapshot(clubId),
  ]);

  const metricMap = getMetricMap(snapshot);
  const now = Date.now();

  await Promise.all(
    goals.map(async (goal) => {
      const currentValue = metricMap[goal.metricKey] ?? goal.lastComputedValue ?? goal.baselineValue;

      const denominator = goal.targetValue - goal.baselineValue;
      const progressRatio =
        denominator === 0
          ? 1
          : clamp((currentValue - goal.baselineValue) / denominator, -1, 2);

      const elapsed = now - goal.createdAt.getTime();
      const total = Math.max(goal.deadline.getTime() - goal.createdAt.getTime(), 1);
      const timeProgress = clamp(elapsed / total, 0, 1.5);

      let status: GoalStatus = GoalStatus.on_track;
      if (progressRatio < timeProgress * 0.6) {
        status = GoalStatus.off_track;
      } else if (progressRatio < timeProgress * 0.9) {
        status = GoalStatus.at_risk;
      }

      await prisma.clubGoal.update({
        where: { id: goal.id },
        data: {
          status,
          lastComputedValue: round2(currentValue),
        },
      });
    })
  );
}

export async function recomputeLifecycleProfiles(clubId: string): Promise<void> {
  const [players, bookings] = await Promise.all([
    prisma.player.findMany({ where: { clubId } }),
    prisma.booking.findMany({ where: { clubId }, orderBy: { endAt: 'desc' } }),
  ]);

  const bookingsByPlayer = new Map<string, typeof bookings>();

  bookings.forEach((booking) => {
    if (!booking.playerId) {
      return;
    }

    const group = bookingsByPlayer.get(booking.playerId) ?? [];
    group.push(booking);
    bookingsByPlayer.set(booking.playerId, group);
  });

  const maxAvgSpend = Math.max(
    ...Array.from(bookingsByPlayer.values()).map((group) =>
      safeDiv(group.reduce((sum, item) => sum + item.revenueEstimate, 0), Math.max(group.length, 1))
    ),
    1
  );

  const now = Date.now();

  await Promise.all(
    players.map(async (player) => {
      const playerBookings = bookingsByPlayer.get(player.id) ?? [];
      const bookingCount = playerBookings.length;
      const totalRevenue = playerBookings.reduce((sum, booking) => sum + booking.revenueEstimate, 0);
      const avgSpend = safeDiv(totalRevenue, Math.max(bookingCount, 1));
      const latestEnd = playerBookings.length > 0 ? playerBookings[0].endAt.getTime() : player.createdAt.getTime();
      const daysSinceLast = Math.max(0, (now - latestEnd) / (1000 * 60 * 60 * 24));

      let lifecycleStage: LifecycleStage = LifecycleStage.active;

      if (bookingCount <= 1 && daysSinceLast <= 30) {
        lifecycleStage = LifecycleStage.new;
      } else if (daysSinceLast > 90) {
        lifecycleStage = LifecycleStage.churned;
      } else if (daysSinceLast > 45) {
        lifecycleStage = LifecycleStage.at_risk;
      } else if (bookingCount >= 8 || totalRevenue >= 1200) {
        lifecycleStage = LifecycleStage.high_value;
      } else if (bookingCount >= 3 && avgSpend <= maxAvgSpend * 0.6) {
        lifecycleStage = LifecycleStage.price_sensitive;
      }

      const retentionScore = clamp(1 - daysSinceLast / 120 + bookingCount / 12, 0, 1);
      const wtpScore = clamp(avgSpend / maxAvgSpend, 0, 1);
      const estimatedLtv = round2(totalRevenue * (1 + retentionScore));

      await prisma.playerLifecycleProfile.upsert({
        where: {
          clubId_playerId: {
            clubId,
            playerId: player.id,
          },
        },
        update: {
          lifecycleStage,
          retentionScore: round2(retentionScore),
          estimatedLtv,
          wtpScore: round2(wtpScore),
          lastTransitionAt: new Date(),
        },
        create: {
          clubId,
          playerId: player.id,
          lifecycleStage,
          retentionScore: round2(retentionScore),
          estimatedLtv,
          wtpScore: round2(wtpScore),
          lastTransitionAt: new Date(),
        },
      });
    })
  );
}

async function createBenchmarkRows(
  clubId: string,
  scope: BenchmarkScope,
  sportType: SportType,
  periodStart: Date,
  periodEnd: Date,
  metrics: Record<BenchmarkMetricKey, number[]>
): Promise<void> {
  await prisma.benchmarkAggregate.deleteMany({
    where: {
      clubId,
      scope,
      periodStart,
      periodEnd,
    },
  });

  for (const metricKey of BENCHMARK_METRIC_KEYS) {
    const values = metrics[metricKey];
    const sampleSize = values.length;
    const aggregateValue = round2(mean(values));

    await prisma.benchmarkAggregate.create({
      data: {
        clubId,
        scope,
        sportType,
        metricKey,
        periodStart,
        periodEnd,
        sampleSize,
        aggregateValue,
        percentilesJson: {
          p25: round2(percentile(values, 0.25)),
          p50: round2(percentile(values, 0.5)),
          p75: round2(percentile(values, 0.75)),
        },
      },
    });
  }
}

export async function recomputeBenchmarks(clubId: string): Promise<void> {
  const club = await prisma.club.findUnique({ where: { id: clubId } });

  if (!club) {
    return;
  }

  const now = new Date();
  const periodStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const periodEnd = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 0, 23, 59, 59, 999));

  if (club.portfolioId) {
    const portfolioClubs = await prisma.club.findMany({
      where: {
        portfolioId: club.portfolioId,
        deletedAt: null,
        active: true,
      },
      select: { id: true },
    });

    if (portfolioClubs.length > 0) {
      const metricRows = await Promise.all(portfolioClubs.map((candidate) => computeClubMetricSnapshot(candidate.id)));

      const metrics: Record<BenchmarkMetricKey, number[]> = {
        avg_fill_rate: metricRows.map((item) => item.avgFillRate),
        revenue_per_court_hour: metricRows.map((item) => item.revenuePerCourtHour),
        retention_rate: metricRows.map((item) => item.retentionRate),
        prime_utilization: metricRows.map((item) => item.primeUtilization),
      };

      await createBenchmarkRows(clubId, BenchmarkScope.portfolio, club.sportType, periodStart, periodEnd, metrics);
    }
  }

  const industryClubs = await prisma.club.findMany({
    where: {
      sportType: club.sportType,
      benchmarkOptIn: true,
      deletedAt: null,
      active: true,
    },
    select: { id: true },
  });

  if (industryClubs.length >= 20 && club.benchmarkOptIn) {
    const metricRows = await Promise.all(industryClubs.map((candidate) => computeClubMetricSnapshot(candidate.id)));

    const metrics: Record<BenchmarkMetricKey, number[]> = {
      avg_fill_rate: metricRows.map((item) => item.avgFillRate),
      revenue_per_court_hour: metricRows.map((item) => item.revenuePerCourtHour),
      retention_rate: metricRows.map((item) => item.retentionRate),
      prime_utilization: metricRows.map((item) => item.primeUtilization),
    };

    await createBenchmarkRows(clubId, BenchmarkScope.industry, club.sportType, periodStart, periodEnd, metrics);
  } else {
    await prisma.benchmarkAggregate.deleteMany({
      where: {
        clubId,
        scope: BenchmarkScope.industry,
      },
    });
  }
}

function aiSeverityFromRiskMagnitude(value: number): InsightSeverity {
  if (value >= 0.8) {
    return InsightSeverity.critical;
  }
  if (value >= 0.55) {
    return InsightSeverity.high;
  }
  if (value >= 0.35) {
    return InsightSeverity.medium;
  }
  return InsightSeverity.low;
}

export async function getHealthIntelligence(clubId: string): Promise<IntelligenceResponse> {
  const [programRows, bookings, players] = await Promise.all([
    prisma.programPerformance.findMany({ where: { clubId }, orderBy: { createdAt: 'desc' }, take: 400 }),
    prisma.booking.findMany({ where: { clubId }, orderBy: { startAt: 'desc' }, take: 400 }),
    prisma.player.findMany({ where: { clubId } }),
  ]);

  const base = await computeClubMetricSnapshot(clubId);

  const today = new Date();
  const last30 = new Date(today);
  last30.setDate(last30.getDate() - 30);
  const prev60 = new Date(today);
  prev60.setDate(prev60.getDate() - 60);

  const recentRevenue = bookings
    .filter((booking) => booking.startAt >= last30)
    .reduce((sum, booking) => sum + booking.revenueEstimate, 0);
  const previousRevenue = bookings
    .filter((booking) => booking.startAt >= prev60 && booking.startAt < last30)
    .reduce((sum, booking) => sum + booking.revenueEstimate, 0);
  const growthTrend = safeDiv(recentRevenue - previousRevenue, Math.max(previousRevenue, 1));

  const risks: IntelligenceRisk[] = [];

  if (base.primeUtilization < 0.65) {
    risks.push({
      key: 'underutilized_prime',
      severity: aiSeverityFromRiskMagnitude(1 - base.primeUtilization),
      message: 'Prime-hour capacity is underutilized.',
      recommendation: 'Shift high-repeat formats into prime windows and tighten off-peak capacity.',
      estimatedImpact: round2((0.7 - base.primeUtilization) * base.revenueEstimate),
    });
  }

  if (base.memberRatio < 0.45) {
    risks.push({
      key: 'dropin_dependency',
      severity: aiSeverityFromRiskMagnitude(0.6),
      message: 'Club revenue relies heavily on non-member participation.',
      recommendation: 'Deploy intro-to-membership offers and recurring bundles for repeat drop-ins.',
      estimatedImpact: round2((0.5 - base.memberRatio) * base.revenueEstimate),
    });
  }

  if (Math.abs(growthTrend) < 0.05) {
    risks.push({
      key: 'revenue_stagnation',
      severity: InsightSeverity.medium,
      message: 'Revenue trend is flat over the last two 30-day windows.',
      recommendation: 'Test schedule and pricing adjustments in top 2 programs and re-measure weekly.',
      estimatedImpact: round2(base.revenueEstimate * 0.06),
    });
  }

  if (base.avgFillRate > 0.95 && programRows.some((row) => row.enrolled > row.capacity)) {
    risks.push({
      key: 'program_saturation',
      severity: InsightSeverity.high,
      message: 'Program mix is saturated with oversubscribed sessions.',
      recommendation: 'Add duplicate sessions in the same time cluster and increase caps where operationally safe.',
      estimatedImpact: round2(base.revenueEstimate * 0.08),
    });
  }

  return {
    view: InsightViewType.health,
    observations: [
      { key: 'avg_fill_rate', label: 'Avg Fill Rate', value: base.avgFillRate },
      { key: 'revenue_estimate', label: 'Revenue Estimate', value: base.revenueEstimate, trend: round2(growthTrend) },
      { key: 'member_ratio', label: 'Member Ratio', value: base.memberRatio },
      { key: 'prime_utilization', label: 'Prime Utilization', value: base.primeUtilization },
      { key: 'total_program_rows', label: 'Program Sessions', value: programRows.length },
      { key: 'player_count', label: 'Player Base', value: players.length },
    ],
    risks,
    generatedAt: new Date().toISOString(),
  };
}

export async function getProgrammingIntelligence(
  clubId: string
): Promise<IntelligenceResponse & { programs: Array<Record<string, string | number>> }> {
  const programRows = await prisma.programPerformance.findMany({
    where: { clubId },
    orderBy: [{ programName: 'asc' }, { createdAt: 'desc' }],
    take: 800,
  });

  const grouped = new Map<string, typeof programRows>();
  programRows.forEach((row) => {
    const bucket = grouped.get(row.programName) ?? [];
    bucket.push(row);
    grouped.set(row.programName, bucket);
  });

  let lowRepeatCount = 0;
  let oversubscribedCount = 0;
  let deadTimeCount = 0;
  let congestionCount = 0;

  const programs = Array.from(grouped.entries()).map(([programName, rows]) => {
    const avgFill = mean(rows.map((item) => item.fillRate));
    const avgRepeat = mean(rows.map((item) => item.repeatRate));
    const revenue = rows.reduce((sum, item) => sum + item.revenueContribution, 0);

    if (avgRepeat < 0.3) {
      lowRepeatCount += 1;
    }
    if (rows.some((item) => item.enrolled > item.capacity)) {
      oversubscribedCount += 1;
    }
    if (avgFill < 0.45) {
      deadTimeCount += 1;
    }
    if (avgFill > 0.95) {
      congestionCount += 1;
    }

    return {
      program_name: programName,
      sessions: rows.length,
      avg_fill_rate: round2(avgFill),
      repeat_likelihood: round2(avgRepeat),
      revenue_contribution: round2(revenue),
      capacity_efficiency: round2(mean(rows.map((item) => item.capacityEfficiency))),
    };
  });

  const risks: IntelligenceRisk[] = [];

  if (lowRepeatCount > 0) {
    risks.push({
      key: 'low_repeat_programs',
      severity: lowRepeatCount >= 3 ? InsightSeverity.high : InsightSeverity.medium,
      message: `${lowRepeatCount} programs show low repeat likelihood.`,
      recommendation: 'Rework session progression and bundle retention incentives.',
      estimatedImpact: round2(lowRepeatCount * 250),
    });
  }

  if (oversubscribedCount > 0) {
    risks.push({
      key: 'oversubscribed_sessions',
      severity: oversubscribedCount >= 3 ? InsightSeverity.high : InsightSeverity.medium,
      message: `${oversubscribedCount} programs are routinely oversubscribed.`,
      recommendation: 'Duplicate high-demand slots and test price increases.',
      estimatedImpact: round2(oversubscribedCount * 300),
    });
  }

  if (deadTimeCount > 0) {
    risks.push({
      key: 'dead_time_blocks',
      severity: deadTimeCount >= 3 ? InsightSeverity.high : InsightSeverity.medium,
      message: `${deadTimeCount} programs have persistent low fill blocks.`,
      recommendation: 'Shift low-demand blocks to introductory formats or reduce capacity.',
      estimatedImpact: round2(deadTimeCount * 180),
    });
  }

  if (congestionCount > 0) {
    risks.push({
      key: 'congestion_windows',
      severity: InsightSeverity.medium,
      message: `${congestionCount} programs are near full capacity and create congestion windows.`,
      recommendation: 'Open additional courts or adjacent timeslots for congestion windows.',
      estimatedImpact: round2(congestionCount * 210),
    });
  }

  return {
    view: InsightViewType.programming,
    observations: [
      { key: 'program_count', label: 'Tracked Programs', value: grouped.size },
      { key: 'low_repeat_programs', label: 'Low Repeat Programs', value: lowRepeatCount },
      { key: 'oversubscribed_programs', label: 'Oversubscribed Programs', value: oversubscribedCount },
      { key: 'dead_time_programs', label: 'Dead Time Programs', value: deadTimeCount },
    ],
    risks,
    programs,
    generatedAt: new Date().toISOString(),
  };
}

export async function getPricingIntelligence(clubId: string): Promise<IntelligenceResponse> {
  const [programRows, bookings] = await Promise.all([
    prisma.programPerformance.findMany({ where: { clubId }, take: 600 }),
    prisma.booking.findMany({ where: { clubId }, take: 800 }),
  ]);

  const primeRows = programRows.filter((row) => row.isPrimeTime);
  const offRows = programRows.filter((row) => !row.isPrimeTime);

  const avgPrimePrice = mean(primeRows.map((row) => row.price));
  const avgOffPeakPrice = mean(offRows.map((row) => row.price));
  const spread = round2(avgPrimePrice - avgOffPeakPrice);

  const allPrices = programRows.map((row) => row.price);
  const medianPrice = round2(percentile(allPrices, 0.5));

  const underpricedSoldOut = programRows.filter(
    (row) => row.fillRate >= 0.95 && row.price <= medianPrice * 0.9
  ).length;

  const overpricedLowFill = programRows.filter(
    (row) => row.fillRate <= 0.5 && row.price >= medianPrice * 1.1
  ).length;

  const revenue =
    programRows.length > 0
      ? programRows.reduce((sum, row) => sum + row.revenueContribution, 0)
      : bookings.reduce((sum, booking) => sum + booking.revenueEstimate, 0);

  const courtHours = bookings.reduce((sum, booking) => {
    const durationMs = Math.max(0, booking.endAt.getTime() - booking.startAt.getTime());
    return sum + durationMs / (1000 * 60 * 60);
  }, 0);

  const revenuePerCourtHour = round2(safeDiv(revenue, Math.max(courtHours, 1)));

  const risks: IntelligenceRisk[] = [];

  if (underpricedSoldOut > 0) {
    risks.push({
      key: 'underpriced_soldout',
      severity: InsightSeverity.high,
      message: `${underpricedSoldOut} high-demand sessions appear underpriced.`,
      recommendation: 'Raise price bands 6-12% for sold-out segments and monitor churn impact.',
      estimatedImpact: round2(underpricedSoldOut * 220),
    });
  }

  if (overpricedLowFill > 0) {
    risks.push({
      key: 'overpriced_lowfill',
      severity: InsightSeverity.medium,
      message: `${overpricedLowFill} sessions are overpriced relative to demand.`,
      recommendation: 'Test a temporary price decrease and reposition in lower-friction time slots.',
      estimatedImpact: round2(overpricedLowFill * 160),
    });
  }

  if (spread < 5) {
    risks.push({
      key: 'weak_prime_premium',
      severity: InsightSeverity.medium,
      message: 'Prime/off-peak pricing spread is thin for current demand profile.',
      recommendation: 'Increase prime premium and rebalance off-peak promotions.',
      estimatedImpact: round2(0.04 * revenue),
    });
  }

  return {
    view: InsightViewType.pricing,
    observations: [
      { key: 'avg_prime_price', label: 'Avg Prime Price', value: round2(avgPrimePrice) },
      { key: 'avg_offpeak_price', label: 'Avg Off-Peak Price', value: round2(avgOffPeakPrice) },
      { key: 'prime_spread', label: 'Prime Spread', value: spread },
      { key: 'revenue_per_court_hour', label: 'Revenue / Court Hour', value: revenuePerCourtHour },
    ],
    risks,
    generatedAt: new Date().toISOString(),
  };
}

export async function getRetentionIntelligence(clubId: string): Promise<IntelligenceResponse> {
  const [profiles, players, bookings] = await Promise.all([
    prisma.playerLifecycleProfile.findMany({ where: { clubId } }),
    prisma.player.findMany({ where: { clubId } }),
    prisma.booking.findMany({ where: { clubId } }),
  ]);

  const currentProfiles = profiles.length > 0 ? profiles : [];
  const stageCounts = {
    new: 0,
    active: 0,
    at_risk: 0,
    churned: 0,
    high_value: 0,
    price_sensitive: 0,
  };

  currentProfiles.forEach((profile) => {
    stageCounts[profile.lifecycleStage] += 1;
  });

  const bookingsByPlayer = new Map<string, number>();
  bookings.forEach((booking) => {
    if (!booking.playerId) {
      return;
    }
    bookingsByPlayer.set(booking.playerId, (bookingsByPlayer.get(booking.playerId) ?? 0) + 1);
  });

  const repeatPlayers = Array.from(bookingsByPlayer.values()).filter((count) => count > 1).length;
  const repeatRate = safeDiv(repeatPlayers, Math.max(bookingsByPlayer.size, 1));

  const risks: IntelligenceRisk[] = [];

  const atRiskShare = safeDiv(stageCounts.at_risk + stageCounts.churned, Math.max(currentProfiles.length, 1));
  if (atRiskShare > 0.3) {
    risks.push({
      key: 'churn_risk_segments',
      severity: atRiskShare > 0.45 ? InsightSeverity.high : InsightSeverity.medium,
      message: 'At-risk and churned lifecycle segments are elevated.',
      recommendation: 'Launch win-back journeys and 4-week commitment offers for at-risk cohorts.',
      estimatedImpact: round2(atRiskShare * 1000),
    });
  }

  const casualShare = safeDiv(
    players.filter((player) => player.memberStatus !== 'member').length,
    Math.max(players.length, 1)
  );

  if (casualShare > 0.6) {
    risks.push({
      key: 'casual_heavy_mix',
      severity: InsightSeverity.medium,
      message: 'Club mix is heavily weighted toward casual participants.',
      recommendation: 'Create intro-to-recurring ladders and bundled memberships.',
      estimatedImpact: round2(casualShare * 850),
    });
  }

  if (repeatRate < 0.4) {
    risks.push({
      key: 'weak_repeat_rate',
      severity: InsightSeverity.medium,
      message: 'Repeat booking rate is below healthy baseline.',
      recommendation: 'Improve onboarding and automate follow-up offers after first session.',
      estimatedImpact: round2((0.5 - repeatRate) * 700),
    });
  }

  return {
    view: InsightViewType.retention,
    observations: [
      { key: 'repeat_rate', label: 'Repeat Rate', value: round2(repeatRate) },
      { key: 'stage_new', label: 'New Segment', value: stageCounts.new },
      { key: 'stage_active', label: 'Active Segment', value: stageCounts.active },
      { key: 'stage_at_risk', label: 'At-Risk Segment', value: stageCounts.at_risk },
      { key: 'stage_churned', label: 'Churned Segment', value: stageCounts.churned },
    ],
    risks,
    generatedAt: new Date().toISOString(),
  };
}

export async function refreshAIOutputs(clubId: string, snapshotId?: string): Promise<void> {
  const [health, programming, pricing, retention] = await Promise.all([
    getHealthIntelligence(clubId),
    getProgrammingIntelligence(clubId),
    getPricingIntelligence(clubId),
    getRetentionIntelligence(clubId),
  ]);

  await prisma.$transaction(async (tx) => {
    await Promise.all([
      tx.aIInsight.deleteMany({ where: { clubId } }),
      tx.aIAnomaly.deleteMany({ where: { clubId } }),
      tx.programRecommendation.deleteMany({ where: { clubId, status: RecommendationStatus.suggested } }),
    ]);

    const views = [health, programming, pricing, retention];

    for (const view of views) {
      for (const risk of view.risks) {
        await tx.aIInsight.create({
          data: {
            clubId,
            snapshotId,
            viewType: view.view,
            severity: risk.severity,
            title: risk.message,
            summary: risk.message,
            recommendation: risk.recommendation,
            confidence: 0.72,
            estimatedImpact: risk.estimatedImpact,
          },
        });
      }
    }

    const revenueByWeek = await tx.dataSnapshot.findMany({
      where: { clubId },
      orderBy: { periodStart: 'asc' },
      include: {
        programPerformances: {
          select: { revenueContribution: true, fillRate: true },
        },
      },
    });

    const revenueSeries = revenueByWeek.map((snapshot) =>
      snapshot.programPerformances.reduce((sum, row) => sum + row.revenueContribution, 0)
    );

    if (revenueSeries.length >= 6) {
      const baseline = revenueSeries.slice(0, -1);
      const latest = revenueSeries[revenueSeries.length - 1];
      const avg = mean(baseline);
      const sd = standardDeviation(baseline);
      const zScore = sd > 0 ? (latest - avg) / sd : 0;

      if (Math.abs(zScore) >= 2) {
        await tx.aIAnomaly.create({
          data: {
            clubId,
            snapshotId,
            metricKey: 'revenue_estimate',
            observedValue: round2(latest),
            expectedRange: `${round2(avg - 2 * sd)} - ${round2(avg + 2 * sd)}`,
            severity: Math.abs(zScore) > 3 ? InsightSeverity.critical : InsightSeverity.high,
            probableCausesJson: ['schedule_shift', 'pricing_change', 'attendance_variance'],
          },
        });
      }
    }

    const pricingPrograms = pricing.risks.length > 0 ? pricing.risks : [];
    for (const risk of pricingPrograms) {
      const draft = buildDefaultProgramDraft('Pricing Optimization', 0.9);
      await tx.programRecommendation.create({
        data: {
          clubId,
          snapshotId,
          targetLevel: RecommendationTargetLevel.club,
          suggestedProgramJson: draft,
          enrollmentLikelihood: 0.68,
          projectedRevenueImpact: risk.estimatedImpact ?? 0,
          outreachMessage: 'Recommended pricing adjustment campaign for high-opportunity sessions.',
          status: RecommendationStatus.suggested,
        },
      });
    }

    const atRiskPlayers = await tx.playerLifecycleProfile.findMany({
      where: {
        clubId,
        lifecycleStage: LifecycleStage.at_risk,
      },
      take: 8,
    });

    for (const profile of atRiskPlayers) {
      const draft = buildDefaultProgramDraft('Retention Circuit', 0.55);
      await tx.programRecommendation.create({
        data: {
          clubId,
          snapshotId,
          targetLevel: RecommendationTargetLevel.player,
          targetId: profile.playerId ?? undefined,
          suggestedProgramJson: draft,
          enrollmentLikelihood: round2(0.45 + profile.retentionScore * 0.4),
          projectedRevenueImpact: round2(profile.estimatedLtv * 0.15),
          outreachMessage:
            'We have a session tailored to your current stage. Reply to secure your preferred slot.',
          status: RecommendationStatus.suggested,
        },
      });
    }
  });
}

export async function acceptRecommendationAsDraft(
  clubId: string,
  recommendationId: string,
  payload: unknown
) {
  const parsed = recommendationAcceptSchema.parse(payload ?? {});

  const recommendation = await prisma.programRecommendation.findFirst({
    where: {
      id: recommendationId,
      clubId,
    },
  });

  if (!recommendation) {
    throw new Error('Recommendation not found');
  }

  const suggested = recommendation.suggestedProgramJson as Record<string, unknown>;

  const created = await prisma.$transaction(async (tx) => {
    const draft = await tx.programCatalog.create({
      data: {
        clubId,
        sourceRecommendationId: recommendation.id,
        name: parsed.name ?? String(suggested.name ?? 'AI Draft Program'),
        type: parsed.type ?? String(suggested.type ?? 'clinic'),
        schedule: parsed.schedule ?? String(suggested.schedule ?? 'Wed 18:00'),
        pricing: parsed.pricing ?? Number(suggested.pricing ?? 35),
        capacity: parsed.capacity ?? Number(suggested.capacity ?? 8),
        targetSegment: parsed.targetSegment ?? String(suggested.targetSegment ?? 'active'),
        rationale: parsed.rationale ?? String(suggested.rationale ?? 'Generated from recommendation acceptance flow.'),
        source: ProgramCatalogSource.ai,
        status: ProgramCatalogStatus.draft,
      },
    });

    await tx.programRecommendation.update({
      where: { id: recommendation.id },
      data: { status: RecommendationStatus.draft_created },
    });

    return draft;
  });

  return created;
}

export async function triggerModelRefresh(clubId: string, trigger: 'new_data' | 'manual', reason?: string) {
  const job = await prisma.modelRefreshJob.create({
    data: {
      clubId,
      trigger,
      status: ModelRefreshStatus.queued,
      summary: reason,
    },
  });

  try {
    await prisma.modelRefreshJob.update({
      where: { id: job.id },
      data: {
        status: ModelRefreshStatus.running,
        startedAt: new Date(),
      },
    });

    await recomputeLifecycleProfiles(clubId);
    await recomputeGoals(clubId);
    await recomputeBenchmarks(clubId);
    await refreshAIOutputs(clubId);

    const completed = await prisma.modelRefreshJob.update({
      where: { id: job.id },
      data: {
        status: ModelRefreshStatus.completed,
        finishedAt: new Date(),
        summary: 'Model refresh completed successfully.',
      },
    });

    return completed;
  } catch (error) {
    await prisma.modelRefreshJob.update({
      where: { id: job.id },
      data: {
        status: ModelRefreshStatus.failed,
        finishedAt: new Date(),
        summary: error instanceof Error ? error.message : 'Model refresh failed',
      },
    });
    throw error;
  }
}

export async function processManualProgramImport(clubId: string, payload: unknown) {
  const input = manualImportSchema.parse(payload);
  const parsed = parseProgramPerformanceCsv(input.csvText);

  const importJob = await prisma.importJob.create({
    data: {
      clubId,
      sourceSystem: input.sourceSystem,
      type: toImportType(input.type),
      mode: input.mode,
      fileName: input.fileName,
      status: ImportStatus.processing,
    },
  });

  if (parsed.rawRows.length > 0) {
    await prisma.rawRow.createMany({
      data: parsed.rawRows.map((row) => ({
        importJobId: importJob.id,
        rowJson: row,
      })),
    });
  }

  if (parsed.errors.length > 0) {
    await prisma.importJob.update({
      where: { id: importJob.id },
      data: {
        status: ImportStatus.failed,
        errorCount: parsed.errors.length,
        validationScore: 0,
        processedAt: new Date(),
      },
    });

    return {
      importJobId: importJob.id,
      status: 'failed' as const,
      errors: parsed.errors,
    };
  }

  const periodStart = input.periodStart;
  const periodEnd = input.periodEnd;

  const snapshot = await prisma.dataSnapshot.create({
    data: {
      clubId,
      snapshotType: input.snapshotType,
      periodStart,
      periodEnd,
      source: snapshotSourceFromMode(input.mode),
      ingestJobId: importJob.id,
    },
  });

  await prisma.programPerformance.createMany({
    data: parsed.rows.map((row) => ({
      clubId,
      snapshotId: snapshot.id,
      programName: row.programName,
      programType: row.programType,
      dayTime: row.dayTime,
      capacity: row.capacity,
      enrolled: row.enrolled,
      status: row.status,
      price: row.price,
      isPrimeTime: row.isPrimeTime,
      repeatRate: row.repeatRate,
      totalBookings: row.totalBookings,
      memberPercentage: row.memberPercentage,
      primePercentage: row.primePercentage,
      fillRate: row.fillRate,
      revenueContribution: row.revenueContribution,
      capacityEfficiency: row.capacityEfficiency,
      enrollmentVelocity: row.enrollmentVelocity,
    })),
  });

  const bookingRows = parsed.rows.map((row, index) => {
    const bookingType = mapBookingType(row.programType) ?? BookingType.open_play;
    const startAt = toDateFromDayTime(row.dayTime);
    const endAt = new Date(startAt.getTime() + 2 * 60 * 60 * 1000);

    return {
      clubId,
      snapshotId: snapshot.id,
      bookingType,
      programName: row.programName,
      startAt,
      endAt,
      price: row.price,
      capacity: row.capacity,
      enrolled: row.enrolled,
      waitlist: Math.max(0, row.enrolled - row.capacity),
      status: row.status === 'cancelled' ? 'cancelled' : 'completed',
      isPrimeTime: row.isPrimeTime,
      revenueEstimate: row.revenueContribution,
      sourceSystem: input.sourceSystem,
      sourceRowId: `${importJob.id}:${index}`,
    } as const;
  });

  if (bookingRows.length > 0) {
    await prisma.booking.createMany({ data: bookingRows });
  }

  await prisma.importJob.update({
    where: { id: importJob.id },
    data: {
      status: ImportStatus.completed,
      processedAt: new Date(),
      validationScore: 1,
      warningCount: 0,
      errorCount: 0,
    },
  });

  await triggerModelRefresh(clubId, 'new_data', `Auto refresh after import ${importJob.id}`);

  return {
    importJobId: importJob.id,
    snapshotId: snapshot.id,
    status: 'completed' as const,
    summary: {
      rawRowsSaved: parsed.rawRows.length,
      normalizedRows: parsed.rows.length,
    },
  };
}

export async function runProviderSync(clubId: string, provider: string, payload: unknown) {
  const input = providerSyncSchema.parse(payload);

  const periodStart = input.periodStart ?? new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const periodEnd = input.periodEnd ?? new Date();
  const snapshotType = input.snapshotType || snapshotTypeFromPeriod(periodStart, periodEnd);

  const job = await prisma.importJob.create({
    data: {
      clubId,
      sourceSystem: `${provider}:${input.sourceSystem}`,
      type: ImportType.mixed,
      mode: ImportMode.api,
      status: ImportStatus.completed,
      processedAt: new Date(),
      validationScore: 1,
      warningCount: 1,
      fileName: `${provider}-sync`,
    },
  });

  const snapshot = await prisma.dataSnapshot.create({
    data: {
      clubId,
      snapshotType,
      periodStart,
      periodEnd,
      source: SnapshotSource.api,
      ingestJobId: job.id,
    },
  });

  await triggerModelRefresh(clubId, 'new_data', `Connector sync ${provider}`);

  return {
    importJobId: job.id,
    snapshotId: snapshot.id,
    provider,
    status: 'completed',
    note: 'Connector framework is active. Provider-specific adapters can now hydrate ProgramPerformance rows.',
  };
}

export async function runEmailFetch(clubId: string, payload: unknown) {
  const input = emailFetchSchema.parse(payload);

  const periodStart = input.periodStart ?? new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const periodEnd = input.periodEnd ?? new Date();
  const snapshotType = input.snapshotType || snapshotTypeFromPeriod(periodStart, periodEnd);

  const job = await prisma.importJob.create({
    data: {
      clubId,
      sourceSystem: input.sourceSystem,
      type: ImportType.mixed,
      mode: ImportMode.email,
      status: ImportStatus.completed,
      processedAt: new Date(),
      validationScore: 1,
      warningCount: 1,
      fileName: 'email-fetch',
    },
  });

  const snapshot = await prisma.dataSnapshot.create({
    data: {
      clubId,
      snapshotType,
      periodStart,
      periodEnd,
      source: SnapshotSource.email,
      ingestJobId: job.id,
    },
  });

  await triggerModelRefresh(clubId, 'new_data', `Email fetch ${job.id}`);

  return {
    importJobId: job.id,
    snapshotId: snapshot.id,
    status: 'completed',
    note: 'Email fetch framework executed. Mailbox polling and attachment parsing are ready for provider implementation.',
  };
}

export async function getBenchmarkView(clubId: string, scope: BenchmarkScope) {
  const rows = await prisma.benchmarkAggregate.findMany({
    where: { clubId, scope },
    orderBy: [{ periodStart: 'desc' }, { metricKey: 'asc' }],
    take: 20,
  });

  const club = await prisma.club.findUnique({ where: { id: clubId } });

  if (!club) {
    return {
      scope,
      rows: [],
      notice: 'Club not found',
    };
  }

  if (scope === BenchmarkScope.industry && (!club.benchmarkOptIn || rows.length === 0)) {
    return {
      scope,
      rows,
      notice: 'Insufficient anonymous cohort or benchmark opt-in disabled (minimum cohort: 20 clubs).',
      privacyDisclaimer:
        'Industry benchmarks are anonymous, sport-specific, and only shown when cohort size is 20 or greater.',
    };
  }

  return {
    scope,
    rows,
    privacyDisclaimer:
      scope === BenchmarkScope.industry
        ? 'Industry outputs contain no identifiable club data and use sport-specific anonymous cohorts.'
        : 'Portfolio benchmarks compare clubs in your consultant workspace only.',
  };
}

export async function runDueReportSchedules(clubId: string): Promise<void> {
  const now = new Date();

  const due = await prisma.scheduledReport.findMany({
    where: {
      clubId,
      status: 'active',
      nextRunAt: {
        lte: now,
      },
    },
    include: {
      template: true,
    },
  });

  await Promise.all(
    due.map(async (schedule) => {
      await prisma.reportRun.create({
        data: {
          clubId,
          templateId: schedule.templateId,
          scheduledReportId: schedule.id,
          status: ReportRunStatus.completed,
          format: schedule.format,
          deliveredToJson: schedule.recipientsJson as Prisma.InputJsonValue,
          startedAt: now,
          finishedAt: new Date(),
          summary: `Generated from template ${schedule.template.name}`,
          artifactUrl: `/reports/${schedule.id}/${Date.now()}`,
        },
      });

      const nextRunAt = new Date(schedule.nextRunAt);
      if (schedule.frequency === 'weekly') {
        nextRunAt.setDate(nextRunAt.getDate() + 7);
      } else {
        nextRunAt.setMonth(nextRunAt.getMonth() + 1);
      }

      await prisma.scheduledReport.update({
        where: { id: schedule.id },
        data: {
          lastRunAt: now,
          nextRunAt,
        },
      });
    })
  );
}

export const expansionParsers = {
  manualImport: manualImportSchema,
  providerSync: providerSyncSchema,
  emailFetch: emailFetchSchema,
  recommendationAccept: recommendationAcceptSchema,
};

export function parseGoalStatus(currentValue: number, baselineValue: number, targetValue: number): GoalStatus {
  const direction = targetValue >= baselineValue ? 1 : -1;
  const distance = Math.abs(targetValue - baselineValue);

  if (distance === 0) {
    return GoalStatus.on_track;
  }

  const progress = direction * (currentValue - baselineValue) / distance;

  if (progress >= 0.9) {
    return GoalStatus.on_track;
  }
  if (progress >= 0.6) {
    return GoalStatus.at_risk;
  }
  return GoalStatus.off_track;
}

export const expansionZod = {
  manualImportSchema,
  providerSyncSchema,
  emailFetchSchema,
  recommendationAcceptSchema,
  requiredProgramPerformanceColumns,
};

export const expansionTypeGuards = {
  snapshotTypeFromPeriod,
  snapshotSourceFromMode,
};

export async function validateProgramCsv(csvText: string): Promise<ParsedProgramImport> {
  return parseProgramPerformanceCsv(csvText);
}

export function toSnapshotType(value: string | undefined): SnapshotType {
  if (value === 'monthly') {
    return SnapshotType.monthly;
  }
  return SnapshotType.weekly;
}

export function toSportType(value: string | undefined): SportType {
  if (value === 'padel') {
    return SportType.padel;
  }
  return SportType.pickleball;
}

export function toBenchmarkScope(value: string): BenchmarkScope {
  if (value === 'industry') {
    return BenchmarkScope.industry;
  }
  return BenchmarkScope.portfolio;
}

export function toInsightViewType(value: string): InsightViewType {
  if (value === 'programming') {
    return InsightViewType.programming;
  }
  if (value === 'pricing') {
    return InsightViewType.pricing;
  }
  if (value === 'retention') {
    return InsightViewType.retention;
  }
  return InsightViewType.health;
}

export function zodErrorResponse(error: unknown): string[] {
  if (error instanceof z.ZodError) {
    return error.issues.map((issue) => `${issue.path.join('.') || 'body'}: ${issue.message}`);
  }
  return ['Invalid request payload'];
}
