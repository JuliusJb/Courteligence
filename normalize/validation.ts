import { BookingType, MemberStatus } from '@prisma/client';
import { z } from 'zod';
import { RowError, ValidationResult } from '@/ingest/types';
import { mapBookingStatus, mapBookingType } from './booking-type';

export interface NormalizedPlayerRow {
  firstName: string;
  lastName: string;
  email?: string;
  phone?: string;
  memberStatus: MemberStatus;
  skillRating?: number;
  createdAt?: Date;
}

export interface NormalizedBookingRow {
  playerEmail?: string;
  bookingType: BookingType;
  programName?: string;
  startAt: Date;
  endAt: Date;
  courtNumber?: string;
  capacity?: number;
  enrolled?: number;
  waitlist?: number;
  price: number;
  status: ReturnType<typeof mapBookingStatus>;
  isPrimeTime: boolean;
  sourceRowId: string;
}

function parseDateTimeValue(value: string, fieldName: string): Date {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    throw new Error(`${fieldName} must be a valid datetime`);
  }
  return parsed;
}

function parseBoolean(value: string | undefined): boolean {
  if (!value) {
    return false;
  }

  const normalized = value.trim().toLowerCase();
  return ['1', 'true', 'yes', 'y'].includes(normalized);
}

function parseMemberStatus(value: string | undefined): MemberStatus {
  const normalized = (value ?? '').trim().toLowerCase();
  if (normalized === 'member') {
    return MemberStatus.member;
  }
  if (normalized === 'dropin' || normalized === 'drop_in') {
    return MemberStatus.dropin;
  }
  return MemberStatus.non_member;
}

const playerRowSchema = z.object({
  first_name: z.string().min(1, 'first_name is required'),
  last_name: z.string().min(1, 'last_name is required'),
  email: z.string().email('email must be valid').optional().or(z.literal('')),
  phone: z.string().optional(),
  member_status: z.string().optional(),
  skill_rating: z.string().optional(),
  created_at: z.string().optional(),
});

const bookingRowSchema = z.object({
  player_email: z.string().email('player_email must be valid').optional().or(z.literal('')),
  booking_type: z.string().min(1, 'booking_type is required'),
  program_name: z.string().optional(),
  start_at: z.string().min(1, 'start_at is required'),
  end_at: z.string().min(1, 'end_at is required'),
  court_number: z.string().optional(),
  capacity: z.string().optional(),
  enrolled: z.string().optional(),
  waitlist: z.string().optional(),
  price: z.string().optional(),
  status: z.string().optional(),
  is_prime_time: z.string().optional(),
});

function zodErrorToMessages(error: z.ZodError): string[] {
  return error.issues.map((issue) => issue.message);
}

function parseOptionalNumber(value?: string, fieldName?: string): number | undefined {
  if (!value) {
    return undefined;
  }

  const parsed = Number(value);
  if (Number.isNaN(parsed)) {
    throw new Error(`${fieldName ?? 'value'} must be numeric`);
  }
  return parsed;
}

export function validatePlayerRows(
  rows: Record<string, string | undefined>[],
  rowNumbers?: number[]
): ValidationResult<NormalizedPlayerRow> {
  const validRows: NormalizedPlayerRow[] = [];
  const errors: RowError[] = [];

  rows.forEach((row, index) => {
    const parsed = playerRowSchema.safeParse({
      first_name: row.first_name ?? '',
      last_name: row.last_name ?? '',
      email: row.email ?? '',
      phone: row.phone ?? '',
      member_status: row.member_status ?? '',
      skill_rating: row.skill_rating ?? '',
      created_at: row.created_at ?? '',
    });

    if (!parsed.success) {
      errors.push({ rowNumber: rowNumbers?.[index] ?? index + 2, errors: zodErrorToMessages(parsed.error) });
      return;
    }

    try {
      validRows.push({
        firstName: parsed.data.first_name,
        lastName: parsed.data.last_name,
        email: parsed.data.email || undefined,
        phone: parsed.data.phone || undefined,
        memberStatus: parseMemberStatus(parsed.data.member_status),
        skillRating: parseOptionalNumber(parsed.data.skill_rating, 'skill_rating'),
        createdAt: parsed.data.created_at ? parseDateTimeValue(parsed.data.created_at, 'created_at') : undefined,
      });
    } catch (error) {
      errors.push({ rowNumber: rowNumbers?.[index] ?? index + 2, errors: [(error as Error).message] });
    }
  });

  return { validRows, errors };
}

export function validateBookingRows(
  rows: Record<string, string | undefined>[],
  rowNumbers?: number[]
): ValidationResult<NormalizedBookingRow> {
  const validRows: NormalizedBookingRow[] = [];
  const errors: RowError[] = [];

  rows.forEach((row, index) => {
    const parsed = bookingRowSchema.safeParse({
      player_email: row.player_email ?? '',
      booking_type: row.booking_type ?? '',
      program_name: row.program_name ?? '',
      start_at: row.start_at ?? '',
      end_at: row.end_at ?? '',
      court_number: row.court_number ?? '',
      capacity: row.capacity ?? '',
      enrolled: row.enrolled ?? '',
      waitlist: row.waitlist ?? '',
      price: row.price ?? '',
      status: row.status ?? '',
      is_prime_time: row.is_prime_time ?? '',
    });

    if (!parsed.success) {
      errors.push({ rowNumber: rowNumbers?.[index] ?? index + 2, errors: zodErrorToMessages(parsed.error) });
      return;
    }

    try {
      const bookingType = mapBookingType(parsed.data.booking_type);
      if (!bookingType) {
        throw new Error('booking_type must map to a valid enum');
      }

      const price = parseOptionalNumber(parsed.data.price ?? '0', 'price');
      if (price === undefined || Number.isNaN(price)) {
        throw new Error('price must be numeric');
      }

      validRows.push({
        playerEmail: parsed.data.player_email || undefined,
        bookingType,
        programName: parsed.data.program_name || undefined,
        startAt: parseDateTimeValue(parsed.data.start_at, 'start_at'),
        endAt: parseDateTimeValue(parsed.data.end_at, 'end_at'),
        courtNumber: parsed.data.court_number || undefined,
        capacity: parseOptionalNumber(parsed.data.capacity, 'capacity'),
        enrolled: parseOptionalNumber(parsed.data.enrolled, 'enrolled'),
        waitlist: parseOptionalNumber(parsed.data.waitlist, 'waitlist'),
        price,
        status: mapBookingStatus(parsed.data.status ?? ''),
        isPrimeTime: parseBoolean(parsed.data.is_prime_time),
        sourceRowId: `${index + 1}`,
      });
    } catch (error) {
      errors.push({ rowNumber: rowNumbers?.[index] ?? index + 2, errors: [(error as Error).message] });
    }
  });

  return { validRows, errors };
}
