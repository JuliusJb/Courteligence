import prisma from '@/lib/prisma';
import {
  ActionResultStatus,
  CoachAlertStatus,
  CoachTaskStatus,
  InsightSeverity,
  ProgramCatalogSource,
  ProgramCatalogStatus,
  RecommendationStatus,
  Prisma,
} from '@prisma/client';
import { AssistantApplyInput, ActionExecuteInput } from '@/lib/schemas/coach';

const UNDO_WINDOW_MS = 10 * 60 * 1000;

function severityRank(value: InsightSeverity): number {
  if (value === InsightSeverity.critical) return 4;
  if (value === InsightSeverity.high) return 3;
  if (value === InsightSeverity.medium) return 2;
  return 1;
}

function randomToken(prefix: string): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

function asJsonInput(value: unknown): Prisma.InputJsonValue {
  return value as Prisma.InputJsonValue;
}

async function createCoachAlertWithDedupe(params: {
  clubId: string;
  sourceType: string;
  severity: InsightSeverity;
  title: string;
  summary: string;
  actionType: string;
  actionPayload: Record<string, unknown>;
  relatedEntityType?: string;
  relatedEntityId?: string;
}): Promise<void> {
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000);

  const existing = await prisma.coachAlert.findFirst({
    where: {
      clubId: params.clubId,
      actionType: params.actionType,
      relatedEntityId: params.relatedEntityId,
      createdAt: {
        gte: since,
      },
      status: {
        in: [CoachAlertStatus.open, CoachAlertStatus.acknowledged],
      },
    },
  });

  if (existing) {
    return;
  }

  await prisma.coachAlert.create({
    data: {
      clubId: params.clubId,
      sourceType: params.sourceType,
      severity: params.severity,
      title: params.title,
      summary: params.summary,
      actionType: params.actionType,
      actionPayloadJson: asJsonInput(params.actionPayload),
      relatedEntityType: params.relatedEntityType,
      relatedEntityId: params.relatedEntityId,
      status: CoachAlertStatus.open,
    },
  });
}

