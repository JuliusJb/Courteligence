-- CreateEnum
CREATE TYPE "CoachAlertStatus" AS ENUM ('open', 'acknowledged', 'dismissed');

-- CreateEnum
CREATE TYPE "CoachTaskStatus" AS ENUM ('open', 'completed');

-- CreateEnum
CREATE TYPE "ActionResultStatus" AS ENUM ('applied', 'undone', 'failed');

-- CreateTable
CREATE TABLE "CoachAlert" (
    "id" TEXT NOT NULL,
    "clubId" TEXT NOT NULL,
    "sourceType" TEXT NOT NULL,
    "severity" "InsightSeverity" NOT NULL,
    "title" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "actionType" TEXT NOT NULL,
    "actionPayloadJson" JSONB NOT NULL,
    "relatedEntityType" TEXT,
    "relatedEntityId" TEXT,
    "status" "CoachAlertStatus" NOT NULL DEFAULT 'open',
    "dismissedReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "acknowledgedAt" TIMESTAMP(3),
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CoachAlert_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CoachTask" (
    "id" TEXT NOT NULL,
    "clubId" TEXT NOT NULL,
    "ownerUserId" TEXT,
    "title" TEXT NOT NULL,
    "dueAt" TIMESTAMP(3),
    "status" "CoachTaskStatus" NOT NULL DEFAULT 'open',
    "relatedEntityType" TEXT,
    "relatedEntityId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CoachTask_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ActionExecutionLog" (
    "id" TEXT NOT NULL,
    "clubId" TEXT NOT NULL,
    "actorUserId" TEXT,
    "actionType" TEXT NOT NULL,
    "sourceRecommendationId" TEXT,
    "payloadJson" JSONB NOT NULL,
    "resultStatus" "ActionResultStatus" NOT NULL,
    "resultSummary" TEXT,
    "undoToken" TEXT,
    "undoExpiresAt" TIMESTAMP(3),
    "undoPayloadJson" JSONB,
    "appliedEntityType" TEXT,
    "appliedEntityId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "undoneAt" TIMESTAMP(3),

    CONSTRAINT "ActionExecutionLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OnboardingProgress" (
    "id" TEXT NOT NULL,
    "clubId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "checklistJson" JSONB NOT NULL,
    "sessionCount" INTEGER NOT NULL DEFAULT 0,
    "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "OnboardingProgress_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "InteractionEvent" (
    "id" TEXT NOT NULL,
    "clubId" TEXT NOT NULL,
    "userId" TEXT,
    "sessionId" TEXT,
    "eventName" TEXT NOT NULL,
    "metadataJson" JSONB,
    "occurredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "InteractionEvent_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "CoachAlert_clubId_status_createdAt_idx" ON "CoachAlert"("clubId", "status", "createdAt");

-- CreateIndex
CREATE INDEX "CoachAlert_clubId_actionType_relatedEntityId_idx" ON "CoachAlert"("clubId", "actionType", "relatedEntityId");

-- CreateIndex
CREATE INDEX "CoachTask_clubId_status_dueAt_idx" ON "CoachTask"("clubId", "status", "dueAt");

-- CreateIndex
CREATE INDEX "ActionExecutionLog_clubId_createdAt_idx" ON "ActionExecutionLog"("clubId", "createdAt");

-- CreateIndex
CREATE INDEX "ActionExecutionLog_clubId_actionType_createdAt_idx" ON "ActionExecutionLog"("clubId", "actionType", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "OnboardingProgress_clubId_userId_role_key" ON "OnboardingProgress"("clubId", "userId", "role");

-- CreateIndex
CREATE INDEX "OnboardingProgress_clubId_role_idx" ON "OnboardingProgress"("clubId", "role");

-- CreateIndex
CREATE INDEX "InteractionEvent_clubId_eventName_occurredAt_idx" ON "InteractionEvent"("clubId", "eventName", "occurredAt");

-- AddForeignKey
ALTER TABLE "CoachAlert" ADD CONSTRAINT "CoachAlert_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "Club"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CoachTask" ADD CONSTRAINT "CoachTask_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "Club"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ActionExecutionLog" ADD CONSTRAINT "ActionExecutionLog_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "Club"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OnboardingProgress" ADD CONSTRAINT "OnboardingProgress_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "Club"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InteractionEvent" ADD CONSTRAINT "InteractionEvent_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "Club"("id") ON DELETE CASCADE ON UPDATE CASCADE;
