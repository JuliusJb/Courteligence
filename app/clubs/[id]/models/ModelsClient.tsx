'use client';

import { useCallback, useEffect, useState } from 'react';
import { Badge, Card, CardBody, CardHeader, CardTitle } from '@/components/ui';

interface ModelJob {
  id: string;
  trigger: 'new_data' | 'manual';
  status: 'queued' | 'running' | 'completed' | 'failed';
  startedAt?: string;
  finishedAt?: string;
  summary?: string;
  createdAt: string;
}

interface ModelStatusPayload {
  latestJob?: ModelJob;
  queueDepth: number;
}

function statusVariant(status: ModelJob['status']): 'neutral' | 'warning' | 'success' | 'danger' {
  if (status === 'completed') return 'success';
  if (status === 'failed') return 'danger';
  if (status === 'queued' || status === 'running') return 'warning';
  return 'neutral';
}

export default function ModelsClient({ clubId }: { clubId: string }) {
  const [status, setStatus] = useState<ModelStatusPayload | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const refresh = useCallback(async () => {
    const response = await fetch(`/api/clubs/${clubId}/models/status`);
    setStatus((await response.json()) as ModelStatusPayload);
  }, [clubId]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const triggerRefresh = async () => {
    setRefreshing(true);
    await fetch(`/api/clubs/${clubId}/models/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ trigger: 'manual', reason: 'Manual refresh from admin panel' }),
    });
    await refresh();
    setRefreshing(false);
  };

  return (
    <div className="grid gap-4 md:grid-cols-2 animate-[fadeIn_220ms_ease-out]">
      <Card variant="elevated">
        <CardHeader>
          <CardTitle>Model Refresh Status</CardTitle>
        </CardHeader>
        <CardBody className="space-y-3">
          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elev-2)] p-3">
            <p className="text-xs text-[var(--text-muted)]">Queue Depth</p>
            <p className="kpi-value mt-1 text-2xl">{status?.queueDepth ?? 0}</p>
          </div>

          {status?.latestJob ? (
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elev-2)] p-3 space-y-1">
              <div className="flex items-center justify-between">
                <p className="text-xs text-[var(--text-muted)]">Latest Job</p>
                <Badge variant={statusVariant(status.latestJob.status)}>{status.latestJob.status}</Badge>
              </div>
              <p className="text-sm">Trigger: {status.latestJob.trigger}</p>
              <p className="text-xs text-[var(--text-muted)]">{status.latestJob.summary ?? 'No summary'}</p>
            </div>
          ) : null}

          <button className="ops-btn ops-btn-primary" onClick={() => void triggerRefresh()} disabled={refreshing}>
            {refreshing ? 'Refreshing...' : 'Run Manual Refresh'}
          </button>
        </CardBody>
      </Card>

      <Card variant="elevated">
        <CardHeader>
          <CardTitle>Orchestration Notes</CardTitle>
        </CardHeader>
        <CardBody className="space-y-2 text-sm text-[var(--text-muted)]">
          <p>Refresh triggers lifecycle recomputation, goals, benchmarks, and AI heuristic regeneration.</p>
          <p>New data ingestion auto-enqueues a refresh with trigger = <code>new_data</code>.</p>
          <p>Job states: queued -&gt; running -&gt; completed/failed.</p>
        </CardBody>
      </Card>
    </div>
  );
}