export async function ensureCoachAlerts(clubId: string): Promise<void> {
  const [insights, recommendations, atRiskGoals, pendingPrograms] = await Promise.all([
    prisma.aIInsight.findMany({
      where: {
        clubId,
        severity: {
          in: [InsightSeverity.critical, InsightSeverity.high, InsightSeverity.medium],
        },
      },
      orderBy: [{ createdAt: 'desc' }],
      take: 12,
    }),
    prisma.programRecommendation.findMany({
      where: {
        clubId,
        status: RecommendationStatus.suggested,
      },
      orderBy: { createdAt: 'desc' },
      take: 6,
    }),
    prisma.clubGoal.findMany({
      where: {
        clubId,
        status: {
          in: ['at_risk', 'off_track'],
        },
      },
      orderBy: { updatedAt: 'desc' },
      take: 4,
    }),
    prisma.programCatalog.findMany({
      where: {
        clubId,
        status: {
          in: [ProgramCatalogStatus.draft, ProgramCatalogStatus.approved],
        },
      },
      orderBy: { updatedAt: 'desc' },
      take: 4,
    }),
  ]);

  const sortedInsights = [...insights].sort((a, b) => {
    const severityDiff = severityRank(b.severity) - severityRank(a.severity);
    if (severityDiff !== 0) {
      return severityDiff;
    }
    return b.createdAt.getTime() - a.createdAt.getTime();
  });

  for (const insight of sortedInsights.slice(0, 4)) {
    await createCoachAlertWithDedupe({
      clubId,
      sourceType: 'insight',
      severity: insight.severity,
      title: insight.title,
      summary: insight.recommendation,
      actionType: 'create_program_draft',
      actionPayload: {
        insightId: insight.id,
        from: 'insight',
      },
      relatedEntityType: 'insight',
      relatedEntityId: insight.id,
    });
  }

  for (const recommendation of recommendations.slice(0, 4)) {
    await createCoachAlertWithDedupe({
      clubId,
      sourceType: 'recommendation',
      severity: InsightSeverity.medium,
      title: 'AI recommendation ready for one-click apply',
      summary: recommendation.outreachMessage ?? 'Apply and create a draft program from this recommendation.',
      actionType: 'apply_recommendation',
      actionPayload: {
        recommendationId: recommendation.id,
      },
      relatedEntityType: 'recommendation',
      relatedEntityId: recommendation.id,
    });
  }

  for (const goal of atRiskGoals) {
    await createCoachAlertWithDedupe({
      clubId,
      sourceType: 'goal',
      severity: goal.status === 'off_track' ? InsightSeverity.high : InsightSeverity.medium,
      title: `Goal is ${goal.status.replace('_', ' ')}`,
      summary: `Create and assign a task to recover ${goal.metricKey}.`,
      actionType: 'create_goal_task',
      actionPayload: {
        goalId: goal.id,
        title: `Recover goal: ${goal.metricKey}`,
      },
      relatedEntityType: 'goal',
      relatedEntityId: goal.id,
    });
  }

  for (const program of pendingPrograms) {
    const actionType = program.status === ProgramCatalogStatus.draft ? 'approve_program' : 'activate_program';

    await createCoachAlertWithDedupe({
      clubId,
      sourceType: 'program_catalog',
      severity: InsightSeverity.low,
      title: `Program ${program.status} pending`,
      summary: `${program.name} is ready for ${program.status === ProgramCatalogStatus.draft ? 'approval' : 'activation'}.`,
      actionType,
      actionPayload: {
        programId: program.id,
      },
      relatedEntityType: 'program_catalog',
      relatedEntityId: program.id,
    });
  }

  const openAlerts = await prisma.coachAlert.findMany({
    where: {
      clubId,
      status: CoachAlertStatus.open,
    },
    orderBy: [{ createdAt: 'desc' }],
  });

  if (openAlerts.length > 5) {
    const extras = openAlerts.slice(5);
    await prisma.coachAlert.updateMany({
      where: {
        id: {
          in: extras.map((alert) => alert.id),
        },
      },
      data: {
        status: CoachAlertStatus.dismissed,
        dismissedReason: 'auto_collapsed_low_priority',
      },
    });
  }
}

export async function listCoachAlerts(clubId: string) {
  await ensureCoachAlerts(clubId);

  return prisma.coachAlert.findMany({
    where: {
      clubId,
      status: {
        in: [CoachAlertStatus.open, CoachAlertStatus.acknowledged],
      },
    },
    orderBy: [{ status: 'asc' }, { createdAt: 'desc' }],
    take: 25,
  });
}

export async function acknowledgeCoachAlert(clubId: string, alertId: string, reason?: string) {
  const updated = await prisma.coachAlert.updateMany({
    where: {
      id: alertId,
      clubId,
    },
    data: {
      status: CoachAlertStatus.acknowledged,
      acknowledgedAt: new Date(),
      dismissedReason: reason,
    },
  });

  if (updated.count === 0) {
    throw new Error('Alert not found');
  }
}

export async function dismissCoachAlert(clubId: string, alertId: string, reason?: string) {
  const updated = await prisma.coachAlert.updateMany({
    where: {
      id: alertId,
      clubId,
    },
    data: {
      status: CoachAlertStatus.dismissed,
      dismissedReason: reason,
      acknowledgedAt: new Date(),
    },
  });

  if (updated.count === 0) {
    throw new Error('Alert not found');
  }
}

export async function listCoachTasks(clubId: string) {
  return prisma.coachTask.findMany({
    where: {
      clubId,
    },
    orderBy: [{ status: 'asc' }, { dueAt: 'asc' }, { createdAt: 'desc' }],
    take: 50,
  });
}

export async function createCoachTask(params: {
  clubId: string;
  ownerUserId?: string;
  title: string;
  dueAt?: Date;
  relatedEntityType?: string;
  relatedEntityId?: string;
}) {
  return prisma.coachTask.create({
    data: {
      clubId: params.clubId,
      ownerUserId: params.ownerUserId,
      title: params.title,
      dueAt: params.dueAt,
      relatedEntityType: params.relatedEntityType,
      relatedEntityId: params.relatedEntityId,
      status: CoachTaskStatus.open,
    },
  });
}

