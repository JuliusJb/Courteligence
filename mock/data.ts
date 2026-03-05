import {
  Attendance,
  AttendanceStatus,
  Booking,
  BookingStatus,
  BookingType,
  Club,
  Event,
  ImportJob,
  MemberStatus,
  Player,
} from '@/lib/types/entities';

interface MockStore {
  clubs: Club[];
  players: Player[];
  bookings: Booking[];
  events: Event[];
  attendance: Attendance[];
  imports: ImportJob[];
}

const now = new Date('2026-03-02T12:00:00.000Z');

const firstNames = [
  'Ava', 'Liam', 'Noah', 'Emma', 'Mia', 'Lucas', 'Olivia', 'Ethan', 'Sophia', 'Mason',
  'Isabella', 'James', 'Amelia', 'Benjamin', 'Charlotte', 'Henry', 'Evelyn', 'Elijah', 'Harper', 'Daniel',
  'Grace', 'Logan', 'Victoria', 'Samuel', 'Layla', 'Jack', 'Zoe', 'Mateo', 'Nora', 'Leo',
  'Piper', 'Owen', 'Alice', 'Wyatt', 'Chloe', 'Julian', 'Stella', 'Isaac', 'Ariana', 'Caleb',
];

const lastNames = [
  'Nguyen', 'Smith', 'Patel', 'Brown', 'Garcia', 'Wilson', 'Johnson', 'Lee', 'Taylor', 'Martin',
  'Clark', 'Walker', 'Hall', 'Young', 'Allen', 'Wright', 'Scott', 'Green', 'Adams', 'Baker',
  'Gonzalez', 'Nelson', 'Carter', 'Mitchell', 'Perez', 'Roberts', 'Turner', 'Phillips', 'Campbell', 'Parker',
];

const eventTypes: BookingType[] = ['league', 'clinic', 'lesson', 'open_play', 'private_lesson', 'tournament'];

const bookingStatusCycle: BookingStatus[] = ['completed', 'completed', 'completed', 'sold_out', 'waitlist'];

function makeId(prefix: string, index: number): string {
  return `${prefix}_${String(index).padStart(4, '0')}`;
}

function isoDateFromNow(dayOffset: number, hour = 12, minute = 0): string {
  const date = new Date(now);
  date.setUTCDate(date.getUTCDate() + dayOffset);
  date.setUTCHours(hour, minute, 0, 0);
  return date.toISOString();
}

function addHours(isoDate: string, hours: number): string {
  const date = new Date(isoDate);
  date.setUTCHours(date.getUTCHours() + hours);
  return date.toISOString();
}

function isPrimeHour(hour: number): boolean {
  return hour >= 17 && hour <= 21;
}

function bookingPriceByType(type: BookingType): number {
  switch (type) {
    case 'league':
      return 38;
    case 'clinic':
      return 44;
    case 'lesson':
      return 95;
    case 'private_lesson':
      return 140;
    case 'tournament':
      return 60;
    case 'open_play':
      return 16;
    case 'court_rental':
      return 70;
    case 'membership':
      return 180;
    default:
      return 0;
  }
}

function generateClubs(): Club[] {
  return [
    {
      id: 'club_001',
      name: 'Hudson Racquet Club',
      city: 'New York',
      country: 'USA',
      timezone: 'America/New_York',
      totalCourts: 10,
      latitude: 40.744,
      longitude: -73.996,
      primeHoursDefinitionJson: JSON.stringify({ weekdays: ['17:00-22:00'], weekends: ['09:00-13:00'] }),
      createdAt: isoDateFromNow(-240),
    },
    {
      id: 'club_002',
      name: 'Lakeside Paddle & Tennis',
      city: 'Chicago',
      country: 'USA',
      timezone: 'America/Chicago',
      totalCourts: 8,
      latitude: 41.889,
      longitude: -87.622,
      primeHoursDefinitionJson: JSON.stringify({ weekdays: ['16:30-21:30'], weekends: ['08:00-12:00'] }),
      createdAt: isoDateFromNow(-210),
    },
  ];
}

function generatePlayers(clubId: string, count: number, seedOffset: number): Player[] {
  const players: Player[] = [];

  for (let index = 0; index < count; index += 1) {
    const firstName = firstNames[(index + seedOffset) % firstNames.length];
    const lastName = lastNames[(index * 2 + seedOffset) % lastNames.length];

    let memberStatus: MemberStatus = 'non_member';
    if (index % 4 === 0 || index % 7 === 0) {
      memberStatus = 'member';
    } else if (index % 5 === 0) {
      memberStatus = 'dropin';
    }

    players.push({
      id: makeId(`player_${clubId}`, index + 1),
      clubId,
      firstName,
      lastName,
      email: `${firstName.toLowerCase()}.${lastName.toLowerCase()}${index}@courteligence.demo`,
      phone: `+1-555-${String(1000 + index).padStart(4, '0')}`,
      skillRating: Number((2.5 + ((index + seedOffset) % 20) * 0.1).toFixed(1)),
      memberStatus,
      createdAt: isoDateFromNow(-190 + index),
      sourceSystem: 'mock_seed',
      sourcePlayerId: `${clubId}-source-player-${index + 1}`,
    });
  }

  return players;
}

