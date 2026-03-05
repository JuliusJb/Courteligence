import { ActionExecutionLog, CoachAlert, CoachTask } from '@/lib/types/entities';

interface RequestOptions {
  method?: 'GET' | 'POST';
  body?: unknown;
}

interface ProgramAssistantPreviewPayload {
  recommendationId?: string;
  opportunityType?: string;
  name?: string;
  type?: string;
  schedule?: string;
  pricing?: number;
  capacity?: number;
  targetSegment?: string;
  applySuggestedSettings?: boolean;
}

interface ProgramAssistantApplyPayload {
  actorUserId?: string;
  recommendationId?: string;
  name: string;
  type: string;
  schedule: string;
  pricing: number;
  capacity: number;
  targetSegment: string;
  rationale: string;
}

interface CoachOnboardingResponse {
  id: string;
  checklist: {
    review_insights?: boolean;
    apply_first_action?: boolean;
    publish_first_optimized_session?: boolean;
  };
  sessionCount: number;
  shouldShowTour: boolean;
  completedAt?: string;
}

async function request<T>(url: string, options?: RequestOptions): Promise<T> {
  const response = await fetch(url, {
    method: options?.method ?? 'GET',
    headers: options?.body ? { 'Content-Type': 'application/json' } : undefined,
    body: options?.body ? JSON.stringify(options.body) : undefined,
  });

  const payload = (await response.json().catch(() => ({}))) as T | { error?: string };

  if (!response.ok) {
    const message = (payload as { error?: string }).error ?? `Request failed: ${response.status}`;
    throw new Error(message);
  }

  return payload as T;
}

export async function getCoachAlerts(clubId: string): Promise<CoachAlert[]> {
  return request<CoachAlert[]>(`/api/clubs/${clubId}/coach/alerts`);
}

export async function acknowledgeCoachAlert(clubId: string, alertId: string, reason?: string): Promise<void> {
  await request<{ success: boolean }>(`/api/clubs/${clubId}/coach/alerts/${alertId}/ack`, {
    method: 'POST',
    body: { reason },
  });
}

export async function getCoachTasks(clubId: string): Promise<CoachTask[]> {
  return request<CoachTask[]>(`/api/clubs/${clubId}/coach/tasks`);
}

export async function createCoachTask(
  clubId: string,
  payload: {
    ownerUserId?: string;
    title: string;
    dueAt?: string;
    relatedEntityType?: string;
    relatedEntityId?: string;
  }
): Promise<CoachTask> {
  return request<CoachTask>(`/api/clubs/${clubId}/coach/tasks`, {
    method: 'POST',
    body: payload,
  });
}

export async function executeCoachAction(
  clubId: string,
  payload: {
    actorUserId?: string;
    actionType: string;
    sourceRecommendationId?: string;
    payload?: Record<string, unknown>;
    previewOnly?: boolean;
  }
): Promise<ActionExecutionLog> {
  return request<ActionExecutionLog>(`/api/clubs/${clubId}/actions/execute`, {
    method: 'POST',
    body: payload,
  });
}

export async function undoCoachAction(clubId: string, executionId: string): Promise<ActionExecutionLog> {
  return request<ActionExecutionLog>(`/api/clubs/${clubId}/actions/${executionId}/undo`, {
    method: 'POST',
    body: {},
  });
}

export async function previewProgramAssistant(
  clubId: string,
  payload: ProgramAssistantPreviewPayload
): Promise<{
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
}> {
  return request(`/api/clubs/${clubId}/programs/assistant/preview`, {
    method: 'POST',
    body: payload,
  });
}

export async function applyProgramAssistant(
  clubId: string,
  payload: ProgramAssistantApplyPayload
): Promise<ActionExecutionLog> {
  return request<ActionExecutionLog>(`/api/clubs/${clubId}/programs/assistant/apply`, {
    method: 'POST',
    body: payload,
  });
}

export async function getCoachOnboarding(clubId: string): Promise<CoachOnboardingResponse> {
  return request<CoachOnboardingResponse>(`/api/clubs/${clubId}/onboarding/coach`);
}

export async function completeCoachOnboardingStep(
  clubId: string,
  stepKey: 'review_insights' | 'apply_first_action' | 'publish_first_optimized_session'
): Promise<CoachOnboardingResponse> {
  return request<CoachOnboardingResponse>(`/api/clubs/${clubId}/onboarding/coach/step-complete`, {
    method: 'POST',
    body: {
      stepKey,
      userId: 'demo_head_coach',
      role: 'head_coach',
    },
  });
}

export async function trackCoachInteraction(
  clubId: string,
  eventName: string,
  metadata?: Record<string, unknown>
): Promise<void> {
  await request<{ ok: boolean }>(`/api/clubs/${clubId}/analytics/interaction-events`, {
    method: 'POST',
    body: {
      userId: 'demo_head_coach',
      sessionId: 'session_local',
      eventName,
      metadata,
    },
  });
}
