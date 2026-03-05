'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { usePathname } from 'next/navigation';
import { Badge, Card, CardBody, CardHeader, CardTitle, Drawer } from '@/components/ui';
import { useToast } from '@/components/ui/Toast';
import { ActionExecutionLog, CoachAlert, CoachTask } from '@/lib/types/entities';
import {
  acknowledgeCoachAlert,
  executeCoachAction,
  getCoachAlerts,
  getCoachTasks,
  trackCoachInteraction,
  undoCoachAction,
} from '@/lib/api/coach';

interface CoachActionRailProps {
  clubId: string;
}

function severityVariant(value: CoachAlert['severity']): 'neutral' | 'info' | 'warning' | 'danger' {
  if (value === 'critical' || value === 'high') return 'danger';
  if (value === 'medium') return 'warning';
  if (value === 'low') return 'info';
  return 'neutral';
}

function actionLink(clubId: string, actionType: string): string {
  if (actionType.includes('program')) return `/clubs/${clubId}/programs`;
  if (actionType.includes('attendance')) return `/clubs/${clubId}/events`;
  if (actionType.includes('goal')) return `/clubs/${clubId}/goals`;
  return `/clubs/${clubId}/dashboard`;
}

function formatDue(value?: string): string {
  if (!value) return 'No due date';
  return new Date(value).toLocaleDateString();
}

