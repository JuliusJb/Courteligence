'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { getEventsWithStatus } from '@/lib/api/events';
import { EventWithCounts } from '@/lib/types/entities';
import { formatDateTime, formatPercent } from '@/lib/utils/format';
import { parseFiltersFromSearchParams, withUpdatedQuery } from '@/lib/utils/query';
import { Badge, Card, CardBody, CardHeader, CardTitle, Table, TBody, TD, TH, THead, TR } from '@/components/ui';

const bookingTypes = ['all', 'open_play', 'league', 'lesson', 'clinic', 'private_lesson', 'tournament'];
const statuses = ['all', 'scheduled', 'completed', 'cancelled'];

export default function EventsClient({ clubId }: { clubId: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const filters = useMemo(() => parseFiltersFromSearchParams(searchParams), [searchParams]);
  const eventStatus = searchParams.get('status') ?? 'all';

  const [events, setEvents] = useState<EventWithCounts[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    void getEventsWithStatus(clubId, {
      ...filters,
      eventStatus: eventStatus === 'all' ? 'all' : (eventStatus as 'scheduled' | 'completed' | 'cancelled'),
    }).then((result) => {
      setEvents(result);
      setLoading(false);
    });
  }, [clubId, eventStatus, filters]);

  const updateQuery = (updates: Record<string, string | undefined>) => {
    const query = withUpdatedQuery(searchParams, updates);
    router.replace(query.length > 0 ? `${pathname}?${query}` : pathname);
  };

  return (
    <Card variant="elevated" className="animate-[fadeIn_200ms_ease-out]">
      <CardHeader className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <CardTitle>Events</CardTitle>
          <p className="mt-1 text-xs uppercase tracking-[0.08em] text-[var(--text-muted)]">
            Session performance with attendance check-in links
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <select
            value={filters.bookingType ?? 'all'}
            onChange={(event) => updateQuery({ bookingType: event.target.value })}
            className="ops-control w-44"
          >
            {bookingTypes.map((type) => (
              <option key={type} value={type}>{type}</option>
            ))}
          </select>

          <select
            value={eventStatus}
            onChange={(event) => updateQuery({ status: event.target.value })}
            className="ops-control w-36"
          >
            {statuses.map((status) => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>

          <select
            value={filters.primeTime ?? 'all'}
            onChange={(event) => updateQuery({ primeTime: event.target.value })}
            className="ops-control w-36"
          >
            <option value="all">all</option>
            <option value="prime">prime</option>
            <option value="off">off-peak</option>
          </select>
        </div>
      </CardHeader>

      <CardBody>
        {loading ? <p className="text-sm text-[var(--text-muted)]">Loading events...</p> : null}

        {!loading ? (
          <Table>
            <THead>
              <TR>
                <TH>Event</TH>
                <TH>Start</TH>
                <TH>Type</TH>
                <TH>Status</TH>
                <TH>Booked</TH>
                <TH>Walk-ins</TH>
                <TH>Attendance Rate</TH>
                <TH>Open</TH>
              </TR>
            </THead>
            <TBody>
              {events.map((event) => (
                <TR key={event.id}>
                  <TD className="font-medium">{event.name}</TD>
                  <TD>{formatDateTime(event.startAt)}</TD>
                  <TD>{event.bookingType}</TD>
                  <TD>
                    <Badge
                      variant={
                        event.status === 'completed'
                          ? 'success'
                          : event.status === 'cancelled'
                            ? 'danger'
                            : 'info'
                      }
                    >
                      {event.status}
                    </Badge>
                  </TD>
                  <TD className="kpi-value">{event.bookedCount}</TD>
                  <TD className="kpi-value">{event.walkInCount}</TD>
                  <TD className="kpi-value">{formatPercent(event.attendanceRate)}</TD>
                  <TD>
                    <Link href={`/clubs/${clubId}/events/${event.id}`} className="ops-link text-sm">
                      Check-In
                    </Link>
                  </TD>
                </TR>
              ))}
            </TBody>
          </Table>
        ) : null}
      </CardBody>
    </Card>
  );
}
