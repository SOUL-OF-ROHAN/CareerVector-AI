# System & Database Architecture — CareerVector AI

## 1. Architectural Overview

CareerVector AI is designed around a unified **Career Intelligence Engine** where five specialized engines read and write a single normalized student state:

```
┌─────────────────────────────────────────────────────────────────────┐
│                     Next.js 16 App Router (UI)                      │
│  17 Responsive Routes · Tailwind CSS · Recharts · React Hook Form   │
└───────────────────────────────┬─────────────────────────────────────┘
                                │ HTTPS / Cookie Session
┌───────────────────────────────▼─────────────────────────────────────┐
│               Server-Side Route Handlers (/api/*)                   │
│  Zod Request Validation · Auth Guard · Ownership Checks · Rate Limit│
└───────────┬───────────────────────────────┬─────────────────────────┘
            │                               │
┌───────────▼──────────────┐    ┌───────────▼─────────────────────────┐
│  5 Intelligence Engines  │    │      7 Server-Side AI Services       │
│  A. Career DNA           │◄──►│  Gemini Live API (Structured JSON)   │
│  B. Career Match         │    │  + Zod Output Validation & Retries   │
│  C. Skill Gap Analysis   │    │  + Honest Deterministic Fallback     │
│  D. Adaptive Roadmap     │    └─────────────────────────────────────┘
│  E. Proof & Readiness    │
└───────────┬──────────────┘
            │
┌───────────▼─────────────────────────────────────────────────────────┐
│               Dual-Mode Persistence & Auth Repository               │
│  Production: Supabase PostgreSQL + 25-Table RLS + Supabase Storage  │
│  Local/Zero-Config: Node SQLite Mirror (.data/careervector.db)      │
│  with Scrypt Hashing & HMAC-SHA256 Signed HTTP-Only Session Cookies │
└─────────────────────────────────────────────────────────────────────┘
```

## 2. Five Connected Intelligence Systems

1. **Career DNA Engine (`src/lib/engines/career-dna.ts`)**: Computes capability domain radar signals, verified-vs-claimed skill ratio, academic anchor, learning modality profile, and next strategic pivot.
2. **Career Match Engine (`src/lib/engines/career-match.ts`)**: Evaluates student profile against 15 curated career roles via an explicit weighted breakdown (`30%` interest alignment + `25%` skill overlap + `25%` proficiency readiness + `10%` project relevance + `10%` academic/experience fit). Includes the **Career What-If Simulator** (`compareCareersWhatIf`).
3. **Skill Gap Intelligence Engine (`src/lib/engines/skill-gap.ts`)**: Separates self-reported levels from assessment-verified proof, identifies strong/improving/critical missing skills, resolves prerequisite dependencies (`difficultyOrder` + `prerequisiteSkillIds`), and outputs priority learning order and hour estimates.
4. **Adaptive Learning Roadmap Engine (`src/lib/engines/roadmap.ts`)**: Generates week-by-week and phase-by-phase study plans constrained by `weeklyHours` and `targetTimelineWeeks`, with practical exercises, traceable documentation links, revision sessions, project milestones, and explicit adaptation changelog entries when recalculated.
5. **Proof-of-Skill & Readiness Engine (`src/lib/engines/readiness.ts`)**: Aggregates skill coverage (`30%`), assessment accuracy (`25%`), project milestone completion (`20%`), evidence quality (`15%`), and roadmap completion (`10%`) into configurable weighted `readiness_snapshots`. Also powers the daily **Smart Next Action** engine.

## 3. AI Engineering & Provider Abstraction

- **Primary Provider (`src/lib/ai/provider.ts`)**: Server-side REST integration with Google Gemini API (`GEMINI_API_KEY`, default `gemini-2.5-flash`) configured with `responseMimeType: "application/json"`, `AbortSignal.timeout(18000)`, bounded exponential retries, per-user rate limiting, and runtime **Zod schema validation**.
- **Seven Dedicated Services (`src/lib/ai/services.ts`)**:
  1. `CareerRecommendationService`
  2. `SkillAssessmentService`
  3. `SkillGapAnalysisService`
  4. `RoadmapGenerationService`
  5. `ProjectRecommendationService`
  6. `CareerMentorService`
  7. `WeeklyReviewService`
- **Zero Fabrication & Honest Fallback**: When `GEMINI_API_KEY` is unavailable or `AI_PROVIDER=demo`, every service switches cleanly to `demo-deterministic` mode grounded strictly in the student's saved records and curated catalog, and displays `Demo Mode · Deterministic AI` badges across the UI.

## 4. Database Architecture (25 Tables + RLS)

See `supabase/migrations/202611290001_initial_schema.sql` and `supabase/seed.sql`:
- **Public Read-Only Catalogues**: `skills`, `career_roles`, `career_skills`, `assessments`, `assessment_questions`, `learning_resources`, `projects`, `project_milestones`.
- **Private Student-Owned Tables (`auth.uid() = user_id` RLS)**: `profiles`, `education`, `student_skills`, `career_interests`, `career_matches`, `assessment_attempts`, `assessment_answers`, `skill_gap_analyses`, `roadmaps`, `roadmap_phases`, `roadmap_tasks`, `student_projects`, `portfolio_evidence`, `readiness_snapshots`, `ai_conversations`, `ai_messages`, `weekly_reviews`.
- **Storage Isolation**: Private `portfolio-evidence` bucket scoped to `${auth.uid()}/...` paths.

## 5. Multi-Tenant Security Model

- All API endpoints extract the identity from signed HTTP-only cookies or Supabase SSR JWTs via `requireApiUser()`. Client-supplied `userId` values are never trusted.
- Every resource mutation (`updateRoadmapTaskStatus`, `deletePortfolioEvidence`, `getAttemptWithAnswers`, `getAiMessages`) performs server-side ownership assertions (`403 Forbidden` on cross-student access) reinforced by PostgreSQL RLS in Supabase.
