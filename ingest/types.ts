export type ImportEntity = 'players' | 'bookings' | 'mixed';

export type CanonicalPlayerColumn =
  | 'first_name'
  | 'last_name'
  | 'email'
  | 'phone'
  | 'member_status'
  | 'skill_rating'
  | 'created_at';

export type CanonicalBookingColumn =
  | 'player_email'
  | 'booking_type'
  | 'program_name'
  | 'start_at'
  | 'end_at'
  | 'court_number'
  | 'capacity'
  | 'enrolled'
  | 'waitlist'
  | 'price'
  | 'status'
  | 'is_prime_time';

export type CanonicalMixedColumn = CanonicalPlayerColumn | CanonicalBookingColumn;

export interface ParsedCsv {
  headers: string[];
  rows: Record<string, string>[];
}

export type ColumnMapping = Record<string, string | undefined>;

export interface RowError {
  rowNumber: number;
  errors: string[];
}

export interface ValidationResult<T> {
  validRows: T[];
  errors: RowError[];
}