async function buildDraftFromRecommendation(clubId: string, recommendationId: string) {
  const recommendation = await prisma.programRecommendation.findFirst({
    where: {
      id: recommendationId,
      clubId,
    },
  });

  if (!recommendation) {
    throw new Error('Recommendation not found');
  }

  const suggested = recommendation.suggestedProgramJson as Record<string, unknown>;

  const draft = await prisma.programCatalog.create({
    data: {
      clubId,
      sourceRecommendationId: recommendation.id,
      name: String(suggested.name ?? 'AI Draft Program'),
      type: String(suggested.type ?? 'clinic'),
      schedule: String(suggested.schedule ?? 'Thu 19:00'),
      pricing: Number(suggested.pricing ?? 38),
      capacity: Number(suggested.capacity ?? 10),
      targetSegment: String(suggested.targetSegment ?? 'active'),
      rationale: String(suggested.rationale ?? 'Generated from recommendation one-click apply.'),
      source: ProgramCatalogSource.ai,
      status: ProgramCatalogStatus.draft,
    },
  });

  await prisma.programRecommendation.update({
    where: { id: recommendation.id },
    data: {
      status: RecommendationStatus.draft_created,
    },
  });

  return {
    draft,
    recommendation,
  };
}

export async function previewProgramAssistant(clubId: string, payload: Record<string, unknown>) {
  const [recommendation, programRows] = await Promise.all([
    payload.recommendationId
      ? prisma.programRecommendation.findFirst({
          where: {
            id: String(payload.recommendationId),
            clubId,
          },
        })
      : Promise.resolve(null),
    prisma.programPerformance.findMany({
      where: { clubId },
      orderBy: { createdAt: 'desc' },
      take: 120,
    }),
  ]);

  const avgPrice =
    programRows.length > 0
      ? programRows.reduce((sum, row) => sum + row.price, 0) / programRows.length
      : 38;

  const avgFill =
    programRows.length > 0
      ? programRows.reduce((sum, row) => sum + row.fillRate, 0) / programRows.length
      : 0.7;

  const suggested = (recommendation?.suggestedProgramJson as Record<string, unknown> | null) ?? {};

  const pricingBase = Number(payload.pricing ?? suggested.pricing ?? avgPrice);
  const capacityBase = Number(payload.capacity ?? suggested.capacity ?? 10);
  const pricing = Math.round(pricingBase * (avgFill > 0.82 ? 1.08 : 0.97) * 100) / 100;
  const projectedFill = Math.max(0.35, Math.min(0.97, avgFill + (pricingBase - pricing) / 100));
  const projectedRevenue = Math.round(pricing * capacityBase * projectedFill * 100) / 100;

  return {
    suggestedName: String(payload.name ?? suggested.name ?? 'Optimized Prime Session'),
    suggestedType: String(payload.type ?? suggested.type ?? 'clinic'),
    suggestedSchedule: String(payload.schedule ?? suggested.schedule ?? 'Wed 18:00'),
    suggestedPricing: pricing,
    suggestedCapacity: capacityBase,
    suggestedTargetSegment: String(payload.targetSegment ?? suggested.targetSegment ?? 'active'),
    confidence: recommendation ? recommendation.enrollmentLikelihood : 0.66,
    projectedFillRate: Math.round(projectedFill * 100) / 100,
    projectedRevenueImpact: projectedRevenue,
    rationale:
      'Projection combines recent fill-rate trend, average pricing, and recommendation confidence for a safe first draft.',
  };
}

export async function applyProgramAssistant(clubId: string, input: AssistantApplyInput) {
  return executeCoachAction(clubId, {
    actorUserId: input.actorUserId,
    actionType: 'create_program_draft',
    sourceRecommendationId: input.recommendationId,
    payload: {
      name: input.name,
      type: input.type,
      schedule: input.schedule,
      pricing: input.pricing,
      capacity: input.capacity,
      targetSegment: input.targetSegment,
      rationale: input.rationale,
    },
  });
}

