# CareerVector AI — Career Intelligence & Development Platform

> **UnsaidTalks.com Hackathon Submission (29 November 2026)** · Transform career confusion into an explainable, adaptive, evidence-backed technology career journey.

## 1. Product Introduction

**CareerVector AI** is an end-to-end **Career Intelligence Engine** built for university students and early-career technologists. Instead of offering disconnected quizzes or generic AI chat responses, CareerVector unifies five connected systems around a single student profile so every student can clearly answer:

1. **Where do I currently stand?** (Career DNA Engine)
2. **Which career paths match my interests and abilities?** (Career Match Engine + What-If Simulator)
3. **What skills am I missing?** (Skill Gap Intelligence Engine)
4. **What should I learn next?** (Adaptive Learning Roadmap Engine)
5. **Which projects should I build?** (Gap-Aligned Project Recommendation Engine)
6. **How close am I to becoming industry-ready?** (Proof-of-Skill Portfolio & Career Readiness Engine)

## 2. Problem Statement

Students frequently rely on fragmented tutorials, static roadmaps, and unstructured advice without knowing whether their effort translates into real career readiness. Existing tools conflate unverified self-ratings with demonstrated skill and fail to adapt when students fall behind or pivot tracks.

## 3. Our Solution

CareerVector AI integrates five shared-state engines:

- **A. Career DNA Engine**: Aggregates academics, self-reported skills + provenance (`Coursework`, `Self-learning`, `Practical project`, `Internship`, `Assessment`), interests, and verified evidence into a radar capability profile.
- **B. Career Match Engine**: Evaluates 15 curated technology roles (`Frontend Developer`, `Backend Developer`, `Full Stack Developer`, `Software Engineer`, `AI Engineer`, `Machine Learning Engineer`, `Data Analyst`, `Data Scientist`, `Cybersecurity Analyst`, `SOC Analyst L1`, `Penetration Tester`, `Cloud Engineer`, `DevOps Engineer`, `Network Engineer`, `Database Administrator`) with transparent weighted breakdowns and a **Career What-If Simulator**.
- **C. Skill Gap Intelligence Engine**: Separates self-reported claims from assessment-verified and project-evidenced proficiency, respects prerequisite dependency order, and estimates gap hours.
- **D. Adaptive Learning Roadmap Engine**: Builds individualized week-by-week phases inside the student's exact weekly hours and target timeline, supports completing/postponing tasks, recalculates after delays, and logs why the plan changed.
- **E. Proof-of-Skill & Readiness Engine**: Tracks GitHub repos (with live optional GitHub API verification), deployments, labs, certifications, and assessments into a configurable weighted **Career Readiness Score** (explicitly documented as an internal progress indicator, not a placement guarantee).

## 4. Key Features (17 Responsive Pages)

- **Landing (`/`)** & **Auth (`/auth`, `/login`, `/register`)** with instant synthetic demo personas
- **7-Step Resumable Onboarding (`/onboarding`)** & **Career DNA (`/career-dna`)**
- **Searchable Career Explorer (`/careers`, `/careers/[slug]`)** & **What-If Simulator (`/careers/compare`)**
- **Adaptive Multi-Format Skill Assessments (`/assessments`)** — MCQ, Scenario, Concept, Practical, Short-Answer with explanations & confidence levels
- **Skill Gap Analysis & Prerequisite Dependency Graph (`/skill-gaps`)**
- **Adaptive Learning Roadmap (`/roadmap`)** & **Daily Tasks Queue (`/tasks`)** with **Smart Next Action**
- **Gap-Aligned Project Explorer (`/projects`)** across Beginner / Intermediate / Advanced tiers
- **Proof-of-Skill Portfolio (`/portfolio`)** with file upload & GitHub API verification
- **Career Readiness Score & Snapshots (`/readiness`)**
- **Contextual AI Career Mentor (`/mentor`)** with persistent conversation history
- **Weekly Career Review & Progress Timeline (`/weekly-review`)**
- **Unified Profile & Settings (`/settings`)**

## 5. Technology Stack

- **Frontend**: Next.js 16 (App Router), React 19, TypeScript (`strict: true`), Tailwind CSS v4, Recharts, Lucide Icons, React Hook Form, Zod
- **Backend**: Next.js Server-Side Route Handlers (`/api/*`), service & validation layers
- **Database & Auth**: Supabase PostgreSQL, Supabase Auth (`@supabase/ssr`), Row-Level Security (25 normalized tables), Supabase Storage (`portfolio-evidence` bucket) — plus a zero-config persistent local SQLite mirror (`node:sqlite`) when Supabase env vars are not yet supplied
- **AI**: Google Gemini API (`gemini-2.5-flash` default) with structured JSON outputs, Zod validation, timeouts, retries, rate limiting, and clearly labeled **Demo Deterministic Mode** when `GEMINI_API_KEY` is unavailable
- **Testing**: Vitest (unit & multi-tenant integration tests) + Playwright (end-to-end journey & isolation checks)

