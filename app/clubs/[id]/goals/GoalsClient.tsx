'use client';

import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import { Badge, Card, CardBody, CardHeader, CardTitle, Table, TBody, TD, TH, THead, TR } from '@/components/ui';
import { createCoachTask, executeCoachAction, trackCoachInteraction } from '@/lib/api/coach';
import { useToast } from '@/components/ui/Toast';
import { formatPercent } from '@/lib/utils/format';

interface Goal {
  id: string;
  metricKey: string;
  baselineValue: number;
  targetValue: number;
  deadline: string;
  status: 'on_track' | 'at_risk' | 'off_track';
  lastComputedValue?: number;
  description?: string;
}

const defaultForm = {
  metricKey: 'avg_fill_rate',
  baselineValue: 0.55,
  targetValue: 0.72,
  deadline: '',
  description: '',
};

function statusVariant(status: Goal['status']): 'success' | 'warning' | 'danger' {
  if (status === 'on_track') return 'success';
  if (status === 'at_risk') return 'warning';
  return 'danger';
}

function recommendedAction(goal: Goal): { title: string; payload: Record<string, unknown> } {
  if (goal.metricKey.includes('fill')) {
    return {
      title: 'Launch conversion clinic for low-fill time blocks',
      payload: {
        name: 'Fill Recovery Clinic',
        type: 'clinic',
        schedule: 'Tue 17:30',
        pricing: 32,
        capacity: 12,
        targetSegment: 'new',
        rationale: `Goal recovery action for ${goal.metricKey}.`,
      },
    };
  }

  if (goal.metricKey.includes('revenue')) {
    return {
      title: 'Create premium recurring session for revenue lift',
      payload: {
        name: 'Revenue Lift Ladder',
        type: 'league',
        schedule: 'Thu 19:00',
        pricing: 46,
        capacity: 10,
        targetSegment: 'high_value',
        rationale: `Goal recovery action for ${goal.metricKey}.`,
      },
    };
  }

  return {
    title: 'Start retention-focused recurring block',
    payload: {
      name: 'Retention Accelerator',
      type: 'lesson',
      schedule: 'Sun 10:00',
      pricing: 36,
      capacity: 10,
      targetSegment: 'at_risk',
      rationale: `Goal recovery action for ${goal.metricKey}.`,
    },
  };
}

