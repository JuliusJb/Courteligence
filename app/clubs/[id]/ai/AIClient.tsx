'use client';

import { useCallback, useEffect, useState } from 'react';
import { Badge, Card, CardBody, CardHeader, CardTitle, Table, TBody, TD, TH, THead, TR } from '@/components/ui';
import { formatCurrency, formatPercent } from '@/lib/utils/format';

interface Insight {
  id: string;
  viewType: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  title: string;
  recommendation: string;
  confidence: number;
  estimatedImpact?: number;
}

interface Anomaly {
  id: string;
  metricKey: string;
  observedValue: number;
  expectedRange: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  detectedAt: string;
}

interface Recommendation {
  id: string;
  targetLevel: 'player' | 'club';
  targetId?: string;
  enrollmentLikelihood: number;
  projectedRevenueImpact: number;
  status: string;
  outreachMessage?: string;
}

function severityVariant(value: 'low' | 'medium' | 'high' | 'critical'): 'neutral' | 'warning' | 'danger' {
  if (value === 'high' || value === 'critical') return 'danger';
  if (value === 'medium') return 'warning';
  return 'neutral';
}

export default function AIClient({ clubId }: { clubId: string }) {
  const [insights, setInsights] = useState<Insight[]>([]);
  const [anomalies, setAnomalies] = useState<Anomaly[]>([]);
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    const [insightsRes, anomaliesRes, recommendationsRes] = await Promise.all([
      fetch(`/api/clubs/${clubId}/ai/insights`),
      fetch(`/api/clubs/${clubId}/ai/anomalies`),
      fetch(`/api/clubs/${clubId}/ai/recommendations`),
    ]);

    setInsights((await insightsRes.json()) as Insight[]);
    setAnomalies((await anomaliesRes.json()) as Anomaly[]);
    setRecommendations((await recommendationsRes.json()) as Recommendation[]);
    setLoading(false);
  }, [clubId]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const acceptRecommendation = async (recommendationId: string) => {
    await fetch(`/api/clubs/${clubId}/ai/recommendations/${recommendationId}/accept`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
    await refresh();
  };

  return (
    <div className="space-y-4 animate-[fadeIn_220ms_ease-out]">
      {loading ? <p className="text-sm text-[var(--text-muted)]">Refreshing AI layers...</p> : null}

      <Card variant="elevated">
        <CardHeader>
          <CardTitle>AI Insights Engine</CardTitle>
        </CardHeader>
        <CardBody>
          <Table>
            <THead>
              <TR>
                <TH>View</TH>
                <TH>Severity</TH>
                <TH>Insight</TH>
                <TH>Recommendation</TH>
                <TH>Confidence</TH>
                <TH>Impact</TH>
              </TR>
            </THead>
            <TBody>
              {insights.map((item) => (
                <TR key={item.id}>
                  <TD>{item.viewType}</TD>
                  <TD><Badge variant={severityVariant(item.severity)}>{item.severity}</Badge></TD>
                  <TD>{item.title}</TD>
                  <TD>{item.recommendation}</TD>
                  <TD>{formatPercent(item.confidence)}</TD>
                  <TD>{item.estimatedImpact ? formatCurrency(item.estimatedImpact) : '-'}</TD>
                </TR>
              ))}
            </TBody>
          </Table>
        </CardBody>
      </Card>

      <Card variant="elevated">
        <CardHeader>
          <CardTitle>Anomaly Detection</CardTitle>
        </CardHeader>
        <CardBody>
          <Table>
            <THead>
              <TR>
                <TH>Metric</TH>
                <TH>Observed</TH>
                <TH>Expected</TH>
                <TH>Severity</TH>
                <TH>Detected</TH>
              </TR>
            </THead>
            <TBody>
              {anomalies.map((item) => (
                <TR key={item.id}>
                  <TD>{item.metricKey}</TD>
                  <TD>{item.observedValue.toFixed(2)}</TD>
                  <TD>{item.expectedRange}</TD>
                  <TD><Badge variant={severityVariant(item.severity)}>{item.severity}</Badge></TD>
                  <TD>{new Date(item.detectedAt).toLocaleString()}</TD>
                </TR>
              ))}
            </TBody>
          </Table>
        </CardBody>
      </Card>

      <Card variant="elevated">
        <CardHeader>
          <CardTitle>Program Recommendations</CardTitle>
        </CardHeader>
        <CardBody>
          <Table>
            <THead>
              <TR>
                <TH>Target Level</TH>
                <TH>Likelihood</TH>
                <TH>Revenue Impact</TH>
                <TH>Status</TH>
                <TH>Outreach</TH>
                <TH>Action</TH>
              </TR>
            </THead>
            <TBody>
              {recommendations.map((item) => (
                <TR key={item.id}>
                  <TD>{item.targetLevel}</TD>
                  <TD>{formatPercent(item.enrollmentLikelihood)}</TD>
                  <TD>{formatCurrency(item.projectedRevenueImpact)}</TD>
                  <TD>
                    <Badge variant={item.status === 'suggested' ? 'warning' : 'success'}>{item.status}</Badge>
                  </TD>
                  <TD>{item.outreachMessage ?? '-'}</TD>
                  <TD>
                    <button
                      className="ops-btn ops-btn-secondary !py-1.5 text-xs"
                      disabled={item.status !== 'suggested'}
                      onClick={() => void acceptRecommendation(item.id)}
                    >
                      Accept Draft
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
