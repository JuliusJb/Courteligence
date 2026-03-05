export type UserRole = 'admin' | 'club_manager' | 'analyst';

export type SportType = 'pickleball' | 'padel';

export type MemberStatus = 'member' | 'non_member' | 'dropin';

export type BookingType =
  | 'open_play'
  | 'league'
  | 'lesson'
  | 'clinic'
  | 'private_lesson'
  | 'tournament'
  | 'court_rental'
  | 'membership';

export type BookingStatus = 'open' | 'sold_out' | 'waitlist' | 'completed' | 'cancelled';

export type EventStatus = 'scheduled' | 'completed' | 'cancelled';

export type AttendanceStatus = 'present' | 'absent' | 'late' | 'left_early';

export type AttendanceSource = 'booked' | 'walk_in';

export type ImportType = 'players' | 'bookings' | 'mixed';

export type ImportStatus = 'pending' | 'processing' | 'completed' | 'failed';

export type ImportMode = 'manual' | 'api' | 'email';

export type SnapshotType = 'weekly' | 'monthly';

export type SnapshotSource = 'manual' | 'api' | 'email';

export type GoalStatus = 'on_track' | 'at_risk' | 'off_track';

export type LifecycleStage =
  | 'new'
  | 'active'
  | 'at_risk'
  | 'churned'
  | 'high_value'
  | 'price_sensitive';

export type BenchmarkScope = 'portfolio' | 'industry';

export type InsightViewType = 'health' | 'programming' | 'pricing' | 'retention';

export type InsightSeverity = 'low' | 'medium' | 'high' | 'critical';

export type RecommendationTargetLevel = 'player' | 'club';

export type RecommendationStatus = 'suggested' | 'accepted' | 'rejected' | 'draft_created';

export type ProgramCatalogSource = 'manual' | 'ai';

export type ProgramCatalogStatus = 'draft' | 'approved' | 'active' | 'archived';

export type ReportFrequency = 'weekly' | 'monthly';

export type ScheduleStatus = 'active' | 'paused' | 'disabled';

export type ReportFormat = 'pdf' | 'csv' | 'json';

export type ReportRunStatus = 'queued' | 'running' | 'completed' | 'failed';

export type ModelRefreshTrigger = 'new_data' | 'manual';

export type ModelRefreshStatus = 'queued' | 'running' | 'completed' | 'failed';

export type CoachAlertStatus = 'open' | 'acknowledged' | 'dismissed';

export type CoachTaskStatus = 'open' | 'completed';

export type ActionResultStatus = 'applied' | 'undone' | 'failed';

export interface User {
  id: string;
  email: string;
  role: UserRole;
}

export interface Portfolio {
  id: string;
  consultantOrgId: string;
  name: string;
  createdAt: string;
  updatedAt?: string;
}

export interface Club {
  id: string;
  portfolioId?: string;
  name: string;
  sportType?: SportType;
  city: string;
  country: string;
  timezone: string;
  totalCourts: number;
  latitude?: number;
  longitude?: number;
  primeHoursDefinitionJson: string;
  primeHourDefinition?: string;
  pricingPrime?: number;
  pricingOffPeak?: number;
  benchmarkOptIn?: boolean;
  active?: boolean;
  deletedAt?: string;
  createdAt: string;
}

export interface Player {
  id: string;
  clubId: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  skillRating?: number;
  memberStatus: MemberStatus;
  createdAt: string;
  sourceSystem: string;
  sourcePlayerId: string;
}

export interface Event {
  id: string;
  clubId: string;
  name: string;
  bookingType: BookingType;
  startAt: string;
  endAt: string;
  courtNumber?: string;
  capacity?: number;
  status: EventStatus;
  isPrimeTime: boolean;
}

export interface Booking {
  id: string;
  clubId: string;
  playerId?: string;
  eventId?: string;
  snapshotId?: string;
  bookingType: BookingType;
  programName: string;
  startAt: string;
  endAt: string;
  courtNumber?: string;
  price: number;
  capacity?: number;
  enrolled?: number;
  waitlist?: number;
  status: BookingStatus;
  isPrimeTime: boolean;
  revenueEstimate: number;
  sourceSystem: string;
  sourceRowId: string;
}

