# Courteligence Expansion Release

Courteligence is now a multi-club sports-tech intelligence platform for pickleball and padel consultants, with full backend production scaffolding and expanded UI operations surfaces.

## Stack

- Next.js App Router + TypeScript
- Postgres + Prisma
- Zod validation
- Tailwind + Recharts

## Local Run

1. Install dependencies:

```bash
pnpm install
```

2. Set environment:

```bash
cp .env.example .env.local
# set DATABASE_URL to your local Postgres
```

3. Generate Prisma client and run migrations:

```bash
pnpm prisma:generate
pnpm prisma:migrate
```

4. Start app:

```bash
pnpm dev
```

## Core Release Additions

### Data + Domain

- Extended Prisma model for:
  - `Portfolio`, `Club` sport/pricing/benchmark controls
  - `DataSnapshot` weekly/monthly + source + ingest linkage
  - `ProgramPerformance`
  - `ClubGoal`
  - `PlayerLifecycleProfile`
  - `BenchmarkAggregate`
  - `AIInsight`, `AIAnomaly`, `ProgramRecommendation`
  - `ProgramCatalog` (draft/approved/active workflow)
  - `ReportTemplate`, `ScheduledReport`, `ReportRun`
  - `ModelRefreshJob`
  - `Event`, `Attendance`

- Added migration:
  - `prisma/migrations/20260302170000_expansion_release/migration.sql`

### Backend Intelligence Services

- Shared orchestration in `lib/server/expansion.ts`:
  - manual program CSV ingestion + validation
  - connector/email ingestion framework hooks
  - health/programming/pricing/retention intelligence calculators
  - goals recomputation and status tracking
  - lifecycle stage segmentation (new/active/at_risk/churned/high_value/price_sensitive)
  - portfolio and industry benchmark recomputation (industry gated by opt-in + cohort)
  - AI insight/anomaly/recommendation generation (heuristic/statistical v1)
  - recommendation accept -> program draft creation
  - scheduled report run materialization
  - model refresh job lifecycle orchestration

### New API Surfaces

Implemented routes include:

- Portfolio
  - `GET/POST /api/portfolio/clubs`
  - `DELETE /api/portfolio/clubs/:clubId`
  - `GET /api/portfolio/compare`

- Ingestion
  - `POST /api/clubs/:clubId/imports/manual`
  - `POST /api/clubs/:clubId/imports/connectors/:provider/sync`
  - `POST /api/clubs/:clubId/imports/email/fetch`
  - `GET /api/clubs/:clubId/imports/:jobId`

- Intelligence
  - `GET /api/clubs/:clubId/intelligence/health`
  - `GET /api/clubs/:clubId/intelligence/programming`
  - `GET /api/clubs/:clubId/intelligence/pricing`
  - `GET /api/clubs/:clubId/intelligence/retention`

- Benchmarks
  - `GET /api/clubs/:clubId/benchmarks/portfolio`
  - `GET /api/clubs/:clubId/benchmarks/industry`

- Goals
  - `GET/POST /api/clubs/:clubId/goals`
  - `PATCH/DELETE /api/clubs/:clubId/goals/:goalId`

- Lifecycle
  - `GET /api/clubs/:clubId/lifecycle/summary`
  - `GET /api/clubs/:clubId/lifecycle/players/:playerId`

- AI
  - `GET /api/clubs/:clubId/ai/insights`
  - `GET /api/clubs/:clubId/ai/anomalies`
  - `GET /api/clubs/:clubId/ai/recommendations`
  - `POST /api/clubs/:clubId/ai/recommendations/:recommendationId/accept`

- Program catalog
  - `GET /api/clubs/:clubId/programs`
  - `POST /api/clubs/:clubId/programs/:programId/approve`
  - `POST /api/clubs/:clubId/programs/:programId/activate`

- Reporting
  - `GET/POST /api/clubs/:clubId/reports/templates`
  - `POST /api/clubs/:clubId/reports/schedules`
  - `GET /api/clubs/:clubId/reports/runs`

- Model refresh
  - `POST /api/clubs/:clubId/models/refresh`
  - `GET /api/clubs/:clubId/models/status`

## UI Routes Added

- `/portfolio` (compare matrix + club delete flow)
- `/clubs/[id]/intelligence`
- `/clubs/[id]/goals`
- `/clubs/[id]/lifecycle`
- `/clubs/[id]/benchmarks`
- `/clubs/[id]/ai`
- `/clubs/[id]/programs`
- `/clubs/[id]/reports`
- `/clubs/[id]/models`

Existing dashboard/players/bookings/events/imports routes remain intact.

## Tests

Current test suite covers:

- normalization mapping
- booking type enum mapping
- player auto-creation
- revenue calculations
- program import validation
- goal status logic
- snapshot/sport helper mapping

Run all checks:

```bash
pnpm lint
pnpm test -- --runInBand
pnpm build
```