function generateEvents(clubId: string, count: number): Event[] {
  const events: Event[] = [];

  for (let index = 0; index < count; index += 1) {
    const bookingType = eventTypes[index % eventTypes.length];
    const hour = [9, 11, 13, 18, 19][index % 5];
    const startAt = isoDateFromNow(-45 + index * 2, hour, 0);
    const endAt = addHours(startAt, bookingType === 'tournament' ? 4 : 2);

    events.push({
      id: makeId(`event_${clubId}`, index + 1),
      clubId,
      name: `${bookingType.replace('_', ' ')} session ${index + 1}`,
      bookingType,
      startAt,
      endAt,
      courtNumber: `${(index % 6) + 1}`,
      capacity: bookingType === 'tournament' ? 24 : bookingType === 'private_lesson' ? 2 : 8,
      status: index > count - 3 ? 'scheduled' : 'completed',
      isPrimeTime: isPrimeHour(hour),
    });
  }

  return events;
}

function generateEventBookingsAndAttendance(
  clubId: string,
  players: Player[],
  events: Event[]
): Pick<MockStore, 'bookings' | 'attendance'> {
  const bookings: Booking[] = [];
  const attendance: Attendance[] = [];

  let bookingCounter = 1;
  let attendanceCounter = 1;

  for (let eventIndex = 0; eventIndex < events.length; eventIndex += 1) {
    const event = events[eventIndex];
    const capacity = event.capacity ?? 8;
    const participantTarget = Math.max(4, Math.min(capacity, 5 + (eventIndex % 6)));
    const basePlayerIndex = (eventIndex * 3) % players.length;
    const statusTemplate = bookingStatusCycle[eventIndex % bookingStatusCycle.length];

    for (let seat = 0; seat < participantTarget; seat += 1) {
      const player = players[(basePlayerIndex + seat) % players.length];
      const price = bookingPriceByType(event.bookingType);

      bookings.push({
        id: makeId(`booking_${clubId}`, bookingCounter),
        clubId,
        playerId: player.id,
        eventId: event.id,
        bookingType: event.bookingType,
        programName: event.name,
        startAt: event.startAt,
        endAt: event.endAt,
        courtNumber: event.courtNumber,
        price,
        capacity,
        enrolled: participantTarget,
        waitlist: Math.max(0, participantTarget - capacity),
        status: statusTemplate,
        isPrimeTime: event.isPrimeTime,
        revenueEstimate: price,
        sourceSystem: 'mock_seed',
        sourceRowId: `${event.id}-${player.id}`,
      });

      const chronicNoShow = players.indexOf(player) < 3;
      const roll = (eventIndex + seat) % 10;

      let attendanceStatus: AttendanceStatus = 'present';
      if (chronicNoShow && eventIndex % 2 === 0) {
        attendanceStatus = 'absent';
      } else if (roll === 0) {
        attendanceStatus = 'absent';
      } else if (roll === 1) {
        attendanceStatus = 'late';
      } else if (roll === 2) {
        attendanceStatus = 'left_early';
      }

      attendance.push({
        id: makeId(`attendance_${clubId}`, attendanceCounter),
        clubId,
        eventId: event.id,
        playerId: player.id,
        status: attendanceStatus,
        source: 'booked',
        checkedInAt: attendanceStatus === 'absent' ? undefined : addHours(event.startAt, 0),
        createdAt: event.startAt,
      });

      bookingCounter += 1;
      attendanceCounter += 1;
    }

    if (eventIndex % 5 === 0) {
      const walkInPlayer = players[(basePlayerIndex + participantTarget + 2) % players.length];

      bookings.push({
        id: makeId(`booking_${clubId}`, bookingCounter),
        clubId,
        playerId: walkInPlayer.id,
        eventId: event.id,
        bookingType: event.bookingType,
        programName: `${event.name} walk-in`,
        startAt: event.startAt,
        endAt: event.endAt,
        courtNumber: event.courtNumber,
        price: bookingPriceByType(event.bookingType),
        capacity,
        enrolled: participantTarget + 1,
        waitlist: 0,
        status: 'completed',
        isPrimeTime: event.isPrimeTime,
        revenueEstimate: bookingPriceByType(event.bookingType),
        sourceSystem: 'mock_seed',
        sourceRowId: `${event.id}-${walkInPlayer.id}-walkin`,
      });

      attendance.push({
        id: makeId(`attendance_${clubId}`, attendanceCounter),
        clubId,
        eventId: event.id,
        playerId: walkInPlayer.id,
        status: eventIndex % 10 === 0 ? 'late' : 'present',
        source: 'walk_in',
        checkedInAt: addHours(event.startAt, 0),
        createdAt: event.startAt,
      });

      bookingCounter += 1;
      attendanceCounter += 1;
    }
  }

  return { bookings, attendance };
}

