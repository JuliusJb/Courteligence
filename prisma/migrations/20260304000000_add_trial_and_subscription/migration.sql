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
