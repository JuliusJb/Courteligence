'use client';

import { useEffect, useMemo, useState } from 'react';
import { Badge, Modal } from '@/components/ui';
import { useToast } from '@/components/ui/Toast';
import {
  completeCoachOnboardingStep,
  getCoachOnboarding,
  trackCoachInteraction,
} from '@/lib/api/coach';

interface CoachOnboardingTourProps {
  clubId: string;
}

type StepKey = 'review_insights' | 'apply_first_action' | 'publish_first_optimized_session';

const steps: Array<{ key: StepKey; label: string; hint: string }> = [
  {
    key: 'review_insights',
    label: 'Review insights',
    hint: 'Open Intelligence and inspect at least one recommendation.',
  },
  {
    key: 'apply_first_action',
    label: 'Apply first action',
    hint: 'Use one-click apply from dashboard, intelligence, or action rail.',
  },
  {
    key: 'publish_first_optimized_session',
    label: 'Publish optimized session',
    hint: 'Create a draft in Program Builder and activate it.',
  },
];

export function CoachOnboardingTour({ clubId }: CoachOnboardingTourProps) {
  const { pushToast } = useToast();

  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [checklist, setChecklist] = useState<Record<string, boolean>>({});

  const completedCount = useMemo(() => Object.values(checklist).filter(Boolean).length, [checklist]);

  useEffect(() => {
    setLoading(true);

    void getCoachOnboarding(clubId)
      .then((payload) => {
        setChecklist(payload.checklist ?? {});
        setOpen(Boolean(payload.shouldShowTour));
      })
      .catch(() => {
        setOpen(false);
      })
      .finally(() => {
        setLoading(false);
      });
  }, [clubId]);

  useEffect(() => {
    if (!open || loading) {
      return;
    }

    void trackCoachInteraction(clubId, 'coach_onboarding_opened').catch(() => undefined);
  }, [clubId, loading, open]);

  const completeStep = async (stepKey: StepKey) => {
    try {
      const updated = await completeCoachOnboardingStep(clubId, stepKey);
      const nextChecklist = updated.checklist ?? {};
      setChecklist(nextChecklist);
      pushToast('Checklist updated', 'success');

      if (
        nextChecklist.review_insights &&
        nextChecklist.apply_first_action &&
        nextChecklist.publish_first_optimized_session
      ) {
        setOpen(false);
      }

      await trackCoachInteraction(clubId, 'coach_onboarding_step_completed', { stepKey }).catch(() => undefined);
    } catch {
      pushToast('Could not update onboarding step', 'error');
    }
  };

  if (loading) {
    return null;
  }

  return (
    <Modal open={open} onClose={() => setOpen(false)} title="Head Coach Guided Tour">
      <div className="space-y-4">
        <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elev-2)] p-3">
          <p className="text-xs uppercase tracking-[0.08em] text-[var(--text-muted)]">Pilot onboarding progress</p>
          <div className="mt-2 flex items-center justify-between">
            <p className="text-sm font-semibold text-[var(--text-primary)]">
              {completedCount} / 3 complete
            </p>
            <Badge variant={completedCount >= 2 ? 'success' : 'warning'}>
              {completedCount >= 2 ? 'On Track' : 'In Progress'}
            </Badge>
          </div>
        </div>

        <div className="space-y-2">
          {steps.map((step) => {
            const done = Boolean(checklist[step.key]);

            return (
              <div key={step.key} className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elev-2)] p-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-[var(--text-primary)]">{step.label}</p>
                    <p className="mt-1 text-xs text-[var(--text-muted)]">{step.hint}</p>
                  </div>
                  <Badge variant={done ? 'success' : 'neutral'}>{done ? 'Done' : 'Pending'}</Badge>
                </div>
                {!done ? (
                  <button className="ops-btn ops-btn-primary mt-3 !py-1.5 text-xs" onClick={() => void completeStep(step.key)}>
                    Mark complete
                  </button>
                ) : null}
              </div>
            );
          })}
        </div>

        <div className="flex items-center justify-between gap-2">
          <button className="ops-btn ops-btn-secondary" onClick={() => setOpen(false)}>
            Hide for now
          </button>
          <p className="text-xs text-[var(--text-muted)]">This tour is shown for the first 3 sessions.</p>
        </div>
      </div>
    </Modal>
  );
}
