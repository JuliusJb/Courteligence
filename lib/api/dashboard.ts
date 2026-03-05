import {
  Attendance,
  Booking,
  BookingType,
  DashboardFilters,
  DashboardPayload,
  DashboardRisk,
  DashboardTrends,
  Player,
  PlayerLtvRow,
  PlayerNoShowRow,
} from '@/lib/types/entities';
import { clampPercent, dateKey, dayLabelFromIso } from '@/lib/utils/time';
import { getMockStore } from '@/mock/data';
import prisma from '@/lib/prisma';
import { applyBookingFilters, withLatency } from './_shared';

// Map Prisma players/bookings to the internal entity shape used by computations
function prismaPlayersToEntities(rows: { id: string; clubId: string; firstName: string; lastName: string; email: string | null; memberStatus: string; skillRating: number | null; createdAt: Date; sourceSystem: string | null }[]): Player[] {
  return rows.map((p) => ({
    id: p.id,
    clubId: p.clubId,
    firstName: p.firstName,
    lastName: p.lastName,
    email: p.email ?? '',
    phone: '',
    skillRating: p.skillRating ?? undefined,
    memberStatus: p.memberStatus as Player['memberStatus'],
    createdAt: p.createdAt.toISOString(),
    sourceSystem: p.sourceSystem ?? undefined,
  }));
}

function prismaBookingsToEntities(rows: { id: string; clubId: string; playerId: string | null; eventId: string | null; bookingType: string; programName: string | null; startAt: Date; endAt: Date; courtNumber: string | null; price: number; capacity: number | null; enrolled: number | null; waitlist: number | null; status: string; isPrimeTime: boolean; revenueEstimate: number; createdAt: Date }[]): Booking[] {
  return rows.map((b) => ({
    id: b.id,
    clubId: b.clubId,
    playerId: b.playerId ?? undefined,
    eventId: b.eventId ?? undefined,
    bookingType: b.bookingType as BookingType,
    programName: b.programName ?? undefined,
    startAt: b.startAt.toISOString(),
    endAt: b.endAt.toISOString(),
    courtNumber: b.courtNumber ?? undefined,
    price: b.price,
    capacity: b.capacity ?? undefined,
    enrolled: b.enrolled ?? undefined,
    waitlist: b.waitlist ?? undefined,
    status: b.status as Booking['status'],
    isPrimeTime: b.isPrimeTime,
    revenueEstimate: b.revenueEstimate,
    createdAt: b.createdAt.toISOString(),
  }));
}

function computeTopPlayersByLtv(players: Player[], bookings: Booking[]): PlayerLtvRow[] {
  const byPlayer = new Map<string, { revenue: number; bookings: number }>();

  bookings.forEach((booking) => {
    if (!booking.playerId) {
      return;
    }

    const current = byPlayer.get(booking.playerId) ?? { revenue: 0, bookings: 0 };
    current.revenue += booking.revenueEstimate;
    current.bookings += 1;
    byPlayer.set(booking.playerId, current);
  });

  return Array.from(byPlayer.entries())
    .map(([playerId, data]) => {
      const player = players.find((item) => item.id === playerId);
      return {
        playerId,
        playerName: player ? `${player.firstName} ${player.lastName}` : 'Unknown',
        bookings: data.bookings,
        ltv: Number(data.revenue.toFixed(2)),
        avgSpend: data.bookings > 0 ? Number((data.revenue / data.bookings).toFixed(2)) : 0,
      };
    })
    .sort((a, b) => b.ltv - a.ltv)
    .slice(0, 10);
}

