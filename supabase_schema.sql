-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('admin', 'club_manager', 'analyst');

-- CreateEnum
CREATE TYPE "MemberStatus" AS ENUM ('member', 'non_member', 'dropin');

-- CreateEnum
CREATE TYPE "BookingType" AS ENUM ('open_play', 'league', 'lesson', 'clinic', 'private_lesson', 'tournament', 'court_rental', 'membership');

-- CreateEnum
CREATE TYPE "BookingStatus" AS ENUM ('open', 'sold_out', 'waitlist', 'completed', 'cancelled');

-- CreateEnum
CREATE TYPE "ImportType" AS ENUM ('players', 'bookings', 'mixed');

-- CreateEnum
CREATE TYPE "ImportStatus" AS ENUM ('pending', 'processing', 'completed', 'failed');

-- CreateEnum
CREATE TYPE "MappingEntity" AS ENUM ('players', 'bookings', 'mixed');

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "role" "UserRole" NOT NULL DEFAULT 'admin',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Club" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "city" TEXT NOT NULL,
    "country" TEXT NOT NULL,
    "timezone" TEXT NOT NULL,
    "totalCourts" INTEGER NOT NULL,
    "latitude" DOUBLE PRECISION,
    "longitude" DOUBLE PRECISION,
    "primeHoursDefinitionJson" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Club_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Player" (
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
CREATE TABLE "Booking" (
    "id" TEXT NOT NULL,
    "clubId" TEXT NOT NULL,
    "snapshotId" TEXT,
    "playerId" TEXT,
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
CREATE TABLE "DataSnapshot" (
    "id" TEXT NOT NULL,
    "clubId" TEXT NOT NULL,
    "periodStart" TIMESTAMP(3) NOT NULL,
    "periodEnd" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DataSnapshot_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ImportJob" (
    "id" TEXT NOT NULL,
    "clubId" TEXT NOT NULL,
    "sourceSystem" TEXT NOT NULL,
    "type" "ImportType" NOT NULL,
    "status" "ImportStatus" NOT NULL DEFAULT 'pending',
    "fileName" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ImportJob_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RawRow" (
    "id" TEXT NOT NULL,
    "importJobId" TEXT NOT NULL,
    "rowJson" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RawRow_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ColumnMapping" (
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
CREATE TABLE "PlayerSegmentTag" (
    "id" TEXT NOT NULL,
    "clubId" TEXT NOT NULL,
    "playerId" TEXT NOT NULL,
    "tag" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PlayerSegmentTag_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GeoIntelNearbyClub" (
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
CREATE TABLE "CompetitiveProgramDensityIndex" (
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
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE INDEX "Player_clubId_createdAt_idx" ON "Player"("clubId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "Player_clubId_email_key" ON "Player"("clubId", "email");

-- CreateIndex
CREATE INDEX "Booking_clubId_startAt_idx" ON "Booking"("clubId", "startAt");

-- CreateIndex
CREATE INDEX "Booking_clubId_bookingType_idx" ON "Booking"("clubId", "bookingType");

-- CreateIndex
CREATE INDEX "Booking_playerId_idx" ON "Booking"("playerId");

-- CreateIndex
CREATE UNIQUE INDEX "Booking_clubId_sourceRowId_key" ON "Booking"("clubId", "sourceRowId");

-- CreateIndex
CREATE INDEX "DataSnapshot_clubId_periodStart_periodEnd_idx" ON "DataSnapshot"("clubId", "periodStart", "periodEnd");

-- CreateIndex
CREATE INDEX "ImportJob_clubId_createdAt_idx" ON "ImportJob"("clubId", "createdAt");

-- CreateIndex
CREATE INDEX "RawRow_importJobId_idx" ON "RawRow"("importJobId");

-- CreateIndex
CREATE UNIQUE INDEX "ColumnMapping_clubId_sourceSystem_entity_key" ON "ColumnMapping"("clubId", "sourceSystem", "entity");

-- CreateIndex
CREATE INDEX "PlayerSegmentTag_clubId_tag_idx" ON "PlayerSegmentTag"("clubId", "tag");

-- CreateIndex
CREATE UNIQUE INDEX "PlayerSegmentTag_playerId_tag_key" ON "PlayerSegmentTag"("playerId", "tag");

-- CreateIndex
CREATE INDEX "CompetitiveProgramDensityIndex_clubId_programName_idx" ON "CompetitiveProgramDensityIndex"("clubId", "programName");

-- AddForeignKey
ALTER TABLE "Player" ADD CONSTRAINT "Player_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "Club"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Booking" ADD CONSTRAINT "Booking_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "Club"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Booking" ADD CONSTRAINT "Booking_snapshotId_fkey" FOREIGN KEY ("snapshotId") REFERENCES "DataSnapshot"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Booking" ADD CONSTRAINT "Booking_playerId_fkey" FOREIGN KEY ("playerId") REFERENCES "Player"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DataSnapshot" ADD CONSTRAINT "DataSnapshot_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "Club"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ImportJob" ADD CONSTRAINT "ImportJob_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "Club"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RawRow" ADD CONSTRAINT "RawRow_importJobId_fkey" FOREIGN KEY ("importJobId") REFERENCES "ImportJob"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ColumnMapping" ADD CONSTRAINT "ColumnMapping_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "Club"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PlayerSegmentTag" ADD CONSTRAINT "PlayerSegmentTag_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "Club"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PlayerSegmentTag" ADD CONSTRAINT "PlayerSegmentTag_playerId_fkey" FOREIGN KEY ("playerId") REFERENCES "Player"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GeoIntelNearbyClub" ADD CONSTRAINT "GeoIntelNearbyClub_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "Club"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompetitiveProgramDensityIndex" ADD CONSTRAINT "CompetitiveProgramDensityIndex_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "Club"("id") ON DELETE CASCADE ON UPDATE CASCADE;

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
-- CreateEnum
CREATE TYPE "SubscriptionStatus" AS ENUM ('trial', 'active', 'expired', 'cancelled');

-- CreateEnum
CREATE TYPE "SubscriptionTier" AS ENUM ('starter', 'professional', 'enterprise');

-- AlterTable "User" — add Supabase linkage
ALTER TABLE "User"
  ADD COLUMN "supabaseId" TEXT,
  ADD COLUMN "clubId"     TEXT;

CREATE UNIQUE INDEX "User_supabaseId_key" ON "User"("supabaseId");
CREATE UNIQUE INDEX "User_clubId_key"     ON "User"("clubId");

-- AlterTable "Club" — add trial + subscription fields
ALTER TABLE "Club"
  ADD COLUMN "trialStartedAt"     TIMESTAMP(3),
  ADD COLUMN "trialEndsAt"        TIMESTAMP(3),
  ADD COLUMN "subscriptionStatus" "SubscriptionStatus" NOT NULL DEFAULT 'trial',
  ADD COLUMN "subscriptionTier"   "SubscriptionTier"   NOT NULL DEFAULT 'starter';