export async function executeCoachAction(clubId: string, input: ActionExecuteInput) {
  const now = new Date();
  const undoExpiresAt = new Date(now.getTime() + UNDO_WINDOW_MS);
  const payload = input.payload ?? {};
  let resultSummary = 'Action applied';
  let undoPayload: Record<string, unknown> | null = null;
  let appliedEntityType: string | undefined;
  let appliedEntityId: string | undefined;

  try {
    switch (input.actionType) {
      case 'apply_recommendation': {
        const recommendationId = String(input.sourceRecommendationId ?? payload.recommendationId ?? '');
        if (!recommendationId) {
          throw new Error('Recommendation id is required');
        }

        const { draft, recommendation } = await buildDraftFromRecommendation(clubId, recommendationId);
        appliedEntityType = 'program_catalog';
        appliedEntityId = draft.id;
        resultSummary = `Draft ${draft.name} created from recommendation`;
        undoPayload = {
          createdProgramId: draft.id,
          recommendationId: recommendation.id,
          previousRecommendationStatus: recommendation.status,
        };
        break;
      }
      case 'create_program_draft': {
        const created = await prisma.programCatalog.create({
          data: {
            clubId,
            sourceRecommendationId: input.sourceRecommendationId,
            name: String(payload.name ?? 'Coach Draft Program'),
            type: String(payload.type ?? 'clinic'),
            schedule: String(payload.schedule ?? 'Thu 18:30'),
            pricing: Number(payload.pricing ?? 38),
            capacity: Number(payload.capacity ?? 10),
            targetSegment: String(payload.targetSegment ?? 'active'),
            rationale: String(payload.rationale ?? 'Created from guided workflow.'),
            source: ProgramCatalogSource.ai,
            status: ProgramCatalogStatus.draft,
          },
        });

        appliedEntityType = 'program_catalog';
        appliedEntityId = created.id;
        resultSummary = `Draft ${created.name} created`;
        undoPayload = {
          createdProgramId: created.id,
        };
        break;
      }
      case 'approve_program': {
        const programId = String(payload.programId ?? '');
        const existing = await prisma.programCatalog.findFirst({ where: { id: programId, clubId } });
        if (!existing) {
          throw new Error('Program not found');
        }

        await prisma.programCatalog.update({
          where: { id: existing.id },
          data: { status: ProgramCatalogStatus.approved },
        });

        appliedEntityType = 'program_catalog';
        appliedEntityId = existing.id;
        resultSummary = `Program ${existing.name} approved`;
        undoPayload = {
          programId: existing.id,
          previousStatus: existing.status,
        };
        break;
      }
      case 'activate_program': {
        const programId = String(payload.programId ?? '');
        const existing = await prisma.programCatalog.findFirst({ where: { id: programId, clubId } });
        if (!existing) {
          throw new Error('Program not found');
        }

        await prisma.programCatalog.update({
          where: { id: existing.id },
          data: { status: ProgramCatalogStatus.active },
        });

        appliedEntityType = 'program_catalog';
        appliedEntityId = existing.id;
        resultSummary = `Program ${existing.name} activated`;
        undoPayload = {
          programId: existing.id,
          previousStatus: existing.status,
        };
        break;
      }
      case 'batch_attendance_update': {
        const eventId = String(payload.eventId ?? '');
        const nextStatus = String(payload.status ?? 'present');
        const attendanceIds = Array.isArray(payload.attendanceIds)
          ? payload.attendanceIds.map((value) => String(value))
          : [];

        if (!eventId || attendanceIds.length === 0) {
          throw new Error('Event and attendance ids are required');
        }

        const existing = await prisma.attendance.findMany({
          where: {
            clubId,
            eventId,
            id: { in: attendanceIds },
          },
        });

        if (existing.length === 0) {
          throw new Error('Attendance rows not found');
        }

        await prisma.attendance.updateMany({
          where: {
            id: { in: existing.map((row) => row.id) },
          },
          data: {
            status: nextStatus as any,
            checkedInAt: nextStatus === 'absent' ? null : new Date(),
          },
        });

        appliedEntityType = 'attendance_batch';
        appliedEntityId = eventId;
        resultSummary = `Updated ${existing.length} attendance records`;
        undoPayload = {
          eventId,
          previous: existing.map((row) => ({ id: row.id, status: row.status, checkedInAt: row.checkedInAt })),
        };
        break;
      }
      case 'dismiss_alert': {
        const alertId = String(payload.alertId ?? '');
        const reason = String(payload.reason ?? 'dismissed_by_user');
        await dismissCoachAlert(clubId, alertId, reason);
        appliedEntityType = 'coach_alert';
        appliedEntityId = alertId;
        resultSummary = 'Alert dismissed';
        undoPayload = {
          alertId,
          previousStatus: CoachAlertStatus.open,
          reason,
        };
        break;
      }
      case 'create_goal_task': {
        const created = await createCoachTask({
          clubId,
          ownerUserId: input.actorUserId,
          title: String(payload.title ?? 'Goal recovery task'),
          relatedEntityType: 'goal',
          relatedEntityId: payload.goalId ? String(payload.goalId) : undefined,
        });

        appliedEntityType = 'coach_task';
        appliedEntityId = created.id;
        resultSummary = 'Goal improvement task created';
        undoPayload = {
          createdTaskId: created.id,
        };
        break;
      }
      default:
        throw new Error(`Unsupported action type: ${input.actionType}`);
    }

    const executionLog = await prisma.actionExecutionLog.create({
      data: {
        clubId,
        actorUserId: input.actorUserId,
        actionType: input.actionType,
        sourceRecommendationId: input.sourceRecommendationId,
        payloadJson: asJsonInput(payload),
        resultStatus: ActionResultStatus.applied,
        resultSummary,
        undoToken: randomToken('undo'),
        undoExpiresAt,
        undoPayloadJson: undoPayload ? asJsonInput(undoPayload) : Prisma.JsonNull,
        appliedEntityType,
        appliedEntityId,
      },
    });

    return executionLog;
  } catch (error) {
    const executionLog = await prisma.actionExecutionLog.create({
      data: {
        clubId,
        actorUserId: input.actorUserId,
        actionType: input.actionType,
        sourceRecommendationId: input.sourceRecommendationId,
        payloadJson: asJsonInput(payload),
        resultStatus: ActionResultStatus.failed,
        resultSummary: error instanceof Error ? error.message : 'Action failed',
      },
    });

    throw Object.assign(new Error(executionLog.resultSummary ?? 'Action failed'), {
      executionLogId: executionLog.id,
    });
  }
}