## 6. AI Implementation

All AI calls execute **strictly server-side** via `src/lib/ai/provider.ts` and seven dedicated services in `src/lib/ai/services.ts`:
- `CareerRecommendationService`
- `SkillAssessmentService`
- `SkillGapAnalysisService`
- `RoadmapGenerationService`
- `ProjectRecommendationService`
- `CareerMentorService`
- `WeeklyReviewService`

Every AI response is validated against a runtime **Zod schema**, protected by request timeouts, retries, and per-user rate limits. If `GEMINI_API_KEY` is missing or unavailable, the platform switches transparently to deterministic profile-grounded synthesis and displays `Demo Mode · Deterministic AI` badges across the UI—never fabricating model provenance, job openings, salaries, or unverified links.

## 7. System & Database Architecture

- Detailed architecture diagram & security notes: [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md)
- PostgreSQL DDL & 25-table RLS migration: [supabase/migrations/202611290001_initial_schema.sql](./supabase/migrations/202611290001_initial_schema.sql)
- Curated catalog seed data: [supabase/seed.sql](./supabase/seed.sql)

## 8. Installation & Local Development

### Prerequisites
- Node.js `>= 22` (tested on Node `v26.13.0`)
- npm `>= 10`

### Steps
```bash
git clone <your-public-repo-url>
cd CareerVector-AI
npm install
cp .env.example .env.local
npm run dev
```
Open `http://localhost:3000`.

> **Zero-Config Local Persistence**: Out of the box (without Supabase or Gemini keys), CareerVector AI initializes a persistent SQLite database at `.data/careervector.db` with full salted password auth, multi-user isolation, and clearly labeled Deterministic AI Demo Mode so every workflow can be evaluated immediately.

## 9. Environment Configuration

See `.env.example` for all supported variables:
- `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` / `SUPABASE_SERVICE_ROLE_KEY` — Enable live Supabase PostgreSQL, Auth, RLS, and Storage (apply `supabase/migrations/202611290001_initial_schema.sql` and `supabase/seed.sql` first).
- `GEMINI_API_KEY` / `GEMINI_MODEL` (`gemini-2.5-flash`) / `AI_PROVIDER` (`gemini` | `demo`) — Enable live Google Gemini structured AI generation on server routes.
- `CAREERVECTOR_SESSION_SECRET` — HMAC secret for local-mode HTTP-only session cookies.

## 10. Synthetic Demo Accounts

Clearly labeled synthetic student profiles pre-seeded for live evaluation:
1. **SOC Analyst L1 Track** (`demo-soc@careervector.local` / `DemoStudent2026!`)
   - *Aarav Sharma* · B.Tech Computer Science, 2nd Year · Python, C, Java · Cybersecurity & AI · 10 hrs/week · 12 weeks
2. **AI / ML Engineer Track** (`demo-aiml@careervector.local` / `DemoStudent2026!`)
   - *Priya Nair* · B.Tech Computer Science, 2nd Year · Python, Foundational Math, SQL · AI & ML · 10 hrs/week · 12 weeks

Or use the one-click **Launch Demo** buttons on `/auth`.

## 11. Testing

```bash
npm run typecheck    # TypeScript strict mode check
npm run lint         # ESLint (Next.js + TypeScript + React Hooks)
npm test             # Vitest unit & multi-user isolation tests
npm run build        # Production Next.js build
npm run test:e2e     # Playwright full 17-scenario E2E journey
```

## 12. Deployment Instructions (Vercel + Supabase)

1. Create a Supabase project, run `supabase/migrations/202611290001_initial_schema.sql` and `supabase/seed.sql` in the SQL Editor.
2. Push this repository to a **public** GitHub repository.
3. Import the repo into Vercel, add environment variables (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`, `GEMINI_MODEL`), and deploy.
4. **Live Deployment URL**: *Not yet deployed — ready for Vercel deployment once Supabase & Gemini credentials are provisioned.*

## 13. Screenshots & Working Demonstration Video

### Captured UI Screenshots (Verified from Production Build)
- Landing Page: `docs/screenshots/01-landing.png`
- Career DNA Report & Capability Radar: `docs/screenshots/02-career-dna.png`
- Adaptive 12-Week Learning Roadmap: `docs/screenshots/03-roadmap.png`
- Unified Student Intelligence Dashboard: `docs/screenshots/04-dashboard.png`

### Mandatory Screen Recording
- **Google Drive Video Link**: *[PENDING RECORDING & UPLOAD — follow `docs/DEMO_AND_VIDEO_CHECKLIST.md` to record the live working app and paste the public Google Drive link here before Unstop submission]*

## 14. Future Improvements

- Live OAuth integration for GitHub commit-history & test-coverage checks
- Interactive peer-review cohorts & mock technical interview voice mode
- University LMS / course syllabus import to auto-seed student coursework skills
