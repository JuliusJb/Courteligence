import { addWalkInSchema } from '@/lib/schemas/attendance';
import {
  Attendance,
  AttendanceStatus,
  DashboardFilters,
  EventDetailPayload,
  EventStatus,
  EventWithCounts,
} from '@/lib/types/entities';
import { createMockId, getMockStore } from '@/mock/data';
import { inDateRange } from '@/lib/utils/time';
import { quickCreatePlayer } from './players';
import { withLatency } from './_shared';

function filterByDate<T extends { startAt: string }>(rows: T[], filters?: DashboardFilters): T[] {
  return rows.filter((row) => inDateRange(row.startAt, filters?.startDate, filters?.endDate));
}

function attendanceStats(attendance: Attendance[]): {
  total: number;
  presentish: number;
  absent: number;
  late: number;
  leftEarly: number;
} {
  const absent = attendance.filter((entry) => entry.status === 'absent').length;
  const late = attendance.filter((entry) => entry.status === 'late').length;
  const leftEarly = attendance.filter((entry) => entry.status === 'left_early').length;
  const total = attendance.length;

  return {
    total,
    presentish: total - absent,
    absent,
    late,
    leftEarly,
  };
}

export async function getEvents(clubId: string, filters?: DashboardFilters): Promise<EventWithCounts[]> {
  const store = getMockStore();

  const events = filterByDate(
    store.events.filter((event) => event.clubId === clubId),
    filters
  ).filter((event) => {
    if (filters?.bookingType && filters.bookingType !== 'all' && event.bookingType !== filters.bookingType) {
      return false;
    }

    if (filters?.primeTime === 'prime' && !event.isPrimeTime) {
      return false;
    }

    if (filters?.primeTime === 'off' && event.isPrimeTime) {
      return false;
    }

    return true;
  });

  const enriched = events
    .map((event) => {
      const attendance = store.attendance.filter((entry) => entry.eventId === event.id);
      const bookedCount = attendance.filter((entry) => entry.source === 'booked').length;
      const walkInCount = attendance.filter((entry) => entry.source === 'walk_in').length;
      const stats = attendanceStats(attendance);

      return {
        ...event,
        bookedCount,
        walkInCount,
        attendanceRate: stats.total > 0 ? Number((stats.presentish / stats.total).toFixed(4)) : 0,
      };
    })
    .sort((a, b) => new Date(a.startAt).getTime() - new Date(b.startAt).getTime());

  return withLatency(enriched);
}

export interface EventFilters extends DashboardFilters {
  eventStatus?: EventStatus | 'all';
}

export async function getEventsWithStatus(
  clubId: string,
  filters?: EventFilters
): Promise<EventWithCounts[]> {
  const events = await getEvents(clubId, filters);
  if (!filters?.eventStatus || filters.eventStatus === 'all') {
    return events;
  }
  return events.filter((event) => event.status === filters.eventStatus);
}

export async function getEventDetail(clubId: string, eventId: string): Promise<EventDetailPayload | null> {
  const store = getMockStore();
  const event = store.events.find((candidate) => candidate.clubId === clubId && candidate.id === eventId);

  if (!event) {
    return withLatency(null);
  }

  const eventAttendance = store.attendance.filter((entry) => entry.eventId === event.id);

  const roster = eventAttendance
    .map((entry) => {
      const player = store.players.find((candidate) => candidate.id === entry.playerId);
      const booking = store.bookings.find(
        (candidate) => candidate.eventId === event.id && candidate.playerId === entry.playerId
      );

      if (!player) {
        return null;
      }

      return {
        attendanceId: entry.id,
        playerId: player.id,
        playerName: `${player.firstName} ${player.lastName}`,
        playerEmail: player.email,
        source: entry.source,
        attendanceStatus: entry.status,
        checkedInAt: entry.checkedInAt,
        bookingPrice: booking?.price,
      };
    })
    .filter(Boolean)
    .sort((a, b) => (a?.playerName ?? '').localeCompare(b?.playerName ?? ''));

  const stats = attendanceStats(eventAttendance);

  return withLatency({
    event,
    roster: roster as NonNullable<typeof roster[number]>[],
    stats: {
      booked: eventAttendance.filter((entry) => entry.source === 'booked').length,
      walkIns: eventAttendance.filter((entry) => entry.source === 'walk_in').length,
      present: stats.presentish,
      absent: stats.absent,
      late: stats.late,
      leftEarly: stats.leftEarly,
    },
  });
}

export async function updateAttendanceStatus(
  clubId: string,
  eventId: string,
  attendanceId: string,
  status: AttendanceStatus
): Promise<void> {
  const store = getMockStore();
  const record = store.attendance.find(
    (entry) => entry.clubId === clubId && entry.eventId === eventId && entry.id === attendanceId
  );

  if (!record) {
    throw new Error('Attendance record not found');
  }

  record.status = status;
  record.checkedInAt = status === 'absent' ? undefined : new Date().toISOString();

  await withLatency(undefined);
}

export async function addWalkIn(
  clubId: string,
  eventId: string,
  payload: unknown
): Promise<void> {
  const store = getMockStore();
  const parsed = addWalkInSchema.parse(payload);
  const event = store.events.find((candidate) => candidate.id === eventId && candidate.clubId === clubId);

  if (!event) {
    throw new Error('Event not found');
  }

  let playerId = parsed.playerId;

  if (!playerId) {
    const created = await quickCreatePlayer(clubId, {
      firstName: parsed.firstName as string,
      lastName: parsed.lastName as string,
      email: parsed.email as string,
    });
    playerId = created.id;
  }

  const existing = store.attendance.find(
    (entry) => entry.eventId === eventId && entry.playerId === playerId
  );

  if (existing) {
    existing.source = 'walk_in';
    existing.status = 'present';
    existing.checkedInAt = new Date().toISOString();
    await withLatency(undefined);
    return;
  }

  store.attendance.push({
    id: createMockId('attendance'),
    clubId,
    eventId,
    playerId,
    source: 'walk_in',
    status: 'present',
    checkedInAt: new Date().toISOString(),
    createdAt: new Date().toISOString(),
  });

  const price = event.bookingType === 'private_lesson' ? 140 : event.bookingType === 'lesson' ? 95 : 30;

  store.bookings.push({
    id: createMockId('booking'),
    clubId,
    playerId,
    eventId,
    bookingType: event.bookingType,
    programName: `${event.name} walk-in`,
    startAt: event.startAt,
    endAt: event.endAt,
    courtNumber: event.courtNumber,
    price,
    capacity: event.capacity,
    enrolled: 1,
    waitlist: 0,
    status: 'completed',
    isPrimeTime: event.isPrimeTime,
    revenueEstimate: price,
    sourceSystem: 'walk_in',
    sourceRowId: createMockId('walkin'),
  });

  await withLatency(undefined);
}

export async function markAllAbsent(clubId: string, eventId: string): Promise<void> {
  const store = getMockStore();
  store.attendance.forEach((entry) => {
    if (entry.clubId === clubId && entry.eventId === eventId) {
      entry.status = 'absent';
      entry.checkedInAt = undefined;
    }
  });

  await withLatency(undefined);
}