export function CoachActionRail({ clubId }: CoachActionRailProps) {
  const pathname = usePathname();
  const { pushToast } = useToast();

  const [alerts, setAlerts] = useState<CoachAlert[]>([]);
  const [tasks, setTasks] = useState<CoachTask[]>([]);
  const [openDrawer, setOpenDrawer] = useState(false);
  const [loading, setLoading] = useState(true);
  const [featureAvailable, setFeatureAvailable] = useState(true);
  const [lastExecution, setLastExecution] = useState<ActionExecutionLog | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);

    try {
      const [nextAlerts, nextTasks] = await Promise.all([getCoachAlerts(clubId), getCoachTasks(clubId)]);
      setAlerts(nextAlerts);
      setTasks(nextTasks);
      setFeatureAvailable(true);
    } catch {
      setFeatureAvailable(false);
      setAlerts([]);
      setTasks([]);
    } finally {
      setLoading(false);
    }
  }, [clubId]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  useEffect(() => {
    if (!featureAvailable) {
      return;
    }

    void trackCoachInteraction(clubId, 'coach_action_rail_viewed', {
      path: pathname,
    }).catch(() => undefined);
  }, [clubId, featureAvailable, pathname]);

  const priorities = useMemo(
    () => alerts.filter((alert) => alert.status === 'open').slice(0, 5),
    [alerts]
  );

  const highSeverityCount = useMemo(
    () => alerts.filter((alert) => alert.severity === 'high' || alert.severity === 'critical').length,
    [alerts]
  );

  const pendingApprovals = useMemo(
    () =>
      alerts.filter((alert) => alert.actionType === 'approve_program' || alert.actionType === 'activate_program')
        .length,
    [alerts]
  );

  const applyAlert = async (alert: CoachAlert) => {
    try {
      const execution = await executeCoachAction(clubId, {
        actionType: alert.actionType,
        payload: alert.actionPayloadJson,
        sourceRecommendationId:
          typeof alert.actionPayloadJson.recommendationId === 'string'
            ? alert.actionPayloadJson.recommendationId
            : undefined,
      });

      if (execution.resultStatus === 'failed') {
        pushToast(execution.resultSummary ?? 'Action failed', 'error');
        return;
      }

      setLastExecution(execution);
      pushToast(execution.resultSummary ?? 'Action applied', 'success');
      await acknowledgeCoachAlert(clubId, alert.id, 'applied_from_action_rail').catch(() => undefined);
      await trackCoachInteraction(clubId, 'recommendation_applied', {
        source: 'coach_action_rail',
        actionType: alert.actionType,
      }).catch(() => undefined);
      await refresh();
    } catch (error: unknown) {
      pushToast(error instanceof Error ? error.message : 'Could not apply action', 'error');
    }
  };

  const ackAlert = async (alertId: string) => {
    try {
      await acknowledgeCoachAlert(clubId, alertId, 'acknowledged_from_action_rail');
      pushToast('Alert acknowledged', 'info');
      await trackCoachInteraction(clubId, 'alert_acknowledged', { alertId }).catch(() => undefined);
      await refresh();
    } catch {
      pushToast('Failed to acknowledge alert', 'error');
    }
  };

  const undoLast = async () => {
    if (!lastExecution?.id) {
      return;
    }

    try {
      await undoCoachAction(clubId, lastExecution.id);
      pushToast('Last action undone', 'info');
      setLastExecution(null);
      await trackCoachInteraction(clubId, 'recommendation_undo', {
        actionType: lastExecution.actionType,
      }).catch(() => undefined);
      await refresh();
    } catch (error: unknown) {
      pushToast(error instanceof Error ? error.message : 'Undo failed', 'error');
    }
  };

  if (!featureAvailable) {
    return null;
  }

  return (
    <>
      <div className="fixed bottom-4 right-4 z-40 xl:hidden">
        <button className="ops-btn ops-btn-primary" onClick={() => setOpenDrawer(true)}>
          Coach Actions
          <Badge variant={highSeverityCount > 0 ? 'danger' : 'info'} className="ml-1">
            {priorities.length}
          </Badge>
        </button>
      </div>

      <div className="fixed right-4 top-[74px] z-30 hidden w-[320px] xl:block">
        <Card variant="elevated" className="border-[color:rgba(0,212,255,0.24)]">
          <CardHeader compact className="space-y-2">
            <div className="flex items-center justify-between">
              <CardTitle>Coach Action Rail</CardTitle>
              <button className="ops-link text-xs" onClick={() => setOpenDrawer(true)}>
                Open Center
              </button>
            </div>
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elev-1)] px-2 py-2">
                <p className="text-[10px] uppercase tracking-[0.08em] text-[var(--text-muted)]">Priorities</p>
                <p className="kpi-value mt-1 text-base">{priorities.length}</p>
              </div>
              <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elev-1)] px-2 py-2">
                <p className="text-[10px] uppercase tracking-[0.08em] text-[var(--text-muted)]">High</p>
                <p className="kpi-value mt-1 text-base text-[var(--danger)]">{highSeverityCount}</p>
              </div>
              <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elev-1)] px-2 py-2">
                <p className="text-[10px] uppercase tracking-[0.08em] text-[var(--text-muted)]">Approvals</p>
                <p className="kpi-value mt-1 text-base text-[var(--warning)]">{pendingApprovals}</p>
              </div>
            </div>
          </CardHeader>

          <CardBody compact className="space-y-2">
            {loading ? <p className="text-xs text-[var(--text-muted)]">Loading priorities...</p> : null}

            {!loading && priorities.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)]">No active priorities right now.</p>
            ) : null}

            {priorities.map((alert) => (
              <div key={alert.id} className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elev-1)] p-2">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <Badge variant={severityVariant(alert.severity)}>{alert.severity}</Badge>
                  <Link href={actionLink(clubId, alert.actionType)} className="ops-link text-xs">
                    Open
                  </Link>
                </div>
                <p className="text-xs font-semibold text-[var(--text-primary)]">{alert.title}</p>
                <p className="mt-1 text-xs text-[var(--text-muted)]">{alert.summary}</p>
                <div className="mt-2 flex gap-2">
                  <button className="ops-btn ops-btn-primary !py-1.5 text-xs" onClick={() => void applyAlert(alert)}>
                    Apply
                  </button>
                  <button className="ops-btn ops-btn-secondary !py-1.5 text-xs" onClick={() => void ackAlert(alert.id)}>
                    Acknowledge
                  </button>
                </div>
              </div>
            ))}

            {lastExecution?.resultStatus === 'applied' ? (
              <button className="ops-btn ops-btn-secondary w-full text-xs" onClick={() => void undoLast()}>
                Undo Last Action
              </button>
            ) : null}
          </CardBody>
        </Card>
      </div>

      <Drawer open={openDrawer} onClose={() => setOpenDrawer(false)} title="Coach Task Center" className="max-w-lg">
        <div className="space-y-4">
          <Card variant="subtle">
            <CardHeader compact>
              <CardTitle>Today&apos;s Priorities</CardTitle>
            </CardHeader>
            <CardBody compact className="space-y-2">
              {priorities.length === 0 ? (
                <p className="text-xs text-[var(--text-muted)]">No immediate actions.</p>
              ) : (
                priorities.map((alert) => (
                  <div key={alert.id} className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elev-1)] p-3">
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <Badge variant={severityVariant(alert.severity)}>{alert.severity}</Badge>
                      <Link href={actionLink(clubId, alert.actionType)} className="ops-link text-xs">
                        Open
                      </Link>
                    </div>
                    <p className="text-sm font-semibold text-[var(--text-primary)]">{alert.title}</p>
                    <p className="mt-1 text-xs text-[var(--text-muted)]">{alert.summary}</p>
                    <div className="mt-3 flex gap-2">
                      <button className="ops-btn ops-btn-primary !py-1.5 text-xs" onClick={() => void applyAlert(alert)}>
                        Apply recommendation
                      </button>
                      <button className="ops-btn ops-btn-secondary !py-1.5 text-xs" onClick={() => void ackAlert(alert.id)}>
                        Ack
                      </button>
                    </div>
                  </div>
                ))
              )}
            </CardBody>
          </Card>

          <Card variant="subtle">
            <CardHeader compact>
              <CardTitle>Coach Tasks</CardTitle>
            </CardHeader>
            <CardBody compact className="space-y-2">
              {tasks.length === 0 ? (
                <p className="text-xs text-[var(--text-muted)]">No open tasks.</p>
              ) : (
                tasks.map((task) => (
                  <div key={task.id} className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elev-1)] p-3">
                    <p className="text-sm font-medium text-[var(--text-primary)]">{task.title}</p>
                    <div className="mt-2 flex items-center justify-between">
                      <Badge variant={task.status === 'completed' ? 'success' : 'warning'}>{task.status}</Badge>
                      <p className="text-xs text-[var(--text-muted)]">{formatDue(task.dueAt)}</p>
                    </div>
                  </div>
                ))
              )}
            </CardBody>
          </Card>
        </div>
      </Drawer>
    </>
  );
}
