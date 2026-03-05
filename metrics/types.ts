import { Booking, BookingType, Club, MemberStatus, Player } from '@prisma/client';

export type BookingWithPlayer = Booking & { player: Player | null };

export interface PlayerMetric {
  playerId: string;
  fullName: string;
  email?: string;
  memberStatus: MemberStatus;
  totalBookings: number;
  lifetimeValue: number;
  avgSpendPerBooking: number;
  repeatRate: number;
  primeTimeShare: number;
  lastActivityDate: Date | null;
}

export interface BookingMetric {
  bookingId: string;
  fillRate: number | null;
  revenuePerHour: number;
  peakTimeDensity: number;
}

export interface ClubMetric {
  totalBookings: number;
  uniquePlayers: number;
  revenueEstimate: number;
  courtUtilizationEstimate: number;
  memberVsNonMemberRatio: {
    member: number;
    nonMember: number;
    ratio: number | null;
  };
  bookingTypeBreakdown: Record<BookingType, number>;
  repeatBookingRate: number;
}

export interface RevenuePoint {
  date: string;
  revenue: number;
}

export interface DashboardMetrics {
  clubMetrics: ClubMetric;
  playerMetrics: PlayerMetric[];
  revenueSeries: RevenuePoint[];
  bookingTypePie: { type: BookingType; value: number }[];
  primeVsOffPeak: {
    primeBookings: number;
    offPeakBookings: number;
    primeRevenue: number;
    offPeakRevenue: number;
  };
  topPlayersByLtv: PlayerMetric[];
}

export interface SegmentationTag {
  playerId: string;
  tag: string;
}

export interface GeoIntelStubOutput {
  generatedAt: string;
  nearbyClubCount: number;
  note: string;
}

export interface CompetitiveDensityStubOutput {
  generatedAt: string;
  indexedProgramCount: number;
  note: string;
}

export interface MetricsComputationInput {
  club: Club;
  players: Player[];
  bookings: BookingWithPlayer[];
}