export interface Attendance {
  id: string;
  clubId: string;
  eventId: string;
  playerId: string;
  status: AttendanceStatus;
  source: AttendanceSource;
  checkedInAt?: string;
  createdAt: string;
}

export interface DataSnapshot {
  id: string;
  clubId: string;
  snapshotType: SnapshotType;
  periodStart: string;
  periodEnd: string;
  source: SnapshotSource;
  ingestJobId?: string;
  createdAt: string;
}

export interface ProgramPerformance {
  id: string;
  clubId: string;
  snapshotId: string;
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
  createdAt?: string;
}

export interface ImportJob {
  id: string;
  clubId: string;
  sourceSystem: string;
  type: ImportType;
  status: ImportStatus;
  mode?: ImportMode;
  validationScore?: number;
  errorCount?: number;
  warningCount?: number;
  processedAt?: string;
  fileName: string;
  createdAt: string;
}

export interface ClubGoal {
  id: string;
  clubId: string;
  metricKey: string;
  baselineValue: number;
  targetValue: number;
  deadline: string;
  description?: string;
  status: GoalStatus;
  lastComputedValue?: number;
  updatedAt: string;
}

export interface PlayerLifecycleProfile {
  id: string;
  clubId: string;
  playerId?: string;
  anonymousId?: string;
  lifecycleStage: LifecycleStage;
  retentionScore: number;
  estimatedLtv: number;
  wtpScore: number;
  lastTransitionAt: string;
}

export interface BenchmarkAggregate {
  id: string;
  scope: BenchmarkScope;
  sportType: SportType;
  metricKey: string;
  periodStart: string;
  periodEnd: string;
  sampleSize: number;
  aggregateValue: number;
  percentilesJson?: Record<string, number>;
}

export interface AIInsight {
  id: string;
  clubId: string;
  snapshotId?: string;
  viewType: InsightViewType;
  severity: InsightSeverity;
  title: string;
  summary: string;
  recommendation: string;
  confidence: number;
  estimatedImpact?: number;
  createdAt: string;
}

export interface AIAnomaly {
  id: string;
  clubId: string;
  snapshotId?: string;
  metricKey: string;
  observedValue: number;
  expectedRange: string;
  severity: InsightSeverity;
  probableCausesJson?: string[];
  detectedAt: string;
}

export interface ProgramRecommendation {
  id: string;
  clubId: string;
  snapshotId?: string;
  targetLevel: RecommendationTargetLevel;
  targetId?: string;
  suggestedProgramJson: Record<string, unknown>;
  enrollmentLikelihood: number;
  projectedRevenueImpact: number;
  outreachMessage?: string;
  status: RecommendationStatus;
}

export interface ProgramCatalog {
  id: string;
  clubId: string;
  name: string;
  type: string;
  schedule: string;
  pricing: number;
  capacity: number;
  targetSegment?: string;
  rationale: string;
  source: ProgramCatalogSource;
  status: ProgramCatalogStatus;
  createdAt: string;
}

export interface ReportTemplate {
  id: string;
  clubId: string;
  name: string;
  configJson: Record<string, unknown>;
  createdAt: string;
}

export interface ScheduledReport {
  id: string;
  clubId: string;
  templateId: string;
  recipients: string[];
  frequency: ReportFrequency;
  nextRunAt: string;
  lastRunAt?: string;
  status: ScheduleStatus;
  format: ReportFormat;
}

export interface ModelRefreshJob {
  id: string;
  clubId: string;
  trigger: ModelRefreshTrigger;
  status: ModelRefreshStatus;
  startedAt?: string;
  finishedAt?: string;
  summary?: string;
}

export interface CoachAlert {
  id: string;
  clubId: string;
  sourceType: string;
  severity: InsightSeverity;
  title: string;
  summary: string;
  actionType: string;
  actionPayloadJson: Record<string, unknown>;
  relatedEntityType?: string;
  relatedEntityId?: string;
  status: CoachAlertStatus;
  dismissedReason?: string;
  createdAt: string;
  acknowledgedAt?: string;
}

