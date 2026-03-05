'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { z } from 'zod';
import { Badge, Card, CardBody, CardHeader, CardTitle, Table, TBody, TD, TH, THead, TR } from '@/components/ui';
import {
  applyProgramAssistant,
  completeCoachOnboardingStep,
  executeCoachAction,
  previewProgramAssistant,
  trackCoachInteraction,
  undoCoachAction,
} from '@/lib/api/coach';
import { assistantApplySchema } from '@/lib/schemas/coach';
import { formatCurrency, formatPercent } from '@/lib/utils/format';

interface Program {
  id: string;
  name: string;
  type: string;
  schedule: string;
  pricing: number;
  capacity: number;
  targetSegment?: string;
  source: string;
  status: 'draft' | 'approved' | 'active' | 'archived';
}

interface ProgramRecommendation {
  id: string;
  targetLevel: 'player' | 'club';
  suggestedProgramJson: Record<string, unknown>;
  enrollmentLikelihood: number;
  projectedRevenueImpact: number;
  outreachMessage?: string;
  status: 'suggested' | 'accepted' | 'rejected' | 'draft_created';
}

interface ProgramPreview {
  suggestedName: string;
  suggestedType: string;
  suggestedSchedule: string;
  suggestedPricing: number;
  suggestedCapacity: number;
  suggestedTargetSegment: string;
  confidence: number;
  projectedFillRate: number;
  projectedRevenueImpact: number;
  rationale: string;
}

const SCOUT_CHIPS = [
  'What programs should I add this month?',
  "When's the best time for a beginner clinic?",
  "What's working well in my schedule?",
  'Help me plan a padel tournament',
];

interface ScoutMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
}

function ScoutPanel({ clubId }: { clubId: string }) {
  const [messages, setMessages] = useState<ScoutMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  async function sendMessage(content: string) {
    if (!content.trim()) return;
    const userMsg: ScoutMessage = { id: Date.now().toString(), role: 'user', content };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);
    try {
      const res = await fetch(`/api/clubs/${clubId}/programs/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [...messages.map((m) => ({ role: m.role, content: m.content })), { role: 'user', content }],
        }),
      });
      const data = await res.json();
      setMessages((prev) => [...prev, { id: (Date.now() + 1).toString(), role: 'assistant', content: data.message }]);
    } catch {
      setMessages((prev) => [...prev, { id: (Date.now() + 2).toString(), role: 'assistant', content: 'Sorry, something went wrong. Please try again.' }]);
    } finally {
      setLoading(false);
      inputRef.current?.focus();
    }
  }

  return (
    <div className="flex h-full flex-col rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elev-1)]">
      <div className="border-b border-[var(--border-subtle)] px-4 py-3">
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold text-[var(--text-primary)]">Scout</span>
          <span className="flex h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.8)]" />
          {messages.length > 0 && (
            <button onClick={() => { setMessages([]); setInput(''); }} className="ml-auto px-2 py-1 text-xs rounded border border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)]">Clear</button>
          )}
        </div>
        <p className="mt-0.5 text-xs text-[var(--text-muted)]">Your AI program manager</p>
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto px-4 py-3">
        {messages.length === 0 ? (
          <div className="space-y-3">
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elev-2)] px-3 py-3 text-sm">
              <p className="font-medium text-[var(--text-primary)]">Hey, I&apos;m Scout.</p>
              <p className="mt-1 text-xs text-[var(--text-muted)]">I&apos;ll help you plan programs, find the right time slots, and price them to fill up.</p>
            </div>
            <div className="grid grid-cols-1 gap-1.5">
              {SCOUT_CHIPS.map((chip) => (
                <button key={chip} onClick={() => sendMessage(chip)} className="w-full rounded-lg border border-[var(--border-subtle)] px-3 py-2 text-left text-xs text-[var(--text-muted)] transition-all hover:border-[color:rgba(0,212,255,0.35)] hover:bg-[color:rgba(0,212,255,0.08)] hover:text-[var(--text-primary)]">
                  {chip}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((m) => (
            <div key={m.id} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[85%] rounded-lg border px-3 py-2 text-sm ${m.role === 'user' ? 'border-cyan-500/30 bg-cyan-500/10 text-[var(--text-primary)]' : 'border-[var(--border-subtle)] bg-[var(--bg-elev-2)] text-[var(--text-primary)]'}`}>
                <p className="whitespace-pre-wrap break-words">{m.content}</p>
              </div>
            </div>
          ))
        )}
        {loading && (
          <div className="flex justify-start">
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elev-2)] px-3 py-2">
              <div className="flex gap-1.5">
                <div className="h-2 w-2 animate-bounce rounded-full bg-[var(--accent-cyan)]" />
                <div className="h-2 w-2 animate-bounce rounded-full bg-[var(--accent-cyan)]" style={{ animationDelay: '120ms' }} />
                <div className="h-2 w-2 animate-bounce rounded-full bg-[var(--accent-cyan)]" style={{ animationDelay: '240ms' }} />
              </div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <form onSubmit={(e) => { e.preventDefault(); sendMessage(input); }} className="border-t border-[var(--border-subtle)] px-4 py-3">
        <div className="flex gap-2">
          <input ref={inputRef} type="text" value={input} onChange={(e) => setInput(e.target.value)} placeholder="Ask Scout anything…" disabled={loading} className="flex-1 px-3 py-2 border border-[var(--border-subtle)] rounded bg-[var(--bg-elev-2)] text-[var(--text-primary)] placeholder-[var(--text-muted)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--accent-cyan)] disabled:opacity-50" />
          <button type="submit" disabled={loading || !input.trim()} className="px-4 py-2 bg-[var(--accent-cyan)] text-white rounded font-medium text-sm hover:opacity-90 disabled:opacity-50">Send</button>
        </div>
      </form>
    </div>
  );
}

