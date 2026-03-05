'use client';

import { useEffect, useMemo, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { getBookings } from '@/lib/api/bookings';
import { BookingWithPlayer } from '@/lib/types/entities';
import { formatCurrency, formatDateTime } from '@/lib/utils/format';
import { parseFiltersFromSearchParams, withUpdatedQuery } from '@/lib/utils/query';
import { Badge, Card, CardBody, CardHeader, CardTitle, Table, TBody, TD, TH, THead, TR } from '@/components/ui';

const bookingTypes = ['all', 'open_play', 'league', 'lesson', 'clinic', 'private_lesson', 'tournament', 'court_rental', 'membership'];
const statuses = ['all', 'open', 'sold_out', 'waitlist', 'completed', 'cancelled'];

export default function BookingsClient({ clubId }: { clubId: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const filters = useMemo(() => parseFiltersFromSearchParams(searchParams), [searchParams]);
  const [rows, setRows] = useState<BookingWithPlayer[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    void getBookings(clubId, filters).then((result) => {
      setRows(result);
      setLoading(false);
    });
  }, [clubId, filters]);

  const updateFilter = (updates: Record<string, string | undefined>) => {
    const query = withUpdatedQuery(searchParams, updates);
    router.replace(query.length > 0 ? `${pathname}?${query}` : pathname);
  };

  return (
    <Card variant="elevated" className="animate-[fadeIn_200ms_ease-out]">
      <CardHeader className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <CardTitle>Bookings</CardTitle>
          <p className="mt-1 text-xs uppercase tracking-[0.08em] text-[var(--text-muted)]">URL-driven filters for shareable ops views</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={filters.bookingType ?? 'all'}
            onChange={(event) => updateFilter({ bookingType: event.target.value })}
            className="ops-control w-44"
          >
            {bookingTypes.map((type) => (
              <option key={type} value={type}>{type}</option>
            ))}
          </select>

          <select
            value={filters.bookingStatus ?? 'all'}
            onChange={(event) => updateFilter({ status: event.target.value })}
            className="ops-control w-40"
          >
            {statuses.map((status) => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>

          <select
            value={filters.primeTime ?? 'all'}
            onChange={(event) => updateFilter({ primeTime: event.target.value })}
            className="ops-control w-36"
          >
            <option value="all">all</option>
            <option value="prime">prime</option>
            <option value="off">off-peak</option>
          </select>
        </div>
      </CardHeader>

      <CardBody>
        {loading ? <p className="text-sm text-[var(--text-muted)]">Loading bookings...</p> : null}

        {!loading ? (
          <Table>
            <THead>
              <TR>
                <TH>Start</TH>
                <TH>Type</TH>
                <TH>Program</TH>
                <TH>Player</TH>
                <TH>Status</TH>
                <TH>Price</TH>
                <TH>Revenue</TH>
              </TR>
            </THead>
            <TBody>
              {rows.map((row) => (
                <TR key={row.id}>
                  <TD>{formatDateTime(row.startAt)}</TD>
                  <TD>{row.bookingType}</TD>
                  <TD>{row.programName}</TD>
                  <TD>{row.playerName ?? 'Group Rental'}</TD>
                  <TD>
                    <Badge
                      variant={
                        row.status === 'completed'
                          ? 'success'
                          : row.status === 'cancelled'
                            ? 'danger'
                            : row.status === 'waitlist'
                              ? 'warning'
                              : 'neutral'
                      }
                    >
                      {row.status}
                    </Badge>
                  </TD>
                  <TD className="kpi-value">{formatCurrency(row.price)}</TD>
                  <TD className="kpi-value">{formatCurrency(row.revenueEstimate)}</TD>
                </TR>
              ))}
            </TBody>
          </Table>
        ) : null}
      </CardBody>
    </Card>
  );
}
