import { CanonicalBookingColumn, CanonicalPlayerColumn } from './types';

export const CANONICAL_PLAYER_COLUMNS: CanonicalPlayerColumn[] = [
  'first_name',
  'last_name',
  'email',
  'phone',
  'member_status',
  'skill_rating',
  'created_at',
];

export const CANONICAL_BOOKING_COLUMNS: CanonicalBookingColumn[] = [
  'player_email',
  'booking_type',
  'program_name',
  'start_at',
  'end_at',
  'court_number',
  'capacity',
  'enrolled',
  'waitlist',
  'price',
  'status',
  'is_prime_time',
];

export const DEFAULT_PLAYER_MAPPING: Record<CanonicalPlayerColumn, string> = {
  first_name: 'first_name',
  last_name: 'last_name',
  email: 'email',
  phone: 'phone',
  member_status: 'member_status',
  skill_rating: 'skill_rating',
  created_at: 'created_at',
};

export const DEFAULT_BOOKING_MAPPING: Record<CanonicalBookingColumn, string> = {
  player_email: 'player_email',
  booking_type: 'booking_type',
  program_name: 'program_name',
  start_at: 'start_at',
  end_at: 'end_at',
  court_number: 'court_number',
  capacity: 'capacity',
  enrolled: 'enrolled',
  waitlist: 'waitlist',
  price: 'price',
  status: 'status',
  is_prime_time: 'is_prime_time',
};
