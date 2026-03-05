-- CreateEnum
CREATE TYPE "SportType" AS ENUM ('pickleball', 'padel');

-- CreateEnum
CREATE TYPE "EventStatus" AS ENUM ('scheduled', 'completed', 'cancelled');

-- CreateEnum
CREATE TYPE "AttendanceStatus" AS ENUM ('present', 'absent', 'late', 'left_early');

-- CreateEnum
CREATE TYPE "AttendanceSource" AS ENUM ('booked', 'walk_in');

-- CreateEnum
CREATE TYPE "ImportMode" AS ENUM ('manual', 'api', 'email');

-- CreateEnum
CREATE TYPE "SnapshotType" AS ENUM ('weekly', 'monthly');

-- CreateEnum
CREATE TYPE "SnapshotSource" AS ENUM ('manual', 'api', 'email');

-- CreateEnum
CREATE TYPE "GoalStatus" AS ENUM ('on_track', 'at_risk', 'off_track');

-- CreateEnum
CREATE TYPE "LifecycleStage" AS ENUM ('new', 'active', 'at_risk', 'churned', 'high_value', 'price_sensitive');

-- CreateEnum
CREATE TYPE "BenchmarkScope" AS ENUM ('portfolio', 'industry');

-- CreateEnum
CREATE TYPE "InsightViewType" AS ENUM ('health', 'programming', 'pricing', 'retention');

-- CreateEnum
CREATE TYPE "InsightSeverity" AS ENUM ('low', 'medium', 'high', 'critical');

-- CreateEnum
CREATE TYPE "RecommendationTargetLevel" AS ENUM ('player', 'club');

-- CreateEnum
CREATE TYPE "RecommendationStatus" AS ENUM ('suggested', 'accepted', 'rejected', 'draft_created');

-- CreateEnum
CREATE TYPE "ProgramCatalogSource" AS ENUM ('manual', 'ai');

-- CreateEnum
CREATE TYPE "ProgramCatalogStatus" AS ENUM ('draft', 'approved', 'active', 'archived');

-- CreateEnum
CREATE TYPE "ReportFrequency" AS ENUM ('weekly', 'monthly');

-- CreateEnum
CREATE TYPE "ScheduleStatus" AS ENUM ('active', 'paused', 'disabled');

-- CreateEnum
CREATE TYPE "ReportFormat" AS ENUM ('pdf', 'csv', 'json');

-- CreateEnum
CREATE TYPE "ReportRunStatus" AS ENUM ('queued', 'running', 'completed', 'failed');

-- CreateEnum
CREATE TYPE "ModelRefreshTrigger" AS ENUM ('new_data', 'manual');

-- CreateEnum
CREATE TYPE "ModelRefreshStatus" AS ENUM ('queued', 'running', 'completed', 'failed');

-- CreateTable
CREATE TABLE "Portfolio" (
    "id" TEXT NOT NULL,
    "consultantOrgId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Portfolio_pkey" PRIMARY KEY ("id")
);