const stepLabels = ['Opportunity Select', 'Session Design', 'Pricing Fit', 'Review & Apply'] as const;

const templateCatalog = [
  {
    key: 'off_peak_conversion',
    name: 'Off-Peak Conversion Block',
    type: 'clinic',
    schedule: 'Tue 13:00',
    pricing: 29,
    capacity: 12,
    targetSegment: 'new',
    rationale: 'Designed to convert low-utilization off-peak demand into recurring participation.',
  },
  {
    key: 'prime_ladder',
    name: 'Prime Ladder League',
    type: 'league',
    schedule: 'Thu 18:30',
    pricing: 44,
    capacity: 10,
    targetSegment: 'active',
    rationale: 'Optimized for repeatable competitive demand during prime slots.',
  },
  {
    key: 'retention_reactivation',
    name: 'Retention Reactivation Clinic',
    type: 'lesson',
    schedule: 'Sun 16:00',
    pricing: 34,
    capacity: 10,
    targetSegment: 'at_risk',
    rationale: 'Targets recent churn signals with lower friction re-entry programming.',
  },
] as const;

type TemplateKey = (typeof templateCatalog)[number]['key'];

const designSchema = z.object({
  name: z.string().min(2),
  type: z.string().min(2),
  schedule: z.string().min(2),
  capacity: z.number().int().positive(),
  targetSegment: z.string().min(1),
  rationale: z.string().min(3),
});

function statusVariant(value: Program['status']): 'neutral' | 'warning' | 'success' {
  if (value === 'active') return 'success';
  if (value === 'approved') return 'warning';
  return 'neutral';
}

