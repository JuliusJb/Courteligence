'use client';

import { useEffect, useState } from 'react';
import { Badge, Card, CardBody, CardHeader, CardTitle, Table, TBody, TD, TH, THead, TR } from '@/components/ui';
import { formatPercent } from '@/lib/utils/format';

interface BenchmarkRow {
  id: string;
  metricKey: string;
  sampleSize: number;
  aggregateValue: number;
  percentilesJson?: { p25?: number; p50?: number; p75?: number };
}

interface BenchmarkPayload {
  scope: 'portfolio' | 'industry';
  rows: BenchmarkRow[];
  notice?: string;
  privacyDisclaimer?: string;
}

function valueLabel(metricKey: string, value: number): string {
  if (metricKey.includes('rate') || metricKey.includes('fill') || metricKey.includes('utilization')) {
    return formatPercent(value);
  }
  return value.toFixed(2);
}

export default function BenchmarksClient({ clubId }: { clubId: string }) {
  const [portfolio, setPortfolio] = useState<BenchmarkPayload | null>(null);
  const [industry, setIndustry] = useState<BenchmarkPayload | null>(null);

  useEffect(() => {
    void Promise.all([
      fetch(`/api/clubs/${clubId}/benchmarks/portfolio`).then((res) => res.json()),
      fetch(`/api/clubs/${clubId}/benchmarks/industry`).then((res) => res.json()),
    ]).then(([portfolioJson, industryJson]) => {
      setPortfolio(portfolioJson as BenchmarkPayload);
      setIndustry(industryJson as BenchmarkPayload);
    });
  }, [clubId]);

  return (
    <div className="space-y-4 animate-[fadeIn_220ms_ease-out]">
      {[portfolio, industry].map((payload) => (
        <Card key={payload?.scope ?? 'loading'} variant="elevated">
          <CardHeader>
            <CardTitle>{payload?.scope === 'industry' ? 'Industry Benchmark' : 'Portfolio Benchmark'}</CardTitle>
            {payload?.privacyDisclaimer ? (
              <p className="text-xs text-[var(--text-muted)]">{payload.privacyDisclaimer}</p>
            ) : null}
            {payload?.notice ? (
              <Badge variant="warning">{payload.notice}</Badge>
            ) : null}
          </CardHeader>
          <CardBody>
            {!payload ? (
              <p className="text-sm text-[var(--text-muted)]">Loading benchmark data...</p>
            ) : (
              <Table>
                <THead>
                  <TR>
                    <TH>Metric</TH>
                    <TH>Sample Size</TH>
                    <TH>Aggregate</TH>
                    <TH>P25</TH>
                    <TH>P50</TH>
                    <TH>P75</TH>
                  </TR>
                </THead>
                <TBody>
                  {payload.rows.map((row) => (
                    <TR key={row.id}>
                      <TD>{row.metricKey}</TD>
                      <TD>{row.sampleSize}</TD>
                      <TD className="kpi-value">{valueLabel(row.metricKey, row.aggregateValue)}</TD>
                      <TD>{valueLabel(row.metricKey, row.percentilesJson?.p25 ?? 0)}</TD>
                      <TD>{valueLabel(row.metricKey, row.percentilesJson?.p50 ?? 0)}</TD>
                      <TD>{valueLabel(row.metricKey, row.percentilesJson?.p75 ?? 0)}</TD>
                    </TR>
                  ))}
                </TBody>
              </Table>
            )}
          </CardBody>
        </Card>
      ))}
    </div>
  );
}