-- AlterTable
ALTER TABLE "Club"
ADD COLUMN "portfolioId" TEXT,
ADD COLUMN "sportType" "SportType" NOT NULL DEFAULT 'pickleball',
ADD COLUMN "primeHourDefinition" TEXT,
ADD COLUMN "pricingPrime" DOUBLE PRECISION,
ADD COLUMN "pricingOffPeak" DOUBLE PRECISION,
ADD COLUMN "benchmarkOptIn" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "active" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN "deletedAt" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "Event" (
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
CREATE TABLE "Attendance" (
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

-- AlterTable
ALTER TABLE "Booking" ADD COLUMN "eventId" TEXT;

-- AlterTable
ALTER TABLE "DataSnapshot"
ADD COLUMN "snapshotType" "SnapshotType" NOT NULL DEFAULT 'weekly',
ADD COLUMN "source" "SnapshotSource" NOT NULL DEFAULT 'manual',
ADD COLUMN "ingestJobId" TEXT;

-- AlterTable
ALTER TABLE "ImportJob"
ADD COLUMN "mode" "ImportMode" NOT NULL DEFAULT 'manual',
ADD COLUMN "validationScore" DOUBLE PRECISION,
ADD COLUMN "errorCount" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN "warningCount" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN "processedAt" TIMESTAMP(3),
ADD COLUMN "idempotencyKey" TEXT;

-- CreateTable
CREATE TABLE "ProgramPerformance" (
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
CREATE TABLE "ClubGoal" (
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
CREATE TABLE "PlayerLifecycleProfile" (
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
CREATE TABLE "BenchmarkAggregate" (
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
CREATE TABLE "AIInsight" (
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
CREATE TABLE "AIAnomaly" (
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
CREATE TABLE "ProgramRecommendation" (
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
CREATE TABLE "ProgramCatalog" (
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
CREATE TABLE "ReportTemplate" (
    "id" TEXT NOT NULL,
    "clubId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "configJson" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ReportTemplate_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ScheduledReport" (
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
CREATE TABLE "ReportRun" (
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
CREATE TABLE "ModelRefreshJob" (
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

-- CreateIndex
CREATE INDEX "Portfolio_consultantOrgId_idx" ON "Portfolio"("consultantOrgId");

-- CreateIndex
CREATE INDEX "Club_portfolioId_idx" ON "Club"("portfolioId");

-- CreateIndex
CREATE INDEX "Club_sportType_idx" ON "Club"("sportType");

-- CreateIndex
CREATE INDEX "Event_clubId_startAt_idx" ON "Event"("clubId", "startAt");

-- CreateIndex
CREATE UNIQUE INDEX "Attendance_eventId_playerId_key" ON "Attendance"("eventId", "playerId");

-- CreateIndex
CREATE INDEX "Attendance_clubId_eventId_idx" ON "Attendance"("clubId", "eventId");

-- CreateIndex
CREATE INDEX "Booking_eventId_idx" ON "Booking"("eventId");

-- CreateIndex
CREATE INDEX "DataSnapshot_snapshotType_periodStart_idx" ON "DataSnapshot"("snapshotType", "periodStart");

-- CreateIndex
CREATE INDEX "DataSnapshot_ingestJobId_idx" ON "DataSnapshot"("ingestJobId");

-- CreateIndex
CREATE UNIQUE INDEX "ImportJob_clubId_idempotencyKey_key" ON "ImportJob"("clubId", "idempotencyKey");

-- CreateIndex
CREATE INDEX "ProgramPerformance_clubId_programType_idx" ON "ProgramPerformance"("clubId", "programType");

-- CreateIndex
CREATE INDEX "ProgramPerformance_snapshotId_idx" ON "ProgramPerformance"("snapshotId");

-- CreateIndex
CREATE INDEX "ClubGoal_clubId_metricKey_idx" ON "ClubGoal"("clubId", "metricKey");

-- CreateIndex
CREATE INDEX "ClubGoal_clubId_status_idx" ON "ClubGoal"("clubId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "PlayerLifecycleProfile_clubId_playerId_key" ON "PlayerLifecycleProfile"("clubId", "playerId");

-- CreateIndex
CREATE UNIQUE INDEX "PlayerLifecycleProfile_clubId_anonymousId_key" ON "PlayerLifecycleProfile"("clubId", "anonymousId");

-- CreateIndex
CREATE INDEX "PlayerLifecycleProfile_clubId_lifecycleStage_idx" ON "PlayerLifecycleProfile"("clubId", "lifecycleStage");

-- CreateIndex
CREATE INDEX "BenchmarkAggregate_scope_sportType_metricKey_periodStart_periodEnd_idx" ON "BenchmarkAggregate"("scope", "sportType", "metricKey", "periodStart", "periodEnd");

-- CreateIndex
CREATE INDEX "BenchmarkAggregate_clubId_idx" ON "BenchmarkAggregate"("clubId");

-- CreateIndex
CREATE INDEX "AIInsight_clubId_viewType_createdAt_idx" ON "AIInsight"("clubId", "viewType", "createdAt");

-- CreateIndex
CREATE INDEX "AIAnomaly_clubId_metricKey_detectedAt_idx" ON "AIAnomaly"("clubId", "metricKey", "detectedAt");

-- CreateIndex
CREATE INDEX "ProgramRecommendation_clubId_status_createdAt_idx" ON "ProgramRecommendation"("clubId", "status", "createdAt");

-- CreateIndex
CREATE INDEX "ProgramCatalog_clubId_status_idx" ON "ProgramCatalog"("clubId", "status");

-- CreateIndex
CREATE INDEX "ProgramCatalog_sourceRecommendationId_idx" ON "ProgramCatalog"("sourceRecommendationId");

-- CreateIndex
CREATE INDEX "ReportTemplate_clubId_createdAt_idx" ON "ReportTemplate"("clubId", "createdAt");

-- CreateIndex
CREATE INDEX "ScheduledReport_clubId_nextRunAt_idx" ON "ScheduledReport"("clubId", "nextRunAt");

-- CreateIndex
CREATE INDEX "ScheduledReport_templateId_idx" ON "ScheduledReport"("templateId");

-- CreateIndex
CREATE INDEX "ReportRun_clubId_createdAt_idx" ON "ReportRun"("clubId", "createdAt");

-- CreateIndex
CREATE INDEX "ReportRun_scheduledReportId_idx" ON "ReportRun"("scheduledReportId");

-- CreateIndex
CREATE INDEX "ModelRefreshJob_clubId_createdAt_idx" ON "ModelRefreshJob"("clubId", "createdAt");

-- CreateIndex
CREATE INDEX "ModelRefreshJob_clubId_status_idx" ON "ModelRefreshJob"("clubId", "status");

-- AddForeignKey
ALTER TABLE "Club" ADD CONSTRAINT "Club_portfolioId_fkey" FOREIGN KEY ("portfolioId") REFERENCES "Portfolio"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Event" ADD CONSTRAINT "Event_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "Club"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Attendance" ADD CONSTRAINT "Attendance_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "Club"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Attendance" ADD CONSTRAINT "Attendance_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Attendance" ADD CONSTRAINT "Attendance_playerId_fkey" FOREIGN KEY ("playerId") REFERENCES "Player"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Booking" ADD CONSTRAINT "Booking_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DataSnapshot" ADD CONSTRAINT "DataSnapshot_ingestJobId_fkey" FOREIGN KEY ("ingestJobId") REFERENCES "ImportJob"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProgramPerformance" ADD CONSTRAINT "ProgramPerformance_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "Club"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProgramPerformance" ADD CONSTRAINT "ProgramPerformance_snapshotId_fkey" FOREIGN KEY ("snapshotId") REFERENCES "DataSnapshot"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ClubGoal" ADD CONSTRAINT "ClubGoal_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "Club"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PlayerLifecycleProfile" ADD CONSTRAINT "PlayerLifecycleProfile_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "Club"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PlayerLifecycleProfile" ADD CONSTRAINT "PlayerLifecycleProfile_playerId_fkey" FOREIGN KEY ("playerId") REFERENCES "Player"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BenchmarkAggregate" ADD CONSTRAINT "BenchmarkAggregate_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "Club"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AIInsight" ADD CONSTRAINT "AIInsight_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "Club"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AIInsight" ADD CONSTRAINT "AIInsight_snapshotId_fkey" FOREIGN KEY ("snapshotId") REFERENCES "DataSnapshot"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AIAnomaly" ADD CONSTRAINT "AIAnomaly_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "Club"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AIAnomaly" ADD CONSTRAINT "AIAnomaly_snapshotId_fkey" FOREIGN KEY ("snapshotId") REFERENCES "DataSnapshot"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProgramRecommendation" ADD CONSTRAINT "ProgramRecommendation_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "Club"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProgramRecommendation" ADD CONSTRAINT "ProgramRecommendation_snapshotId_fkey" FOREIGN KEY ("snapshotId") REFERENCES "DataSnapshot"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProgramCatalog" ADD CONSTRAINT "ProgramCatalog_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "Club"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProgramCatalog" ADD CONSTRAINT "ProgramCatalog_sourceRecommendationId_fkey" FOREIGN KEY ("sourceRecommendationId") REFERENCES "ProgramRecommendation"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReportTemplate" ADD CONSTRAINT "ReportTemplate_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "Club"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ScheduledReport" ADD CONSTRAINT "ScheduledReport_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "Club"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ScheduledReport" ADD CONSTRAINT "ScheduledReport_templateId_fkey" FOREIGN KEY ("templateId") REFERENCES "ReportTemplate"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReportRun" ADD CONSTRAINT "ReportRun_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "Club"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReportRun" ADD CONSTRAINT "ReportRun_templateId_fkey" FOREIGN KEY ("templateId") REFERENCES "ReportTemplate"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReportRun" ADD CONSTRAINT "ReportRun_scheduledReportId_fkey" FOREIGN KEY ("scheduledReportId") REFERENCES "ScheduledReport"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ModelRefreshJob" ADD CONSTRAINT "ModelRefreshJob_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "Club"("id") ON DELETE CASCADE ON UPDATE CASCADE;