function computeWorstNoShowPlayers(
  players: Player[],
  bookings: Booking[],
  attendance: Attendance[]
): PlayerNoShowRow[] {
  const attendanceByPlayer = new Map<string, { absences: number; total: number }>();

  const eventIds = new Set(bookings.filter((booking) => booking.eventId).map((booking) => booking.eventId as string));

  attendance.forEach((entry) => {
    if (!eventIds.has(entry.eventId)) {
      return;
    }

    const current = attendanceByPlayer.get(entry.playerId) ?? { absences: 0, total: 0 };
    current.total += 1;
    if (entry.status === 'absent') {
      current.absences += 1;
    }
    attendanceByPlayer.set(entry.playerId, current);
  });

  return Array.from(attendanceByPlayer.entries())
    .filter(([, data]) => data.total >= 5)
    .map(([playerId, data]) => {
      const player = players.find((item) => item.id === playerId);
      const noShowRate = data.total > 0 ? data.absences / data.total : 0;

      return {
        playerId,
        playerName: player ? `${player.firstName} ${player.lastName}` : 'Unknown',
        bookings: data.total,
        absences: data.absences,
        noShowRate: Number(noShowRate.toFixed(4)),
      };
    })
    .sort((a, b) => b.noShowRate - a.noShowRate)
    .slice(0, 10);
}