function generateStandaloneBookings(clubId: string, players: Player[], startCounter: number): Booking[] {
  const bookings: Booking[] = [];
  let counter = startCounter;

  for (let index = 0; index < 14; index += 1) {
    const player = players[index % players.length];
    const type: BookingType = index % 3 === 0 ? 'court_rental' : 'membership';
    const hour = type === 'court_rental' ? 20 : 8;
    const startAt = isoDateFromNow(-40 + index * 3, hour, 0);
    const endAt = addHours(startAt, type === 'court_rental' ? 2 : 1);

    bookings.push({
      id: makeId(`booking_${clubId}`, counter),
      clubId,
      playerId: type === 'membership' ? player.id : undefined,
      bookingType: type,
      programName: type === 'membership' ? 'Monthly Membership' : 'Court Rental',
      startAt,
      endAt,
      courtNumber: type === 'court_rental' ? `${(index % 6) + 1}` : undefined,
      price: bookingPriceByType(type),
      capacity: type === 'court_rental' ? 1 : undefined,
      enrolled: type === 'court_rental' ? 1 : undefined,
      waitlist: 0,
      status: 'completed',
      isPrimeTime: type === 'court_rental',
      revenueEstimate: bookingPriceByType(type),
      sourceSystem: 'mock_seed',
      sourceRowId: `standalone-${clubId}-${counter}`,
    });

    counter += 1;
  }

  return bookings;
}

function generateImports(clubId: string): ImportJob[] {
  return [
    {
      id: makeId(`import_${clubId}`, 1),
      clubId,
      sourceSystem: 'courtreserve',
      type: 'mixed',
      status: 'completed',
      fileName: 'march_export.csv',
      createdAt: isoDateFromNow(-3),
    },
    {
      id: makeId(`import_${clubId}`, 2),
      clubId,
      sourceSystem: 'clubspark',
      type: 'bookings',
      status: 'completed',
      fileName: 'bookings_weekly.csv',
      createdAt: isoDateFromNow(-1),
    },
  ];
}

function createSeedData(): MockStore {
  const clubs = generateClubs();

  const playersClub1 = generatePlayers(clubs[0].id, 34, 1);
  const playersClub2 = generatePlayers(clubs[1].id, 26, 7);
  const eventsClub1 = generateEvents(clubs[0].id, 22);
  const eventsClub2 = generateEvents(clubs[1].id, 16);

  const firstClubEventData = generateEventBookingsAndAttendance(clubs[0].id, playersClub1, eventsClub1);
  const secondClubEventData = generateEventBookingsAndAttendance(clubs[1].id, playersClub2, eventsClub2);

  const standalone1 = generateStandaloneBookings(clubs[0].id, playersClub1, firstClubEventData.bookings.length + 1);
  const standalone2 = generateStandaloneBookings(clubs[1].id, playersClub2, secondClubEventData.bookings.length + 1);

  return {
    clubs,
    players: [...playersClub1, ...playersClub2],
    bookings: [
      ...firstClubEventData.bookings,
      ...standalone1,
      ...secondClubEventData.bookings,
      ...standalone2,
    ],
    events: [...eventsClub1, ...eventsClub2],
    attendance: [...firstClubEventData.attendance, ...secondClubEventData.attendance],
    imports: [...generateImports(clubs[0].id), ...generateImports(clubs[1].id)],
  };
}

function getGlobalStoreContainer(): { __COURTELIGENCE_MOCK_STORE__?: MockStore } {
  return globalThis as { __COURTELIGENCE_MOCK_STORE__?: MockStore };
}

export function getMockStore(): MockStore {
  const container = getGlobalStoreContainer();
  if (!container.__COURTELIGENCE_MOCK_STORE__) {
    container.__COURTELIGENCE_MOCK_STORE__ = createSeedData();
  }
  return container.__COURTELIGENCE_MOCK_STORE__;
}

export function resetMockStore(): MockStore {
  const container = getGlobalStoreContainer();
  container.__COURTELIGENCE_MOCK_STORE__ = createSeedData();
  return container.__COURTELIGENCE_MOCK_STORE__;
}

export function createMockId(prefix: string): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}