export interface CoachTask {
  id: string;
  clubId: string;
  ownerUserId?: string;
  title: string;
  dueAt?: string;
  status: CoachTaskStatus;
  relatedEntityType?: string;
  relatedEntityId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ActionExecutionLog {
  id: string;
  clubId: string;
  actorUserId?: string;
  actionType: string;
  sourceRecommendationId?: string;
  payloadJson: Record<string, unknown>;
  resultStatus: ActionResultStatus;
  resultSummary?: string;
  undoToken?: string;
  undoExpiresAt?: string;
  undoPayloadJson?: Record<string, unknown>;
  appliedEntityType?: string;
  appliedEntityId?: string;
  createdAt: string;
  updatedAt: string;
  undoneAt?: string;
}

export interface OnboardingProgress {
  id: string;
  clubId: string;
  userId: string;
  role: string;
  checklistJson: {
    review_insights: boolean;
    apply_first_action: boolean;
    publish_first_optimized_session: boolean;
  };
  sessionCount: number;
  completedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface InteractionEvent {
  id: string;
  clubId: string;
  userId?: string;
  sessionId?: string;
  eventName: string;
  metadataJson?: Record<string, unknown>;
  occurredAt: string;
  createdAt: string;
}

export interface DashboardFilters {
  startDate?: string;
  endDate?: string;
  bookingType?: BookingType | 'all';
  bookingStatus?: BookingStatus | 'all';
  primeTime?: 'all' | 'prime' | 'off';
}

export interface DashboardKpis {
  total_bookings: number;
  unique_players: number;
  revenue_estimate: number;
  prime_time_share: number;
  no_show_rate: number;
}

export interface RevenuePoint {
  date: string;
  revenue: number;
}

export interface BookingBreakdownPoint {
  bookingType: BookingType;
  count: number;
}

export interface AttendanceRatePoint {
  day: string;
  attendanceRate: number;
}

export interface PlayerLtvRow {
  playerId: string;
  playerName: string;
  bookings: number;
  ltv: number;
  avgSpend: number;
}

export interface PlayerNoShowRow {
  playerId: string;
  playerName: string;
  bookings: number;
  absences: number;
  noShowRate: number;
}

export interface DashboardTrends {
  total_bookings_delta: number;
  revenue_delta: number;
  prime_time_delta: number;
  no_show_delta: number;
}

export interface DashboardRisk {
  id: string;
  title: string;
  description: string;
  severity: 'high' | 'medium';
}

export interface DashboardPayload {
  kpis: DashboardKpis;
  trends: DashboardTrends;
  risks: DashboardRisk[];
  revenueSeries: RevenuePoint[];
  bookingTypeBreakdown: BookingBreakdownPoint[];
  attendanceRateByDay: AttendanceRatePoint[];
  topPlayersByLtv: PlayerLtvRow[];
  worstNoShowPlayers: PlayerNoShowRow[];
}

export interface BookingWithPlayer extends Booking {
  playerName?: string;
  playerEmail?: string;
}

export interface EventWithCounts extends Event {
  bookedCount: number;
  walkInCount: number;
  attendanceRate: number;
}

export interface EventRosterRow {
  attendanceId: string;
  playerId: string;
  playerName: string;
  playerEmail: string;
  source: AttendanceSource;
  attendanceStatus: AttendanceStatus;
  checkedInAt?: string;
  bookingPrice?: number;
}

export interface EventDetailPayload {
  event: Event;
  roster: EventRosterRow[];
  stats: {
    booked: number;
    walkIns: number;
    present: number;
    absent: number;
    late: number;
    leftEarly: number;
  };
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

export interface IntelligenceViewPayload {
  view: InsightViewType;
  observations: IntelligenceObservation[];
  risks: IntelligenceRisk[];
  recommendations: AIInsight[];
  generatedAt: string;
}
