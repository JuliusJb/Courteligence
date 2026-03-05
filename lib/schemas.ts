import { z } from 'zod';

export const BookingTypeEnum = z.enum([
  'open_play',
  'league',
  'lesson',
  'clinic',
  'private_lesson',
  'tournament',
  'court_rental',
  'membership',
]);

export const BookingStatusEnum = z.enum([
  'open',
  'sold_out',
  'waitlist',
  'completed',
  'cancelled',
]);

export const MemberStatusEnum = z.enum(['member', 'non_member', 'dropin']);

export const SportTypeEnum = z.enum(['pickleball', 'padel']);

export const ImportTypeEnum = z.enum(['players', 'bookings', 'mixed']);

export const ImportModeEnum = z.enum(['manual', 'api', 'email']);

export const SnapshotTypeEnum = z.enum(['weekly', 'monthly']);

export const InsightSeverityEnum = z.enum(['low', 'medium', 'high', 'critical']);

export const ClubSchema = z.object({
  id: z.string().optional(),
  portfolioId: z.string().optional(),
  name: z.string().min(1, 'Club name is required'),
  sportType: SportTypeEnum.default('pickleball'),
  city: z.string().min(1, 'City is required'),
  country: z.string().min(1, 'Country is required'),
  timezone: z.string().min(1, 'Timezone is required'),
  totalCourts: z.coerce.number().int().positive('Total courts must be positive'),
  latitude: z.coerce.number().optional(),
  longitude: z.coerce.number().optional(),
  primeHoursDefinitionJson: z.string().optional(),
  primeHourDefinition: z.string().optional(),
  pricingPrime: z.coerce.number().optional(),
  pricingOffPeak: z.coerce.number().optional(),
  benchmarkOptIn: z.coerce.boolean().optional(),
  active: z.coerce.boolean().optional(),
});

export const PlayerSchema = z.object({
  id: z.string().optional(),
  firstName: z.string().min(1, 'First name is required'),
  lastName: z.string().min(1, 'Last name is required'),
  email: z.string().email('Valid email required').optional().or(z.literal('')),
  phone: z.string().optional(),
  skillRating: z.coerce.number().optional(),
  memberStatus: MemberStatusEnum.default('non_member'),
  sourceSystem: z.string().optional(),
  sourcePlayerId: z.string().optional(),
  createdAt: z.coerce.date().optional(),
});

export const BookingSchema = z.object({
  id: z.string().optional(),
  eventId: z.string().optional(),
  bookingType: BookingTypeEnum,
  programName: z.string().optional(),
  startAt: z.coerce.date(),
  endAt: z.coerce.date(),
  courtNumber: z.string().optional(),
  price: z.coerce.number().default(0),
  capacity: z.coerce.number().int().optional(),
  enrolled: z.coerce.number().int().optional(),
  waitlist: z.coerce.number().int().optional(),
  status: BookingStatusEnum.default('open'),
  isPrimeTime: z.coerce.boolean().default(false),
  revenueEstimate: z.coerce.number().optional(),
  sourceSystem: z.string().optional(),
  sourceRowId: z.string().optional(),
  playerEmail: z.string().email().optional().or(z.literal('')),
});

export const CsvParseSchema = z.object({
  csvText: z.string().min(1, 'CSV content is required'),
});

export const ColumnMappingSchema = z.record(z.string(), z.string().optional());

export const ImportProcessSchema = z.object({
  sourceSystem: z.string().min(1),
  type: ImportTypeEnum,
  mode: ImportModeEnum.optional(),
  fileName: z.string().optional(),
  csvText: z.string().min(1),
  mapping: ColumnMappingSchema,
});

export type ClubInput = z.infer<typeof ClubSchema>;
export type PlayerInput = z.infer<typeof PlayerSchema>;
export type BookingInput = z.infer<typeof BookingSchema>;
export type ImportProcessInput = z.infer<typeof ImportProcessSchema>;
