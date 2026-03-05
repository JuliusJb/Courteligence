import { z } from 'zod';
import {
  BookingTypeEnum,
  ImportModeEnum,
  ImportTypeEnum,
  InsightSeverityEnum,
  SnapshotTypeEnum,
  SportTypeEnum,
} from '@/lib/schemas';

export const portfolioClubCreateSchema = z.object({
  portfolioId: z.string().optional(),
  consultantOrgId: z.string().min(1).optional(),
  portfolioName: z.string().min(2).optional(),
  name: z.string().min(2),
  sportType: SportTypeEnum.default('pickleball'),
  city: z.string().min(2),
  country: z.string().min(2),
  timezone: z.string().min(3),
  totalCourts: z.coerce.number().int().min(1),
  primeHourDefinition: z.string().optional(),
  pricingPrime: z.coerce.number().nonnegative().optional(),
  pricingOffPeak: z.coerce.number().nonnegative().optional(),
  benchmarkOptIn: z.coerce.boolean().default(false),
});

export const requiredProgramPerformanceColumns = [
  'program_name',
  'program_type',
  'day_time',
  'capacity',
  'enrolled',
  'status',
  'price',
  'is_prime_time',
  'repeat_rate',
  'total_bookings',
  'member_percentage',
  'prime_percentage',
] as const;

export const requiredProgramPerformanceColumnSchema = z.enum(requiredProgramPerformanceColumns);

export const programPerformanceRowSchema = z.object({
  program_name: z.string().min(1),
  program_type: z.string().min(1),
  day_time: z.string().min(1),
  capacity: z.coerce.number().int().nonnegative(),
  enrolled: z.coerce.number().int().nonnegative(),
  status: z.string().min(1),
  price: z.coerce.number().nonnegative(),
  is_prime_time: z.coerce.boolean(),
  repeat_rate: z.coerce.number().min(0).max(1),
  total_bookings: z.coerce.number().int().nonnegative(),
  member_percentage: z.coerce.number().min(0).max(1),
  prime_percentage: z.coerce.number().min(0).max(1),
});

export const manualImportSchema = z.object({
  sourceSystem: z.string().min(1).default('manual_upload'),
  mode: ImportModeEnum.default('manual'),
  snapshotType: SnapshotTypeEnum.default('weekly'),
  periodStart: z.coerce.date(),
  periodEnd: z.coerce.date(),
  fileName: z.string().min(1),
  csvText: z.string().min(1),
  type: ImportTypeEnum.default('mixed'),
});

export const providerSyncSchema = z.object({
  sourceSystem: z.string().min(1).default('connector'),
  snapshotType: SnapshotTypeEnum.default('weekly'),
  periodStart: z.coerce.date().optional(),
  periodEnd: z.coerce.date().optional(),
});

export const emailFetchSchema = z.object({
  sourceSystem: z.string().min(1).default('email'),
  mailbox: z.string().email().optional(),
  snapshotType: SnapshotTypeEnum.default('weekly'),
  periodStart: z.coerce.date().optional(),
  periodEnd: z.coerce.date().optional(),
});

export const goalCreateSchema = z.object({
  metricKey: z.string().min(1),
  baselineValue: z.coerce.number(),
  targetValue: z.coerce.number(),
  deadline: z.coerce.date(),
  description: z.string().optional(),
});

export const goalPatchSchema = z.object({
  metricKey: z.string().min(1).optional(),
  baselineValue: z.coerce.number().optional(),
  targetValue: z.coerce.number().optional(),
  deadline: z.coerce.date().optional(),
  description: z.string().optional(),
  status: z.enum(['on_track', 'at_risk', 'off_track']).optional(),
});

export const recommendationAcceptSchema = z.object({
  name: z.string().optional(),
  type: z.string().optional(),
  schedule: z.string().optional(),
  pricing: z.coerce.number().optional(),
  capacity: z.coerce.number().int().optional(),
  targetSegment: z.string().optional(),
  rationale: z.string().optional(),
});

export const reportTemplateSchema = z.object({
  name: z.string().min(1),
  configJson: z.record(z.string(), z.any()),
});

export const reportScheduleSchema = z.object({
  templateId: z.string().min(1),
  recipients: z.array(z.string().email()).min(1),
  frequency: z.enum(['weekly', 'monthly']),
  nextRunAt: z.coerce.date(),
  format: z.enum(['pdf', 'csv', 'json']).default('pdf'),
});

export const modelRefreshSchema = z.object({
  trigger: z.enum(['new_data', 'manual']).default('manual'),
  reason: z.string().optional(),
});

export const intelligenceSeedSchema = z.object({
  viewType: z.enum(['health', 'programming', 'pricing', 'retention']),
  severity: InsightSeverityEnum,
  title: z.string().min(1),
  summary: z.string().min(1),
  recommendation: z.string().min(1),
  confidence: z.coerce.number().min(0).max(1),
  estimatedImpact: z.coerce.number().optional(),
});

export const programPlannerInputSchema = z.object({
  programType: z.string().optional(),
  preferredBookingType: BookingTypeEnum.optional(),
  targetSegment: z.string().optional(),
});

export type ProgramPerformanceRowInput = z.infer<typeof programPerformanceRowSchema>;