export async function getDashboard(clubId: string, filters?: DashboardFilters): Promise<DashboardPayload> {
  // Try real Prisma data first; fall back to mock if club has no imported data
  let players: Player[];
  let allBookings: Booking[];
  const attendance: Attendance[] = []; // attendance not yet imported via CSV

  try {
    const dbPlayers = await prisma.player.findMany({ where: { clubId } });
    const dbBookings = await prisma.booking.findMany({ where: { clubId } });

    if (dbPlayers.length > 0 || dbBookings.length > 0) {
      players = prismaPlayersToEntities(dbPlayers);
      allBookings = prismaBookingsToEntities(dbBookings);
    } else {
      // No real data yet — use mock store for demo experience
      const store = getMockStore();
      players = store.players.filter((p) => p.clubId === clubId);
      allBookings = store.bookings.filter((b) => b.clubId === clubId);
    }
  } catch {
    // DB unavailable — fall back to mock
    const store = getMockStore();
    players = store.players.filter((p) => p.clubId === clubId);
    allBookings = store.bookings.filter((b) => b.clubId === clubId);
  }
  const bookings = applyBookingFilters(allBookings, filters);

  const bookingsByDate = new Map<string, number>();
  const breakdownByType = new Map<BookingType, number>();

  bookings.forEach((booking) => {
    const key = dateKey(booking.startAt);
    bookingsByDate.set(key, (bookingsByDate.get(key) ?? 0) + booking.revenueEstimate);

    breakdownByType.set(booking.bookingType, (breakdownByType.get(booking.bookingType) ?? 0) + 1);
  });

  // Attendance by day — derive from bookings when no attendance records
  const attendanceByDay = new Map<string, { presentish: number; total: number }>();
  if (attendance.length > 0) {
    const filteredEventIds = new Set(bookings.filter((b) => b.eventId).map((b) => b.eventId as string));
    attendance
      .filter((entry) => entry.clubId === clubId && filteredEventIds.has(entry.eventId))
      .forEach((entry) => {
        const booking = bookings.find((b) => b.eventId === entry.eventId);
        if (!booking) return;
        const day = dayLabelFromIso(booking.startAt);
        const current = attendanceByDay.get(day) ?? { presentish: 0, total: 0 };
        current.total += 1;
        if (entry.status !== 'absent') current.presentish += 1;
        attendanceByDay.set(day, current);
      });
  } else {
    // Approximate from bookings themselves
    bookings.forEach((b) => {
      const day = dayLabelFromIso(b.startAt);
      const current = attendanceByDay.get(day) ?? { presentish: 0, total: 0 };
      current.total += 1;
      current.presentish += 1;
      attendanceByDay.set(day, current);
    });
  }

  const totalBookings = bookings.length;
  const revenueEstimate = bookings.reduce((sum, booking) => sum + booking.revenueEstimate, 0);
  const primeCount = bookings.filter((booking) => booking.isPrimeTime).length;
  const uniquePlayers = new Set(bookings.map((booking) => booking.playerId).filter(Boolean)).size;
  const noShowCount = attendance.filter((entry) => entry.status === 'absent').length;
  const noShowRate = attendance.length > 0 ? clampPercent(noShowCount / attendance.length) : 0;
  const primeShare = totalBookings > 0 ? clampPercent(primeCount / totalBookings) : 0;

  // Trend: compare last 7 days vs prior 7 days (independent of filters)
  const now = new Date();
  const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const fourteenDaysAgo = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000);

  const last7 = allBookings.filter((b) => {
    const d = new Date(b.startAt);
    return d >= sevenDaysAgo && d <= now;
  });
  const prior7 = allBookings.filter((b) => {
    const d = new Date(b.startAt);
    return d >= fourteenDaysAgo && d < sevenDaysAgo;
  });

  const last7Revenue = last7.reduce((s, b) => s + b.revenueEstimate, 0);
  const prior7Revenue = prior7.reduce((s, b) => s + b.revenueEstimate, 0);
  const last7Prime = last7.length > 0 ? last7.filter((b) => b.isPrimeTime).length / last7.length : 0;
  const prior7Prime = prior7.length > 0 ? prior7.filter((b) => b.isPrimeTime).length / prior7.length : 0;

  const trends: DashboardTrends = {
    total_bookings_delta: last7.length - prior7.length,
    revenue_delta: Number((last7Revenue - prior7Revenue).toFixed(2)),
    prime_time_delta: Number(((last7Prime - prior7Prime) * 100).toFixed(1)),
    no_show_delta: 0, // attendance data doesn't carry week timestamp in mock; kept neutral
  };

  // Auto-detected risks
  const risks: DashboardRisk[] = [];
  if (noShowRate > 0.2) {
    risks.push({
      id: 'no_show_elevated',
      title: 'No-show rate is elevated',
      description: `No-show rate is ${Math.round(noShowRate * 100)}% — above the 16% healthy threshold. High no-shows reduce court yield and frustrate committed players.`,
      severity: 'high',
    });
  }
  if (primeShare < 0.4 && totalBookings > 0) {
    risks.push({
      id: 'prime_underused',
      title: 'Prime hours are underutilised',
      description: `Only ${Math.round(primeShare * 100)}% of bookings are in prime hours. Low prime share leaves your highest-value slots empty.`,
      severity: 'medium',
    });
  }
  if (revenueEstimate < 10000 && totalBookings > 0) {
    risks.push({
      id: 'revenue_low',
      title: 'Revenue is below threshold',
      description: `Revenue is ${new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(revenueEstimate)} for the current period — below the $10K benchmark.`,
      severity: 'medium',
    });
  }
  if (totalBookings === 0) {
    risks.push({
      id: 'no_recent_data',
      title: 'No bookings in this period',
      description: 'No bookings recorded for the current filter period. Check your data import or adjust the date range.',
      severity: 'high',
    });
  }

  return withLatency({
    kpis: {
      total_bookings: totalBookings,
      unique_players: uniquePlayers,
      revenue_estimate: Number(revenueEstimate.toFixed(2)),
      prime_time_share: primeShare,
      no_show_rate: noShowRate,
    },
    trends,
    risks,
    revenueSeries: Array.from(bookingsByDate.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, revenue]) => ({ date, revenue: Number(revenue.toFixed(2)) })),
    bookingTypeBreakdown: (['open_play', 'league', 'lesson', 'clinic', 'private_lesson', 'tournament', 'court_rental', 'membership'] as BookingType[])
      .map((bookingType) => ({ bookingType, count: breakdownByType.get(bookingType) ?? 0 })),
    attendanceRateByDay: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day) => {
      const data = attendanceByDay.get(day);
      const rate = data && data.total > 0 ? data.presentish / data.total : 0;
      return {
        day,
        attendanceRate: Number(rate.toFixed(4)),
      };
    }),
    topPlayersByLtv: computeTopPlayersByLtv(players, bookings),
    worstNoShowPlayers: computeWorstNoShowPlayers(players, bookings, attendance),
  });
}