export async function undoCoachAction(clubId: string, executionId: string) {
  const execution = await prisma.actionExecutionLog.findFirst({
    where: {
      id: executionId,
      clubId,
    },
  });

  if (!execution) {
    throw new Error('Execution not found');
  }

  if (execution.resultStatus !== ActionResultStatus.applied) {
    throw new Error('Action cannot be undone');
  }

  if (execution.undoExpiresAt && execution.undoExpiresAt.getTime() < Date.now()) {
    throw new Error('Undo window has expired');
  }

  const undoPayload = (execution.undoPayloadJson as Record<string, unknown> | null) ?? {};

  switch (execution.actionType) {
    case 'apply_recommendation':
    case 'create_program_draft': {
      const programId = String(undoPayload.createdProgramId ?? '');
      if (programId) {
        await prisma.programCatalog.deleteMany({
          where: {
            id: programId,
            clubId,
          },
        });
      }

      const recommendationId = String(undoPayload.recommendationId ?? '');
      if (recommendationId) {
        await prisma.programRecommendation.updateMany({
          where: {
            id: recommendationId,
            clubId,
          },
          data: {
            status: (undoPayload.previousRecommendationStatus as RecommendationStatus | undefined) ?? RecommendationStatus.suggested,
          },
        });
      }
      break;
    }
    case 'approve_program':
    case 'activate_program': {
      const programId = String(undoPayload.programId ?? '');
      const previousStatus = (undoPayload.previousStatus as ProgramCatalogStatus | undefined) ?? ProgramCatalogStatus.draft;
      if (programId) {
        await prisma.programCatalog.updateMany({
          where: {
            id: programId,
            clubId,
          },
          data: {
            status: previousStatus,
          },
        });
      }
      break;
    }
    case 'batch_attendance_update': {
      const previous = Array.isArray(undoPayload.previous)
        ? (undoPayload.previous as Array<{ id: string; status: string; checkedInAt?: string | null }>)
        : [];

      for (const row of previous) {
        await prisma.attendance.updateMany({
          where: {
            id: row.id,
            clubId,
          },
          data: {
            status: row.status as any,
            checkedInAt: row.checkedInAt ? new Date(row.checkedInAt) : null,
          },
        });
      }
      break;
    }
    case 'dismiss_alert': {
      const alertId = String(undoPayload.alertId ?? '');
      if (alertId) {
        await prisma.coachAlert.updateMany({
          where: {
            id: alertId,
            clubId,
          },
          data: {
            status: CoachAlertStatus.open,
            dismissedReason: null,
            acknowledgedAt: null,
          },
        });
      }
      break;
    }
    case 'create_goal_task': {
      const taskId = String(undoPayload.createdTaskId ?? '');
      if (taskId) {
        await prisma.coachTask.deleteMany({
          where: {
            id: taskId,
            clubId,
          },
        });
      }
      break;
    }
    default:
      throw new Error('Unsupported undo action');
  }

  return prisma.actionExecutionLog.update({
    where: { id: execution.id },
    data: {
      resultStatus: ActionResultStatus.undone,
      undoneAt: new Date(),
      resultSummary: 'Action undone',
    },
  });
}