export default function GoalsClient({ clubId }: { clubId: string }) {
  const { pushToast } = useToast();

  const [goals, setGoals] = useState<Goal[]>([]);
  const [form, setForm] = useState(defaultForm);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    const response = await fetch(`/api/clubs/${clubId}/goals`);
    const json = (await response.json()) as Goal[];
    setGoals(json);
    setLoading(false);
  }, [clubId]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const atRiskGoals = useMemo(
    () => goals.filter((goal) => goal.status === 'at_risk' || goal.status === 'off_track'),
    [goals]
  );

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    await fetch(`/api/clubs/${clubId}/goals`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...form,
        deadline: new Date(form.deadline || new Date()).toISOString(),
      }),
    });

    setForm(defaultForm);
    await refresh();
  };

  const deleteGoal = async (goalId: string) => {
    await fetch(`/api/clubs/${clubId}/goals/${goalId}`, { method: 'DELETE' });
    await refresh();
  };

  const createImprovementTask = async (goal: Goal) => {
    try {
      await createCoachTask(clubId, {
        title: `Goal improvement: ${goal.metricKey}`,
        relatedEntityType: 'goal',
        relatedEntityId: goal.id,
      });
      pushToast('Improvement task created', 'success');
      await trackCoachInteraction(clubId, 'goal_task_created', { goalId: goal.id }).catch(() => undefined);
    } catch (error: unknown) {
      pushToast(error instanceof Error ? error.message : 'Task creation failed', 'error');
    }
  };

  const applyGoalAction = async (goal: Goal) => {
    const action = recommendedAction(goal);

    try {
      const execution = await executeCoachAction(clubId, {
        actionType: 'create_program_draft',
        payload: action.payload,
      });
      pushToast(execution.resultSummary ?? 'Goal action applied', execution.resultStatus === 'failed' ? 'error' : 'success');
      await trackCoachInteraction(clubId, 'recommendation_applied', {
        source: 'goals_action',
        goalId: goal.id,
      }).catch(() => undefined);
    } catch (error: unknown) {
      pushToast(error instanceof Error ? error.message : 'Apply action failed', 'error');
    }
  };

  return (
    <div className="space-y-4 animate-[fadeIn_220ms_ease-out]">
      <Card variant="elevated">
        <CardHeader>
          <CardTitle>Create SMART Goal</CardTitle>
        </CardHeader>
        <CardBody>
          <form className="grid gap-3 md:grid-cols-5" onSubmit={onSubmit}>
            <select
              className="ops-control"
              value={form.metricKey}
              onChange={(event) => setForm((prev) => ({ ...prev, metricKey: event.target.value }))}
            >
              <option value="avg_fill_rate">avg_fill_rate</option>
              <option value="revenue_estimate">revenue_estimate</option>
              <option value="prime_utilization">prime_utilization</option>
              <option value="retention_rate">retention_rate</option>
              <option value="revenue_per_court_hour">revenue_per_court_hour</option>
            </select>

            <input
              className="ops-control"
              type="number"
              step="0.01"
              value={form.baselineValue}
              onChange={(event) => setForm((prev) => ({ ...prev, baselineValue: Number(event.target.value) }))}
              placeholder="baseline"
            />
            <input
              className="ops-control"
              type="number"
              step="0.01"
              value={form.targetValue}
              onChange={(event) => setForm((prev) => ({ ...prev, targetValue: Number(event.target.value) }))}
              placeholder="target"
            />
            <input
              className="ops-control"
              type="date"
              value={form.deadline}
              onChange={(event) => setForm((prev) => ({ ...prev, deadline: event.target.value }))}
            />
            <button className="ops-btn ops-btn-primary" type="submit">Add Goal</button>
          </form>
        </CardBody>
      </Card>

      <Card variant="elevated">
        <CardHeader>
          <CardTitle>At-Risk Goal Actions</CardTitle>
        </CardHeader>
        <CardBody className="grid gap-3 md:grid-cols-2">
          {atRiskGoals.length === 0 ? (
            <p className="text-sm text-[var(--text-muted)]">No at-risk goals currently.</p>
          ) : null}

          {atRiskGoals.map((goal) => {
            const action = recommendedAction(goal);
            return (
              <div key={goal.id} className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elev-1)] p-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-[var(--text-primary)]">{goal.metricKey}</p>
                  <Badge variant={statusVariant(goal.status)}>{goal.status}</Badge>
                </div>
                <p className="mt-2 text-xs text-[var(--text-muted)]">Recommended next action: {action.title}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button className="ops-btn ops-btn-primary !py-1.5 text-xs" onClick={() => void applyGoalAction(goal)}>
                    Apply Draft
                  </button>
                  <button className="ops-btn ops-btn-secondary !py-1.5 text-xs" onClick={() => void createImprovementTask(goal)}>
                    Create Improvement Task
                  </button>
                </div>
              </div>
            );
          })}
        </CardBody>
      </Card>

      <Card variant="elevated">
        <CardHeader>
          <CardTitle>Goal Tracking</CardTitle>
        </CardHeader>
        <CardBody>
          {loading ? <p className="text-sm text-[var(--text-muted)]">Loading goals...</p> : null}
          {!loading ? (
            <Table>
              <THead>
                <TR>
                  <TH>Metric</TH>
                  <TH>Baseline</TH>
                  <TH>Current</TH>
                  <TH>Target</TH>
                  <TH>Deadline</TH>
                  <TH>Status</TH>
                  <TH>Progress</TH>
                  <TH>Actions</TH>
                </TR>
              </THead>
              <TBody>
                {goals.map((goal) => {
                  const current = goal.lastComputedValue ?? goal.baselineValue;
                  const ratio = goal.targetValue !== goal.baselineValue
                    ? (current - goal.baselineValue) / (goal.targetValue - goal.baselineValue)
                    : 1;

                  return (
                    <TR key={goal.id}>
                      <TD>{goal.metricKey}</TD>
                      <TD>{goal.baselineValue.toFixed(2)}</TD>
                      <TD>{current.toFixed(2)}</TD>
                      <TD>{goal.targetValue.toFixed(2)}</TD>
                      <TD>{new Date(goal.deadline).toLocaleDateString()}</TD>
                      <TD><Badge variant={statusVariant(goal.status)}>{goal.status}</Badge></TD>
                      <TD>{formatPercent(ratio)}</TD>
                      <TD>
                        <div className="flex gap-2">
                          <button className="ops-link text-xs" onClick={() => void createImprovementTask(goal)}>Task</button>
                          <button className="ops-link text-xs" onClick={() => void deleteGoal(goal.id)}>Delete</button>
                        </div>
                      </TD>
                    </TR>
                  );
                })}
              </TBody>
            </Table>
          ) : null}
        </CardBody>
      </Card>
    </div>
  );
}
