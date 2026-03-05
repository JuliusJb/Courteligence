'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Badge, Card, CardBody, CardHeader, CardTitle, Table, TBody, TD, TH, THead, TR } from '@/components/ui';
import { formatCurrency, formatPercent } from '@/lib/utils/format';

interface CompareRow {
  clubId: string;
  clubName: string;
  sportType: 'pickleball' | 'padel';
  totalBookings: number;
  uniquePlayers: number;
  revenueEstimate: number;
  avgFillRate: number;
  repeatRate: number;
  primeShare: number;
}

interface ComparePayload {
  clubs: CompareRow[];
  portfolioAverage: Omit<CompareRow, 'clubId' | 'clubName' | 'sportType'>;
}

interface ClubRow {
  id: string;
  name: string;
  city: string;
  country: string;
  sportType: 'pickleball' | 'padel';
  benchmarkOptIn: boolean;
  active: boolean;
}

export default function PortfolioPage() {
  const [payload, setPayload] = useState<ComparePayload | null>(null);
  const [clubs, setClubs] = useState<ClubRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState<string | null>(null);

  const refresh = async () => {
    setLoading(true);
    const [compareRes, clubsRes] = await Promise.all([
      fetch('/api/portfolio/compare'),
      fetch('/api/portfolio/clubs'),
    ]);

    const compareJson = (await compareRes.json()) as ComparePayload;
    const clubsJson = (await clubsRes.json()) as ClubRow[];

    setPayload(compareJson);
    setClubs(clubsJson);
    setLoading(false);
  };

  useEffect(() => {
    void refresh();
  }, []);

  const deleteClub = async (clubId: string) => {
    setDeleting(clubId);
    await fetch(`/api/portfolio/clubs/${clubId}`, { method: 'DELETE' });
    await refresh();
    setDeleting(null);
  };

  return (
    <div className="space-y-4 animate-[fadeIn_220ms_ease-out]">
      <Card variant="elevated">
        <CardHeader>
          <CardTitle>Portfolio Compare Matrix</CardTitle>
          <p className="text-xs uppercase tracking-[0.08em] text-[var(--text-muted)]">
            Cross-club benchmarking for consultant decisioning
          </p>
        </CardHeader>
        <CardBody>
          {loading || !payload ? (
            <p className="text-sm text-[var(--text-muted)]">Loading compare data...</p>
          ) : (
            <Table>
              <THead>
                <TR>
                  <TH>Club</TH>
                  <TH>Sport</TH>
                  <TH>Bookings</TH>
                  <TH>Players</TH>
                  <TH>Revenue</TH>
                  <TH>Fill</TH>
                  <TH>Repeat</TH>
                  <TH>Prime</TH>
                  <TH>Open</TH>
                </TR>
              </THead>
              <TBody>
                {payload.clubs.map((row) => (
                  <TR key={row.clubId}>
                    <TD className="font-medium">{row.clubName}</TD>
                    <TD>
                      <Badge variant="info">{row.sportType}</Badge>
                    </TD>
                    <TD>{row.totalBookings}</TD>
                    <TD>{row.uniquePlayers}</TD>
                    <TD className="kpi-value">{formatCurrency(row.revenueEstimate)}</TD>
                    <TD>{formatPercent(row.avgFillRate)}</TD>
                    <TD>{formatPercent(row.repeatRate)}</TD>
                    <TD>{formatPercent(row.primeShare)}</TD>
                    <TD>
                      <Link href={`/clubs/${row.clubId}/dashboard`} className="ops-link text-xs">
                        Launch
                      </Link>
                    </TD>
                  </TR>
                ))}
                <TR className="bg-[color:rgba(0,212,255,0.08)]">
                  <TD className="font-semibold">Portfolio Avg</TD>
                  <TD>-</TD>
                  <TD>{payload.portfolioAverage.totalBookings.toFixed(1)}</TD>
                  <TD>{payload.portfolioAverage.uniquePlayers.toFixed(1)}</TD>
                  <TD className="kpi-value">{formatCurrency(payload.portfolioAverage.revenueEstimate)}</TD>
                  <TD>{formatPercent(payload.portfolioAverage.avgFillRate)}</TD>
                  <TD>{formatPercent(payload.portfolioAverage.repeatRate)}</TD>
                  <TD>{formatPercent(payload.portfolioAverage.primeShare)}</TD>
                  <TD>-</TD>
                </TR>
              </TBody>
            </Table>
          )}
        </CardBody>
      </Card>

      <Card variant="elevated">
        <CardHeader>
          <CardTitle>Club Management</CardTitle>
        </CardHeader>
        <CardBody>
          <Table>
            <THead>
              <TR>
                <TH>Club</TH>
                <TH>Location</TH>
                <TH>Sport</TH>
                <TH>Benchmark</TH>
                <TH>Status</TH>
                <TH>Delete</TH>
              </TR>
            </THead>
            <TBody>
              {clubs.map((club) => (
                <TR key={club.id}>
                  <TD className="font-medium">{club.name}</TD>
                  <TD>{club.city}, {club.country}</TD>
                  <TD>{club.sportType}</TD>
                  <TD>
                    <Badge variant={club.benchmarkOptIn ? 'success' : 'neutral'}>
                      {club.benchmarkOptIn ? 'opt-in' : 'off'}
                    </Badge>
                  </TD>
                  <TD>
                    <Badge variant={club.active ? 'success' : 'danger'}>{club.active ? 'active' : 'deleted'}</Badge>
                  </TD>
                  <TD>
                    <button
                      className="ops-btn ops-btn-secondary !py-1.5 text-xs"
                      disabled={deleting === club.id}
                      onClick={() => void deleteClub(club.id)}
                    >
                      {deleting === club.id ? 'Deleting...' : 'Delete'}
                    </button>
                  </TD>
                </TR>
              ))}
            </TBody>
          </Table>
        </CardBody>
      </Card>
    </div>
  );
}