export default function ProgramsClient({ clubId }: { clubId: string }) {
  const [programs, setPrograms] = useState<Program[]>([]);
  const [recommendations, setRecommendations] = useState<ProgramRecommendation[]>([]);
  const [loading, setLoading] = useState(true);

  const [step, setStep] = useState(1);
  const [opportunityMode, setOpportunityMode] = useState<'recommendation' | 'template'>('recommendation');
  const [selectedRecommendationId, setSelectedRecommendationId] = useState('');
  const [selectedTemplateKey, setSelectedTemplateKey] = useState<TemplateKey>(templateCatalog[0].key);

  const [name, setName] = useState('');
  const [type, setType] = useState('clinic');
  const [schedule, setSchedule] = useState('Wed 18:00');
  const [pricing, setPricing] = useState(38);
  const [capacity, setCapacity] = useState(10);
  const [targetSegment, setTargetSegment] = useState('active');
  const [rationale, setRationale] = useState('Generated by Program Builder Assistant.');

  const [preview, setPreview] = useState<ProgramPreview | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [assistantError, setAssistantError] = useState<string | null>(null);

  const [lastExecutionId, setLastExecutionId] = useState<string | null>(null);
  const [lastExecutionSummary, setLastExecutionSummary] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);

    const [programResponse, recommendationResponse] = await Promise.all([
      fetch(`/api/clubs/${clubId}/programs`),
      fetch(`/api/clubs/${clubId}/ai/recommendations`),
    ]);

    const programsJson = (await programResponse.json().catch(() => [])) as Program[];
    const recommendationsJson = (await recommendationResponse.json().catch(() => [])) as ProgramRecommendation[];

    setPrograms(Array.isArray(programsJson) ? programsJson : []);
    setRecommendations(Array.isArray(recommendationsJson) ? recommendationsJson : []);
    setLoading(false);
  }, [clubId]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const selectedTemplate = useMemo(
    () => templateCatalog.find((item) => item.key === selectedTemplateKey) ?? templateCatalog[0],
    [selectedTemplateKey]
  );

  const selectedRecommendation = useMemo(
    () => recommendations.find((item) => item.id === selectedRecommendationId),
    [recommendations, selectedRecommendationId]
  );

  const scheduleConflict = useMemo(
    () =>
      programs.some(
        (program) =>
          program.status !== 'archived' &&
          program.schedule.toLowerCase().trim() === schedule.toLowerCase().trim() &&
          program.id !== selectedRecommendationId
      ),
    [programs, schedule, selectedRecommendationId]
  );

  const designValidation = designSchema.safeParse({
    name,
    type,
    schedule,
    capacity,
    targetSegment,
    rationale,
  });

  const applyValidation = assistantApplySchema.safeParse({
    name,
    type,
    schedule,
    pricing,
    capacity,
    targetSegment,
    rationale,
  });

  const applyOpportunity = async () => {
    if (opportunityMode === 'template') {
      setName(selectedTemplate.name);
      setType(selectedTemplate.type);
      setSchedule(selectedTemplate.schedule);
      setPricing(selectedTemplate.pricing);
      setCapacity(selectedTemplate.capacity);
      setTargetSegment(selectedTemplate.targetSegment);
      setRationale(selectedTemplate.rationale);
      setStep(2);
      await trackCoachInteraction(clubId, 'recommendation_shown', {
        source: 'program_template',
        templateKey: selectedTemplate.key,
      }).catch(() => undefined);
      return;
    }

    if (!selectedRecommendation) {
      setAssistantError('Select a recommendation before continuing.');
      return;
    }

    const suggested = selectedRecommendation.suggestedProgramJson;
    setName(String(suggested.name ?? 'AI Optimized Session'));
    setType(String(suggested.type ?? 'clinic'));
    setSchedule(String(suggested.schedule ?? 'Thu 18:00'));
    setPricing(Number(suggested.pricing ?? 38));
    setCapacity(Number(suggested.capacity ?? 10));
    setTargetSegment(String(suggested.targetSegment ?? 'active'));
    setRationale(String(suggested.rationale ?? 'Generated from recommendation.'));

    setStep(2);
    setAssistantError(null);
    await trackCoachInteraction(clubId, 'recommendation_shown', {
      source: 'program_recommendation',
      recommendationId: selectedRecommendation.id,
    }).catch(() => undefined);
  };

  const runPreview = async () => {
    if (!designValidation.success) {
      setAssistantError(designValidation.error.issues[0]?.message ?? 'Complete session design fields first.');
      return;
    }

    setPreviewLoading(true);
    setAssistantError(null);

    try {
      const payload = await previewProgramAssistant(clubId, {
        recommendationId: selectedRecommendation?.id,
        name,
        type,
        schedule,
        pricing,
        capacity,
        targetSegment,
        applySuggestedSettings: true,
      });

      setPreview(payload);
      setStep(3);
      await trackCoachInteraction(clubId, 'recommendation_previewed', {
        source: 'program_assistant',
        recommendationId: selectedRecommendation?.id,
      }).catch(() => undefined);
    } catch (error: unknown) {
      setAssistantError(error instanceof Error ? error.message : 'Could not compute preview.');
    } finally {
      setPreviewLoading(false);
    }
  };

  const applySuggestedSettings = () => {
    if (!preview) {
      return;
    }

    setName(preview.suggestedName);
    setType(preview.suggestedType);
    setSchedule(preview.suggestedSchedule);
    setPricing(preview.suggestedPricing);
    setCapacity(preview.suggestedCapacity);
    setTargetSegment(preview.suggestedTargetSegment);
  };

  const submitAssistant = async () => {
    if (!applyValidation.success) {
      setAssistantError(applyValidation.error.issues[0]?.message ?? 'Fix validation errors before applying.');
      return;
    }

    setAssistantError(null);

    try {
      const execution = await applyProgramAssistant(clubId, {
        recommendationId: selectedRecommendation?.id,
        name,
        type,
        schedule,
        pricing,
        capacity,
        targetSegment,
        rationale,
      });

      setLastExecutionId(execution.id);
      setLastExecutionSummary(execution.resultSummary ?? 'Draft created');
      setStep(4);

      await trackCoachInteraction(clubId, 'recommendation_applied', {
        source: 'program_assistant',
        recommendationId: selectedRecommendation?.id,
      }).catch(() => undefined);

      await completeCoachOnboardingStep(clubId, 'apply_first_action').catch(() => undefined);
      await refresh();
    } catch (error: unknown) {
      setAssistantError(error instanceof Error ? error.message : 'Failed to apply assistant recommendation.');
    }
  };

  const undoAssistantApply = async () => {
    if (!lastExecutionId) {
      return;
    }

    try {
      await undoCoachAction(clubId, lastExecutionId);
      setLastExecutionId(null);
      setLastExecutionSummary(null);
      await refresh();
    } catch (error: unknown) {
      setAssistantError(error instanceof Error ? error.message : 'Undo failed.');
    }
  };

  const approve = async (programId: string) => {
    await executeCoachAction(clubId, {
      actionType: 'approve_program',
      payload: { programId },
    }).catch(() => undefined);
    await refresh();
  };

  const activate = async (programId: string) => {
    await executeCoachAction(clubId, {
      actionType: 'activate_program',
      payload: { programId },
    }).catch(() => undefined);

    await completeCoachOnboardingStep(clubId, 'publish_first_optimized_session').catch(() => undefined);
    await refresh();
  };

  return (
    <div className="space-y-4 animate-[fadeIn_220ms_ease-out]">
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
        <Card variant="elevated" className="animate-[slideUp_180ms_ease-out]">
          <CardHeader>
            <CardTitle>Program Builder Assistant</CardTitle>
            <p className="text-xs text-[var(--text-muted)]">
              Guided 4-step flow for head coaches with preview, one-click apply, and undo.
            </p>
          </CardHeader>

          <CardBody className="space-y-4">
            <div className="grid gap-2 sm:grid-cols-4">
              {stepLabels.map((label, index) => {
                const stepNumber = index + 1;
                return (
                  <button
                    key={label}
                    className={`rounded-lg border px-3 py-2 text-left text-xs font-semibold transition-all duration-200 ease-out ${
                      stepNumber === step
                        ? 'border-[color:rgba(0,212,255,0.45)] bg-[color:rgba(0,212,255,0.12)] text-[var(--text-primary)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-elev-1)] text-[var(--text-muted)]'
                    }`}
                    onClick={() => setStep(stepNumber)}
                  >
                    <p className="text-[10px] uppercase tracking-[0.08em]">Step {stepNumber}</p>
                    <p className="mt-1">{label}</p>
                  </button>
                );
              })}
            </div>

            {step === 1 ? (
              <div className="space-y-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elev-1)] p-4">
                <p className="text-xs uppercase tracking-[0.08em] text-[var(--text-muted)]">Opportunity Select</p>

                <div className="flex gap-2">
                  <button
                    className={`ops-btn ${opportunityMode === 'recommendation' ? 'ops-btn-primary' : 'ops-btn-secondary'} !py-1.5 text-xs`}
                    onClick={() => setOpportunityMode('recommendation')}
                  >
                    Use AI Recommendation
                  </button>
                  <button
                    className={`ops-btn ${opportunityMode === 'template' ? 'ops-btn-primary' : 'ops-btn-secondary'} !py-1.5 text-xs`}
                    onClick={() => setOpportunityMode('template')}
                  >
                    Use Template
                  </button>
                </div>

                {opportunityMode === 'recommendation' ? (
                  <select
                    className="ops-control"
                    value={selectedRecommendationId}
                    onChange={(event) => setSelectedRecommendationId(event.target.value)}
                  >
                    <option value="">Select recommendation</option>
                    {recommendations
                      .filter((item) => item.status === 'suggested')
                      .map((item) => (
                        <option key={item.id} value={item.id}>
                          {String(item.suggestedProgramJson.name ?? 'AI Suggestion')} | impact {formatCurrency(item.projectedRevenueImpact)}
                        </option>
                      ))}
                  </select>
                ) : (
                  <select
                    className="ops-control"
                    value={selectedTemplateKey}
                    onChange={(event) => setSelectedTemplateKey(event.target.value as TemplateKey)}
                  >
                    {templateCatalog.map((template) => (
                      <option key={template.key} value={template.key}>{template.name}</option>
                    ))}
                  </select>
                )}

                <button className="ops-btn ops-btn-primary" onClick={() => void applyOpportunity()}>
                  Continue to Session Design
                </button>
              </div>
            ) : null}

            {step === 2 ? (
              <div className="space-y-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elev-1)] p-4">
                <p className="text-xs uppercase tracking-[0.08em] text-[var(--text-muted)]">Session Design</p>
                <div className="grid gap-3 md:grid-cols-2">
                  <input className="ops-control" value={name} onChange={(event) => setName(event.target.value)} placeholder="Program name" />
                  <input className="ops-control" value={type} onChange={(event) => setType(event.target.value)} placeholder="Program type" />
                  <input className="ops-control" value={schedule} onChange={(event) => setSchedule(event.target.value)} placeholder="Schedule (e.g. Thu 18:30)" />
                  <input
                    className="ops-control"
                    type="number"
                    min={1}
                    value={capacity}
                    onChange={(event) => setCapacity(Number(event.target.value))}
                    placeholder="Capacity"
                  />
                  <input className="ops-control" value={targetSegment} onChange={(event) => setTargetSegment(event.target.value)} placeholder="Target segment" />
                  <input
                    className="ops-control"
                    type="number"
                    min={0}
                    step="0.01"
                    value={pricing}
                    onChange={(event) => setPricing(Number(event.target.value))}
                    placeholder="Price"
                  />
                </div>
                <textarea
                  className="ops-control min-h-20"
                  value={rationale}
                  onChange={(event) => setRationale(event.target.value)}
                  placeholder="Rationale"
                />

                {scheduleConflict ? (
                  <p className="text-xs text-[var(--warning)]">
                    Conflict check: another active program already uses this time slot.
                  </p>
                ) : (
                  <p className="text-xs text-[var(--text-muted)]">Conflict check passed for current schedule.</p>
                )}

                {!designValidation.success ? (
                  <p className="text-xs text-[var(--danger)]">{designValidation.error.issues[0]?.message}</p>
                ) : null}

                <div className="flex gap-2">
                  <button className="ops-btn ops-btn-secondary" onClick={() => setStep(1)}>Back</button>
                  <button className="ops-btn ops-btn-primary" onClick={() => void runPreview()} disabled={previewLoading}>
                    {previewLoading ? 'Computing Preview...' : 'Compute Pricing Fit'}
                  </button>
                </div>
              </div>
            ) : null}

            {step === 3 ? (
              <div className="space-y-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elev-1)] p-4">
                <p className="text-xs uppercase tracking-[0.08em] text-[var(--text-muted)]">Pricing Fit</p>

                <div className="grid gap-3 md:grid-cols-3">
                  <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elev-2)] p-3">
                    <p className="text-[11px] uppercase tracking-[0.08em] text-[var(--text-muted)]">Suggested Price</p>
                    <p className="kpi-value mt-2 text-lg">{preview ? formatCurrency(preview.suggestedPricing) : '-'}</p>
                  </div>
                  <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elev-2)] p-3">
                    <p className="text-[11px] uppercase tracking-[0.08em] text-[var(--text-muted)]">Projected Fill</p>
                    <p className="kpi-value mt-2 text-lg">{preview ? formatPercent(preview.projectedFillRate) : '-'}</p>
                  </div>
                  <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elev-2)] p-3">
                    <p className="text-[11px] uppercase tracking-[0.08em] text-[var(--text-muted)]">Projected Revenue</p>
                    <p className="kpi-value mt-2 text-lg">{preview ? formatCurrency(preview.projectedRevenueImpact) : '-'}</p>
                  </div>
                </div>

                {preview ? <p className="text-sm text-[var(--text-muted)]">{preview.rationale}</p> : null}

                <div className="flex gap-2">
                  <button className="ops-btn ops-btn-secondary" onClick={() => setStep(2)}>Back</button>
                  <button className="ops-btn ops-btn-secondary" onClick={applySuggestedSettings} disabled={!preview}>
                    Apply Suggested Settings
                  </button>
                  <button className="ops-btn ops-btn-primary" onClick={() => setStep(4)} disabled={!preview}>
                    Continue to Review
                  </button>
                </div>
              </div>
            ) : null}

            {step === 4 ? (
              <div className="space-y-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elev-1)] p-4">
                <p className="text-xs uppercase tracking-[0.08em] text-[var(--text-muted)]">Review & Apply</p>
                <div className="grid gap-2 text-sm md:grid-cols-2">
                  <p><span className="text-[var(--text-muted)]">Name:</span> {name}</p>
                  <p><span className="text-[var(--text-muted)]">Type:</span> {type}</p>
                  <p><span className="text-[var(--text-muted)]">Schedule:</span> {schedule}</p>
                  <p><span className="text-[var(--text-muted)]">Target:</span> {targetSegment}</p>
                  <p><span className="text-[var(--text-muted)]">Capacity:</span> {capacity}</p>
                  <p><span className="text-[var(--text-muted)]">Pricing:</span> {formatCurrency(pricing)}</p>
                </div>

                {!applyValidation.success ? (
                  <p className="text-xs text-[var(--danger)]">{applyValidation.error.issues[0]?.message}</p>
                ) : null}

                <div className="flex flex-wrap gap-2">
                  <button className="ops-btn ops-btn-secondary" onClick={() => setStep(3)}>Back</button>
                  <button className="ops-btn ops-btn-primary" onClick={() => void submitAssistant()}>
                    Create Draft with One Click
                  </button>
                  {lastExecutionId ? (
                    <button className="ops-btn ops-btn-secondary" onClick={() => void undoAssistantApply()}>
                      Undo Last Apply
                    </button>
                  ) : null}
                </div>

                {lastExecutionSummary ? <p className="text-xs text-[var(--success)]">{lastExecutionSummary}</p> : null}
              </div>
            ) : null}

            {assistantError ? (
              <div className="rounded-lg border border-[color:rgba(255,92,122,0.35)] bg-[color:rgba(255,92,122,0.1)] px-3 py-2 text-xs text-[var(--danger)]">
                {assistantError}
              </div>
            ) : null}
          </CardBody>
        </Card>

        <div className="sticky top-[84px] h-[600px]">
          <ScoutPanel clubId={clubId} />
        </div>
      </div>

      <Card variant="elevated" className="animate-[slideUp_220ms_ease-out]">
        <CardHeader>
          <CardTitle>Program Catalog Workflow</CardTitle>
          <p className="text-xs text-[var(--text-muted)]">AI drafts must be approved before activation.</p>
        </CardHeader>
        <CardBody>
          {loading ? <p className="text-sm text-[var(--text-muted)]">Loading program catalog...</p> : null}

          {!loading && programs.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <p className="text-2xl mb-3">📋</p>
              <p className="text-sm font-semibold text-[var(--text-primary)]">No programs yet</p>
              <p className="text-xs text-[var(--text-muted)] mt-1 max-w-xs">
                Use the Program Builder above to create your first program, or ask Scout for recommendations.
              </p>
            </div>
          ) : null}

          {!loading && programs.length > 0 ? (
            <Table>
              <THead>
                <TR>
                  <TH>Name</TH>
                  <TH>Type</TH>
                  <TH>Schedule</TH>
                  <TH>Pricing</TH>
                  <TH>Capacity</TH>
                  <TH>Segment</TH>
                  <TH>Source</TH>
                  <TH>Status</TH>
                  <TH>Actions</TH>
                </TR>
              </THead>
              <TBody>
                {programs.map((program) => (
                  <TR key={program.id}>
                    <TD className="font-medium">{program.name}</TD>
                    <TD>{program.type}</TD>
                    <TD>{program.schedule}</TD>
                    <TD>{formatCurrency(program.pricing)}</TD>
                    <TD>{program.capacity}</TD>
                    <TD>{program.targetSegment ?? '-'}</TD>
                    <TD>{program.source}</TD>
                    <TD><Badge variant={statusVariant(program.status)}>{program.status}</Badge></TD>
                    <TD>
                      <div className="flex gap-2">
                        <button
                          className="ops-btn ops-btn-secondary !py-1.5 text-xs"
                          onClick={() => void approve(program.id)}
                          disabled={program.status !== 'draft'}
                        >
                          Approve
                        </button>
                        <button
                          className="ops-btn ops-btn-primary !py-1.5 text-xs"
                          onClick={() => void activate(program.id)}
                          disabled={program.status !== 'approved'}
                        >
                          Activate
                        </button>
                      </div>
                    </TD>
                  </TR>
                ))}
              </TBody>
            </Table>
          ) : null}
        </CardBody>
      </Card>
    </div>
  );
}
