import { z } from 'zod';

export const coachAlertAckSchema = z.object({
  reason: z.string().max(240).optional(),
});

export const coachTaskCreateSchema = z.object({
  ownerUserId: z.string().optional(),
  title: z.string().min(3).max(180),
  dueAt: z.coerce.date().optional(),
  relatedEntityType: z.string().optional(),
  relatedEntityId: z.string().optional(),
});

export const actionExecuteSchema = z.object({
  actorUserId: z.string().optional(),
  actionType: z.string().min(1),
  sourceRecommendationId: z.string().optional(),
  payload: z.record(z.string(), z.any()).default({}),
  previewOnly: z.coerce.boolean().optional(),
});

export const actionUndoSchema = z.object({
  actorUserId: z.string().optional(),
});

export const assistantPreviewSchema = z.object({
  recommendationId: z.string().optional(),
  opportunityType: z.string().optional(),
  name: z.string().optional(),
  type: z.string().optional(),
  schedule: z.string().optional(),
  pricing: z.coerce.number().optional(),
  capacity: z.coerce.number().int().optional(),
  targetSegment: z.string().optional(),
  applySuggestedSettings: z.coerce.boolean().default(true),
});

export const assistantApplySchema = z.object({
  actorUserId: z.string().optional(),
  recommendationId: z.string().optional(),
  name: z.string().min(2),
  type: z.string().min(2),
  schedule: z.string().min(2),
  pricing: z.coerce.number().nonnegative(),
  capacity: z.coerce.number().int().positive(),
  targetSegment: z.string().min(1),
  rationale: z.string().min(3),
});

export const onboardingStepCompleteSchema = z.object({
  userId: z.string().default('demo_head_coach'),
  role: z.string().default('head_coach'),
  stepKey: z.enum(['review_insights', 'apply_first_action', 'publish_first_optimized_session']),
});

export const interactionEventSchema = z.object({
  userId: z.string().optional(),
  sessionId: z.string().optional(),
  eventName: z.string().min(2),
  metadata: z.record(z.string(), z.any()).optional(),
});

export type AssistantApplyInput = z.infer<typeof assistantApplySchema>;
export type ActionExecuteInput = z.infer<typeof actionExecuteSchema>;