export async function getCoachOnboarding(clubId: string, userId = 'demo_head_coach', role = 'head_coach') {
  const progress = await prisma.onboardingProgress.upsert({
    where: {
      clubId_userId_role: {
        clubId,
        userId,
        role,
      },
    },
    update: {
      sessionCount: {
        increment: 1,
      },
    },
    create: {
      clubId,
      userId,
      role,
      checklistJson: {
        review_insights: false,
        apply_first_action: false,
        publish_first_optimized_session: false,
      },
      sessionCount: 1,
    },
  });

  const checklist = progress.checklistJson as {
    review_insights?: boolean;
    apply_first_action?: boolean;
    publish_first_optimized_session?: boolean;
  };

  const completedCount = [
    checklist.review_insights,
    checklist.apply_first_action,
    checklist.publish_first_optimized_session,
  ].filter(Boolean).length;

  return {
    ...progress,
    checklist,
    shouldShowTour: progress.sessionCount <= 3 && completedCount < 3,
  };
}

export async function completeOnboardingStep(params: {
  clubId: string;
  userId: string;
  role: string;
  stepKey: 'review_insights' | 'apply_first_action' | 'publish_first_optimized_session';
}) {
  const existing = await prisma.onboardingProgress.upsert({
    where: {
      clubId_userId_role: {
        clubId: params.clubId,
        userId: params.userId,
        role: params.role,
      },
    },
    update: {},
    create: {
      clubId: params.clubId,
      userId: params.userId,
      role: params.role,
      checklistJson: {
        review_insights: false,
        apply_first_action: false,
        publish_first_optimized_session: false,
      },
    },
  });

  const checklist = (existing.checklistJson as Record<string, boolean>) ?? {
    review_insights: false,
    apply_first_action: false,
    publish_first_optimized_session: false,
  };

  checklist[params.stepKey] = true;

  const allComplete =
    checklist.review_insights && checklist.apply_first_action && checklist.publish_first_optimized_session;

  return prisma.onboardingProgress.update({
    where: { id: existing.id },
    data: {
      checklistJson: asJsonInput(checklist),
      completedAt: allComplete ? new Date() : null,
    },
  });
}

export async function recordInteractionEvent(params: {
  clubId: string;
  userId?: string;
  sessionId?: string;
  eventName: string;
  metadata?: Record<string, unknown>;
}) {
  return prisma.interactionEvent.create({
    data: {
      clubId: params.clubId,
      userId: params.userId,
      sessionId: params.sessionId,
      eventName: params.eventName,
      metadataJson: params.metadata ? asJsonInput(params.metadata) : undefined,
      occurredAt: new Date(),
    },
  });
}
