-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
DO $$ BEGIN
  CREATE TYPE "UserRole" AS ENUM ('admin', 'club_manager', 'analyst');
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- CreateEnum
DO $$ BEGIN
  CREATE TYPE "SportType" AS ENUM ('pickleball', 'padel');
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- CreateEnum
DO $$ BEGIN
  CREATE TYPE "MemberStatus" AS ENUM ('member', 'non_member', 'dropin');
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- CreateEnum
DO $$ BEGIN
  CREATE TYPE "BookingType" AS ENUM ('open_play', 'league', 'lesson', 'clinic', 'private_lesson', 'tournament', 'court_rental', 'membership');
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- CreateEnum
DO $$ BEGIN
  CREATE TYPE "BookingStatus" AS ENUM ('open', 'sold_out', 'waitlist', 'completed', 'cancelled');
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- CreateEnum
DO $$ BEGIN
  CREATE TYPE "EventStatus" AS ENUM ('scheduled', 'completed', 'cancelled');
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- CreateEnum
DO $$ BEGIN
  CREATE TYPE "AttendanceStatus" AS ENUM ('present', 'absent', 'late', 'left_early');
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- CreateEnum
DO $$ BEGIN
  CREATE TYPE "AttendanceSource" AS ENUM ('booked', 'walk_in');
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- CreateEnum
DO $$ BEGIN
  CREATE TYPE "ImportType" AS ENUM ('players', 'bookings', 'mixed');
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- CreateEnum
DO $$ BEGIN
  CREATE TYPE "ImportStatus" AS ENUM ('pending', 'processing', 'completed', 'failed');
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- CreateEnum
DO $$ BEGIN
  CREATE TYPE "ImportMode" AS ENUM ('manual', 'api', 'email');
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- CreateEnum
DO $$ BEGIN
  CREATE TYPE "MappingEntity" AS ENUM ('players', 'bookings', 'mixed');
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- CreateEnum
DO $$ BEGIN
  CREATE TYPE "SnapshotType" AS ENUM ('weekly', 'monthly');
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- CreateEnum
DO $$ BEGIN
  CREATE TYPE "SnapshotSource" AS ENUM ('manual', 'api', 'email');
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- CreateEnum
DO $$ BEGIN
  CREATE TYPE "GoalStatus" AS ENUM ('on_track', 'at_risk', 'off_track');
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- CreateEnum
DO $$ BEGIN
  CREATE TYPE "LifecycleStage" AS ENUM ('new', 'active', 'at_risk', 'churned', 'high_value', 'price_sensitive');
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- CreateEnum
DO $$ BEGIN
  CREATE TYPE "BenchmarkScope" AS ENUM ('portfolio', 'industry');
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- CreateEnum
DO $$ BEGIN
  CREATE TYPE "InsightViewType" AS ENUM ('health', 'programming', 'pricing', 'retention');
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- CreateEnum
DO $$ BEGIN
  CREATE TYPE "InsightSeverity" AS ENUM ('low', 'medium', 'high', 'critical');
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- CreateEnum
DO $$ BEGIN
  CREATE TYPE "RecommendationTargetLevel" AS ENUM ('player', 'club');
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- CreateEnum
DO $$ BEGIN
  CREATE TYPE "RecommendationStatus" AS ENUM ('suggested', 'accepted', 'rejected', 'draft_created');
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- CreateEnum
DO $$ BEGIN
  CREATE TYPE "ProgramCatalogSource" AS ENUM ('manual', 'ai');
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- CreateEnum
DO $$ BEGIN
  CREATE TYPE "ProgramCatalogStatus" AS ENUM ('draft', 'approved', 'active', 'archived');
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- CreateEnum
DO $$ BEGIN
  CREATE TYPE "ReportFrequency" AS ENUM ('weekly', 'monthly');
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- CreateEnum
DO $$ BEGIN
  CREATE TYPE "ScheduleStatus" AS ENUM ('active', 'paused', 'disabled');
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- CreateEnum
DO $$ BEGIN
  CREATE TYPE "ReportFormat" AS ENUM ('pdf', 'csv', 'json');
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- CreateEnum
DO $$ BEGIN
  CREATE TYPE "ReportRunStatus" AS ENUM ('queued', 'running', 'completed', 'failed');
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- CreateEnum
DO $$ BEGIN
  CREATE TYPE "ModelRefreshTrigger" AS ENUM ('new_data', 'manual');
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- CreateEnum
DO $$ BEGIN
  CREATE TYPE "ModelRefreshStatus" AS ENUM ('queued', 'running', 'completed', 'failed');
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- CreateEnum
DO $$ BEGIN
  CREATE TYPE "CoachAlertStatus" AS ENUM ('open', 'acknowledged', 'dismissed');
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- CreateEnum
DO $$ BEGIN
  CREATE TYPE "CoachTaskStatus" AS ENUM ('open', 'completed');
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- CreateEnum
DO $$ BEGIN
  CREATE TYPE "ActionResultStatus" AS ENUM ('applied', 'undone', 'failed');
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- CreateEnum
DO $$ BEGIN
  CREATE TYPE "SubscriptionStatus" AS ENUM ('trial', 'active', 'expired', 'cancelled');
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- CreateEnum
DO $$ BEGIN
  CREATE TYPE "SubscriptionTier" AS ENUM ('starter', 'professional', 'enterprise');
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- CreateTable
CREATE TABLE IF NOT EXISTS "User" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "role" "UserRole" NOT NULL DEFAULT 'admin',
    "supabaseId" TEXT,
    "clubId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "Portfolio" (
    "id" TEXT NOT NULL,
    "consultantOrgId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Portfolio_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "Club" (
    "id" TEXT NOT NULL,
    "portfolioId" TEXT,
    "name" TEXT NOT NULL,
    "sportType" "SportType" NOT NULL DEFAULT 'pickleball',
    "city" TEXT NOT NULL,
    "country" TEXT NOT NULL,
    "timezone" TEXT NOT NULL,
    "totalCourts" INTEGER NOT NULL,
    "latitude" DOUBLE PRECISION,
    "longitude" DOUBLE PRECISION,
    "primeHoursDefinitionJson" TEXT,
    "primeHourDefinition" TEXT,
    "pricingPrime" DOUBLE PRECISION,
    "pricingOffPeak" DOUBLE PRECISION,
    "benchmarkOptIn" BOOLEAN NOT NULL DEFAULT false,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "deletedAt" TIMESTAMP(3),
    "trialStartedAt" TIMESTAMP(3),
    "trialEndsAt" TIMESTAMP(3),
    "subscriptionStatus" "SubscriptionStatus" NOT NULL DEFAULT 'trial',
    "subscriptionTier" "SubscriptionTier" NOT NULL DEFAULT 'starter',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Club_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "Player" (
    "id" TEXT NOT NULL,
    "clubId" TEXT NOT NULL,
    "firstName" TEXT NOT NULL,
    "lastName" TEXT NOT NULL,
    "email" TEXT,
    "phone" TEXT,
    "skillRating" DOUBLE PRECISION,
    "memberStatus" "MemberStatus" NOT NULL DEFAULT 'non_member',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "sourceSystem" TEXT,
    "sourcePlayerId" TEXT,

    CONSTRAINT "Player_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "Event" (
    "id" TEXT NOT NULL,
    "clubId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "bookingType" "BookingType" NOT NULL,
    "startAt" TIMESTAMP(3) NOT NULL,
    "endAt" TIMESTAMP(3) NOT NULL,
    "courtNumber" TEXT,
    "capacity" INTEGER,
    "status" "EventStatus" NOT NULL DEFAULT 'scheduled',
    "isPrimeTime" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Event_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "Attendance" (
    "id" TEXT NOT NULL,
    "clubId" TEXT NOT NULL,
    "eventId" TEXT NOT NULL,
    "playerId" TEXT NOT NULL,
    "status" "AttendanceStatus" NOT NULL DEFAULT 'present',
    "source" "AttendanceSource" NOT NULL DEFAULT 'booked',
    "checkedInAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Attendance_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "Booking" (
    "id" TEXT NOT NULL,
    "clubId" TEXT NOT NULL,
    "snapshotId" TEXT,
    "playerId" TEXT,
    "eventId" TEXT,
    "bookingType" "BookingType" NOT NULL,
    "programName" TEXT,
    "startAt" TIMESTAMP(3) NOT NULL,
    "endAt" TIMESTAMP(3) NOT NULL,
    "courtNumber" TEXT,
    "price" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "capacity" INTEGER,
    "enrolled" INTEGER,
    "waitlist" INTEGER,
    "status" "BookingStatus" NOT NULL DEFAULT 'open',
    "isPrimeTime" BOOLEAN NOT NULL DEFAULT false,
    "revenueEstimate" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "sourceSystem" TEXT,
    "sourceRowId" TEXT,

    CONSTRAINT "Booking_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "DataSnapshot" (
    "id" TEXT NOT NULL,
    "clubId" TEXT NOT NULL,
    "snapshotType" "SnapshotType" NOT NULL DEFAULT 'weekly',
    "periodStart" TIMESTAMP(3) NOT NULL,
    "periodEnd" TIMESTAMP(3) NOT NULL,
    "source" "SnapshotSource" NOT NULL DEFAULT 'manual',
    "ingestJobId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DataSnapshot_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "ProgramPerformance" (
    "id" TEXT NOT NULL,
    "clubId" TEXT NOT NULL,
    "snapshotId" TEXT NOT NULL,
    "programName" TEXT NOT NULL,
    "programType" TEXT NOT NULL,
    "dayTime" TEXT NOT NULL,
    "capacity" INTEGER NOT NULL,
    "enrolled" INTEGER NOT NULL,
    "status" TEXT NOT NULL,
    "price" DOUBLE PRECISION NOT NULL,
    "isPrimeTime" BOOLEAN NOT NULL,
    "repeatRate" DOUBLE PRECISION NOT NULL,
    "totalBookings" INTEGER NOT NULL,
    "memberPercentage" DOUBLE PRECISION NOT NULL,
    "primePercentage" DOUBLE PRECISION NOT NULL,
    "fillRate" DOUBLE PRECISION NOT NULL,
    "revenueContribution" DOUBLE PRECISION NOT NULL,
    "capacityEfficiency" DOUBLE PRECISION NOT NULL,
    "enrollmentVelocity" DOUBLE PRECISION NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ProgramPerformance_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "ImportJob" (
    "id" TEXT NOT NULL,
    "clubId" TEXT NOT NULL,
    "sourceSystem" TEXT NOT NULL,
    "type" "ImportType" NOT NULL,
    "status" "ImportStatus" NOT NULL DEFAULT 'pending',
    "mode" "ImportMode" NOT NULL DEFAULT 'manual',
    "validationScore" DOUBLE PRECISION,
    "errorCount" INTEGER NOT NULL DEFAULT 0,
    "warningCount" INTEGER NOT NULL DEFAULT 0,
    "processedAt" TIMESTAMP(3),
    "idempotencyKey" TEXT,
    "fileName" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ImportJob_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "RawRow" (
    "id" TEXT NOT NULL,
    "importJobId" TEXT NOT NULL,
    "rowJson" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RawRow_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "ColumnMapping" (
    "id" TEXT NOT NULL,
    "clubId" TEXT NOT NULL,
    "sourceSystem" TEXT NOT NULL,
    "entity" "MappingEntity" NOT NULL,
    "mappingJson" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ColumnMapping_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "PlayerSegmentTag" (
    "id" TEXT NOT NULL,
    "clubId" TEXT NOT NULL,
    "playerId" TEXT NOT NULL,
    "tag" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PlayerSegmentTag_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "PlayerLifecycleProfile" (
    "id" TEXT NOT NULL,
    "clubId" TEXT NOT NULL,
    "playerId" TEXT,
    "anonymousId" TEXT,
    "lifecycleStage" "LifecycleStage" NOT NULL,
    "retentionScore" DOUBLE PRECISION NOT NULL,
    "estimatedLtv" DOUBLE PRECISION NOT NULL,
    "wtpScore" DOUBLE PRECISION NOT NULL,
    "lastTransitionAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PlayerLifecycleProfile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "ClubGoal" (
    "id" TEXT NOT NULL,
    "clubId" TEXT NOT NULL,
    "metricKey" TEXT NOT NULL,
    "baselineValue" DOUBLE PRECISION NOT NULL,
    "targetValue" DOUBLE PRECISION NOT NULL,
    "deadline" TIMESTAMP(3) NOT NULL,
    "description" TEXT,
    "status" "GoalStatus" NOT NULL DEFAULT 'on_track',
    "lastComputedValue" DOUBLE PRECISION,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ClubGoal_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "BenchmarkAggregate" (
    "id" TEXT NOT NULL,
    "clubId" TEXT,
    "scope" "BenchmarkScope" NOT NULL,
    "sportType" "SportType" NOT NULL,
    "metricKey" TEXT NOT NULL,
    "periodStart" TIMESTAMP(3) NOT NULL,
    "periodEnd" TIMESTAMP(3) NOT NULL,
    "sampleSize" INTEGER NOT NULL,
    "aggregateValue" DOUBLE PRECISION NOT NULL,
    "percentilesJson" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BenchmarkAggregate_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "AIInsight" (
    "id" TEXT NOT NULL,
    "clubId" TEXT NOT NULL,
    "snapshotId" TEXT,
    "viewType" "InsightViewType" NOT NULL,
    "severity" "InsightSeverity" NOT NULL,
    "title" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "recommendation" TEXT NOT NULL,
    "confidence" DOUBLE PRECISION NOT NULL,
    "estimatedImpact" DOUBLE PRECISION,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AIInsight_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "AIAnomaly" (
    "id" TEXT NOT NULL,
    "clubId" TEXT NOT NULL,
    "snapshotId" TEXT,
    "metricKey" TEXT NOT NULL,
    "observedValue" DOUBLE PRECISION NOT NULL,
    "expectedRange" TEXT NOT NULL,
    "severity" "InsightSeverity" NOT NULL,
    "probableCausesJson" JSONB,
    "detectedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AIAnomaly_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "ProgramRecommendation" (
    "id" TEXT NOT NULL,
    "clubId" TEXT NOT NULL,
    "snapshotId" TEXT,
    "targetLevel" "RecommendationTargetLevel" NOT NULL,
    "targetId" TEXT,
    "suggestedProgramJson" JSONB NOT NULL,
    "enrollmentLikelihood" DOUBLE PRECISION NOT NULL,
    "projectedRevenueImpact" DOUBLE PRECISION NOT NULL,
    "outreachMessage" TEXT,
    "status" "RecommendationStatus" NOT NULL DEFAULT 'suggested',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ProgramRecommendation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "ProgramCatalog" (
    "id" TEXT NOT NULL,
    "clubId" TEXT NOT NULL,
    "sourceRecommendationId" TEXT,
    "name" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "schedule" TEXT NOT NULL,
    "pricing" DOUBLE PRECISION NOT NULL,
    "capacity" INTEGER NOT NULL,
    "targetSegment" TEXT,
    "rationale" TEXT NOT NULL,
    "source" "ProgramCatalogSource" NOT NULL DEFAULT 'manual',
    "status" "ProgramCatalogStatus" NOT NULL DEFAULT 'draft',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ProgramCatalog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "ReportTemplate" (
    "id" TEXT NOT NULL,
    "clubId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "configJson" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ReportTemplate_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "ScheduledReport" (
    "id" TEXT NOT NULL,
    "clubId" TEXT NOT NULL,
    "templateId" TEXT NOT NULL,
    "recipientsJson" JSONB NOT NULL,
    "frequency" "ReportFrequency" NOT NULL,
    "nextRunAt" TIMESTAMP(3) NOT NULL,
    "lastRunAt" TIMESTAMP(3),
    "status" "ScheduleStatus" NOT NULL DEFAULT 'active',
    "format" "ReportFormat" NOT NULL DEFAULT 'pdf',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ScheduledReport_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "ReportRun" (
    "id" TEXT NOT NULL,
    "clubId" TEXT NOT NULL,
    "templateId" TEXT,
    "scheduledReportId" TEXT,
    "status" "ReportRunStatus" NOT NULL DEFAULT 'queued',
    "format" "ReportFormat" NOT NULL DEFAULT 'pdf',
    "deliveredToJson" JSONB,
    "startedAt" TIMESTAMP(3),
    "finishedAt" TIMESTAMP(3),
    "summary" TEXT,
    "artifactUrl" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ReportRun_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "ModelRefreshJob" (
    "id" TEXT NOT NULL,
    "clubId" TEXT NOT NULL,
    "trigger" "ModelRefreshTrigger" NOT NULL,
    "status" "ModelRefreshStatus" NOT NULL DEFAULT 'queued',
    "startedAt" TIMESTAMP(3),
    "finishedAt" TIMESTAMP(3),
    "summary" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ModelRefreshJob_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "CoachAlert" (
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
CREATE TABLE IF NOT EXISTS "CoachTask" (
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
CREATE TABLE IF NOT EXISTS "ActionExecutionLog" (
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
CREATE TABLE IF NOT EXISTS "OnboardingProgress" (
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
CREATE TABLE IF NOT EXISTS "InteractionEvent" (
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

-- CreateTable
CREATE TABLE IF NOT EXISTS "GeoIntelNearbyClub" (
    "id" TEXT NOT NULL,
    "clubId" TEXT NOT NULL,
    "externalName" TEXT NOT NULL,
    "city" TEXT,
    "country" TEXT,
    "latitude" DOUBLE PRECISION,
    "longitude" DOUBLE PRECISION,
    "distanceKm" DOUBLE PRECISION,
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "GeoIntelNearbyClub_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "CompetitiveProgramDensityIndex" (
    "id" TEXT NOT NULL,
    "clubId" TEXT NOT NULL,
    "programName" TEXT NOT NULL,
    "periodStart" TIMESTAMP(3) NOT NULL,
    "periodEnd" TIMESTAMP(3) NOT NULL,
    "densityScore" DOUBLE PRECISION NOT NULL,
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CompetitiveProgramDensityIndex_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "User_email_key" ON "User"("email");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "User_supabaseId_key" ON "User"("supabaseId");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "User_clubId_key" ON "User"("clubId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "Portfolio_consultantOrgId_idx" ON "Portfolio"("consultantOrgId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "Club_portfolioId_idx" ON "Club"("portfolioId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "Club_sportType_idx" ON "Club"("sportType");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "Player_clubId_createdAt_idx" ON "Player"("clubId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "Player_clubId_email_key" ON "Player"("clubId", "email");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "Event_clubId_startAt_idx" ON "Event"("clubId", "startAt");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "Attendance_clubId_eventId_idx" ON "Attendance"("clubId", "eventId");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "Attendance_eventId_playerId_key" ON "Attendance"("eventId", "playerId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "Booking_clubId_startAt_idx" ON "Booking"("clubId", "startAt");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "Booking_clubId_bookingType_idx" ON "Booking"("clubId", "bookingType");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "Booking_playerId_idx" ON "Booking"("playerId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "Booking_eventId_idx" ON "Booking"("eventId");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "Booking_clubId_sourceRowId_key" ON "Booking"("clubId", "sourceRowId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "DataSnapshot_clubId_periodStart_periodEnd_idx" ON "DataSnapshot"("clubId", "periodStart", "periodEnd");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "DataSnapshot_snapshotType_periodStart_idx" ON "DataSnapshot"("snapshotType", "periodStart");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "DataSnapshot_ingestJobId_idx" ON "DataSnapshot"("ingestJobId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "ProgramPerformance_clubId_programType_idx" ON "ProgramPerformance"("clubId", "programType");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "ProgramPerformance_snapshotId_idx" ON "ProgramPerformance"("snapshotId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "ImportJob_clubId_createdAt_idx" ON "ImportJob"("clubId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "ImportJob_clubId_idempotencyKey_key" ON "ImportJob"("clubId", "idempotencyKey");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "RawRow_importJobId_idx" ON "RawRow"("importJobId");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "ColumnMapping_clubId_sourceSystem_entity_key" ON "ColumnMapping"("clubId", "sourceSystem", "entity");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "PlayerSegmentTag_clubId_tag_idx" ON "PlayerSegmentTag"("clubId", "tag");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "PlayerSegmentTag_playerId_tag_key" ON "PlayerSegmentTag"("playerId", "tag");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "PlayerLifecycleProfile_clubId_lifecycleStage_idx" ON "PlayerLifecycleProfile"("clubId", "lifecycleStage");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "PlayerLifecycleProfile_clubId_playerId_key" ON "PlayerLifecycleProfile"("clubId", "playerId");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "PlayerLifecycleProfile_clubId_anonymousId_key" ON "PlayerLifecycleProfile"("clubId", "anonymousId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "ClubGoal_clubId_metricKey_idx" ON "ClubGoal"("clubId", "metricKey");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "ClubGoal_clubId_status_idx" ON "ClubGoal"("clubId", "status");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "BenchmarkAggregate_scope_sportType_metricKey_periodStart_pe_idx" ON "BenchmarkAggregate"("scope", "sportType", "metricKey", "periodStart", "periodEnd");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "BenchmarkAggregate_clubId_idx" ON "BenchmarkAggregate"("clubId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "AIInsight_clubId_viewType_createdAt_idx" ON "AIInsight"("clubId", "viewType", "createdAt");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "AIAnomaly_clubId_metricKey_detectedAt_idx" ON "AIAnomaly"("clubId", "metricKey", "detectedAt");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "ProgramRecommendation_clubId_status_createdAt_idx" ON "ProgramRecommendation"("clubId", "status", "createdAt");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "ProgramCatalog_clubId_status_idx" ON "ProgramCatalog"("clubId", "status");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "ProgramCatalog_sourceRecommendationId_idx" ON "ProgramCatalog"("sourceRecommendationId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "ReportTemplate_clubId_createdAt_idx" ON "ReportTemplate"("clubId", "createdAt");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "ScheduledReport_clubId_nextRunAt_idx" ON "ScheduledReport"("clubId", "nextRunAt");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "ScheduledReport_templateId_idx" ON "ScheduledReport"("templateId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "ReportRun_clubId_createdAt_idx" ON "ReportRun"("clubId", "createdAt");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "ReportRun_scheduledReportId_idx" ON "ReportRun"("scheduledReportId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "ModelRefreshJob_clubId_createdAt_idx" ON "ModelRefreshJob"("clubId", "createdAt");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "ModelRefreshJob_clubId_status_idx" ON "ModelRefreshJob"("clubId", "status");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "CoachAlert_clubId_status_createdAt_idx" ON "CoachAlert"("clubId", "status", "createdAt");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "CoachAlert_clubId_actionType_relatedEntityId_idx" ON "CoachAlert"("clubId", "actionType", "relatedEntityId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "CoachTask_clubId_status_dueAt_idx" ON "CoachTask"("clubId", "status", "dueAt");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "ActionExecutionLog_clubId_createdAt_idx" ON "ActionExecutionLog"("clubId", "createdAt");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "ActionExecutionLog_clubId_actionType_createdAt_idx" ON "ActionExecutionLog"("clubId", "actionType", "createdAt");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "OnboardingProgress_clubId_role_idx" ON "OnboardingProgress"("clubId", "role");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "OnboardingProgress_clubId_userId_role_key" ON "OnboardingProgress"("clubId", "userId", "role");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "InteractionEvent_clubId_eventName_occurredAt_idx" ON "InteractionEvent"("clubId", "eventName", "occurredAt");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "CompetitiveProgramDensityIndex_clubId_programName_idx" ON "CompetitiveProgramDensityIndex"("clubId", "programName");

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "Club" ADD CONSTRAINT "Club_portfolioId_fkey" FOREIGN KEY ("portfolioId") REFERENCES "Portfolio"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "Player" ADD CONSTRAINT "Player_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "Club"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "Event" ADD CONSTRAINT "Event_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "Club"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "Attendance" ADD CONSTRAINT "Attendance_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "Club"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "Attendance" ADD CONSTRAINT "Attendance_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "Attendance" ADD CONSTRAINT "Attendance_playerId_fkey" FOREIGN KEY ("playerId") REFERENCES "Player"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "Booking" ADD CONSTRAINT "Booking_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "Club"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "Booking" ADD CONSTRAINT "Booking_snapshotId_fkey" FOREIGN KEY ("snapshotId") REFERENCES "DataSnapshot"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "Booking" ADD CONSTRAINT "Booking_playerId_fkey" FOREIGN KEY ("playerId") REFERENCES "Player"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "Booking" ADD CONSTRAINT "Booking_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "DataSnapshot" ADD CONSTRAINT "DataSnapshot_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "Club"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "DataSnapshot" ADD CONSTRAINT "DataSnapshot_ingestJobId_fkey" FOREIGN KEY ("ingestJobId") REFERENCES "ImportJob"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "ProgramPerformance" ADD CONSTRAINT "ProgramPerformance_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "Club"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "ProgramPerformance" ADD CONSTRAINT "ProgramPerformance_snapshotId_fkey" FOREIGN KEY ("snapshotId") REFERENCES "DataSnapshot"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "ImportJob" ADD CONSTRAINT "ImportJob_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "Club"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "RawRow" ADD CONSTRAINT "RawRow_importJobId_fkey" FOREIGN KEY ("importJobId") REFERENCES "ImportJob"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "ColumnMapping" ADD CONSTRAINT "ColumnMapping_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "Club"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "PlayerSegmentTag" ADD CONSTRAINT "PlayerSegmentTag_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "Club"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "PlayerSegmentTag" ADD CONSTRAINT "PlayerSegmentTag_playerId_fkey" FOREIGN KEY ("playerId") REFERENCES "Player"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "PlayerLifecycleProfile" ADD CONSTRAINT "PlayerLifecycleProfile_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "Club"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "PlayerLifecycleProfile" ADD CONSTRAINT "PlayerLifecycleProfile_playerId_fkey" FOREIGN KEY ("playerId") REFERENCES "Player"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "ClubGoal" ADD CONSTRAINT "ClubGoal_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "Club"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "BenchmarkAggregate" ADD CONSTRAINT "BenchmarkAggregate_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "Club"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "AIInsight" ADD CONSTRAINT "AIInsight_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "Club"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "AIInsight" ADD CONSTRAINT "AIInsight_snapshotId_fkey" FOREIGN KEY ("snapshotId") REFERENCES "DataSnapshot"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "AIAnomaly" ADD CONSTRAINT "AIAnomaly_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "Club"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "AIAnomaly" ADD CONSTRAINT "AIAnomaly_snapshotId_fkey" FOREIGN KEY ("snapshotId") REFERENCES "DataSnapshot"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "ProgramRecommendation" ADD CONSTRAINT "ProgramRecommendation_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "Club"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "ProgramRecommendation" ADD CONSTRAINT "ProgramRecommendation_snapshotId_fkey" FOREIGN KEY ("snapshotId") REFERENCES "DataSnapshot"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "ProgramCatalog" ADD CONSTRAINT "ProgramCatalog_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "Club"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "ProgramCatalog" ADD CONSTRAINT "ProgramCatalog_sourceRecommendationId_fkey" FOREIGN KEY ("sourceRecommendationId") REFERENCES "ProgramRecommendation"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "ReportTemplate" ADD CONSTRAINT "ReportTemplate_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "Club"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "ScheduledReport" ADD CONSTRAINT "ScheduledReport_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "Club"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "ScheduledReport" ADD CONSTRAINT "ScheduledReport_templateId_fkey" FOREIGN KEY ("templateId") REFERENCES "ReportTemplate"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "ReportRun" ADD CONSTRAINT "ReportRun_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "Club"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "ReportRun" ADD CONSTRAINT "ReportRun_templateId_fkey" FOREIGN KEY ("templateId") REFERENCES "ReportTemplate"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "ReportRun" ADD CONSTRAINT "ReportRun_scheduledReportId_fkey" FOREIGN KEY ("scheduledReportId") REFERENCES "ScheduledReport"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "ModelRefreshJob" ADD CONSTRAINT "ModelRefreshJob_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "Club"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "CoachAlert" ADD CONSTRAINT "CoachAlert_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "Club"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "CoachTask" ADD CONSTRAINT "CoachTask_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "Club"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "ActionExecutionLog" ADD CONSTRAINT "ActionExecutionLog_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "Club"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "OnboardingProgress" ADD CONSTRAINT "OnboardingProgress_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "Club"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "InteractionEvent" ADD CONSTRAINT "InteractionEvent_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "Club"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "GeoIntelNearbyClub" ADD CONSTRAINT "GeoIntelNearbyClub_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "Club"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "CompetitiveProgramDensityIndex" ADD CONSTRAINT "CompetitiveProgramDensityIndex_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "Club"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN null;
END $$;

