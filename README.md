# CareerVector AI — AI-Powered Career Development Platform

## 🌐 Live Demo

[![Live on Netlify](https://img.shields.io/badge/Live%20Demo-Netlify-00C7B7?style=for-the-badge&logo=netlify&logoColor=white)](https://rohan-careervector-ai.netlify.app)

**Live URL:** [https://rohan-careervector-ai.netlify.app](https://rohan-careervector-ai.netlify.app)

> **UnsaidTalks.com Hackathon Submission (29 November 2026)** · Transform career confusion into an explainable, adaptive, evidence-backed technology career journey.

---

## 1. Project Overview

**CareerVector AI** is an end-to-end **Career Intelligence Engine** built for university students and early-career technologists. Rather than offering static checklists or generic chatbot advice, CareerVector connects five shared-state engines around a single unified student profile so every student can answer:

1. **Where do I currently stand?** → *Career DNA Engine*
2. **Which career paths match my interests and abilities?** → *Career Match Engine & What-If Simulator*
3. **What skills am I missing?** → *Skill Gap Intelligence Engine*
4. **What should I learn next?** → *Adaptive Learning Roadmap Engine*
5. **Which projects should I build?** → *Gap-Aligned Project Recommendation Engine*
6. **How close am I to becoming industry-ready?** → *Proof-of-Skill Portfolio & Career Readiness Engine*

---

## 2. Problem Statement & Solution

### The Problem
Students and fresh graduates often rely on fragmented tutorials, generic roadmaps, and unstructured career advice. They spend months studying without knowing whether their learning addresses real role gaps, conflate unverified self-ratings with demonstrated skill, and fall off static schedules when academic exams or deadlines intervene.

### Our Solution
CareerVector AI creates a **continuous closed loop between skill evidence, gap detection, and adaptive planning**:
- **Self-Reported vs. Verified Evidence Separation**: Assessment scores, GitHub repositories (with optional live GitHub API metadata verification), and project deliverables are tracked independently from self-reported claims.
- **Prerequisite-Ordered Gap Intelligence**: Foundational dependencies (e.g., Networking & Linux before SIEM; Python & Statistics before Machine Learning) are prioritized ahead of advanced topics.
- **Schedule-Aware Adaptive Roadmaps**: Study phases fit inside the student's actual weekly availability (`hrs/week`) and timeline (`weeks`), support postponing/completing tasks, recalculate on delays, and log why the plan adapted.
- **Explainable Scoring**: Every Career Match percentage and Career Readiness Score displays its exact formula weights and explicit non-guarantee disclaimers.

---

## 3. Key Features

- **Landing Showcase (`/`) & Auth (`/auth`, `/login`, `/register`)**: Email/password registration, session persistence, and clearly labeled synthetic demo personas.
- **Resumable 7-Step Onboarding (`/onboarding`)**: Academic profile, technical background, skill proficiency + provenance (`Coursework`, `Self-learning`, `Practical project`, `Internship`, `Assessment`), interests, career schedule preferences, learning style, and Career DNA synthesis.
- **Student Intelligence Dashboard (`/dashboard`)**: Daily *Smart Next Action* spotlight, Career Readiness Score, Top 3 Career Matches, Roadmap completion, Priority Gaps, and Evidence summary.
- **Career DNA Report (`/career-dna`)**: Recharts Capability Radar, verified-vs-claimed proof ratio, learning modality, and prerequisite dependency preview.
- **Searchable Career Explorer (`/careers`, `/careers/[slug]`)**: 15 curated technology roles (`Frontend Developer`, `Backend Developer`, `Full Stack Developer`, `Software Engineer`, `AI Engineer`, `Machine Learning Engineer`, `Data Analyst`, `Data Scientist`, `Cybersecurity Analyst`, `SOC Analyst L1`, `Penetration Tester`, `Cloud Engineer`, `DevOps Engineer`, `Network Engineer`, `Database Administrator`) with role-to-skill matrices, curated documentation links, and projects.
- **Career What-If Simulator (`/careers/compare`)**: Side-by-side comparison showing transferable skills, missing skill deltas, and timeline effort differences between two roles.
- **Adaptive Skill Assessments (`/assessments`)**: Multi-format questions (`mcq`, `scenario`, `concept`, `practical`, `short_answer`), one question at a time, optional timer, instant explanations, skill-wise accuracy, weakness detection, confidence levels, and retake support.
- **AI Skill Gap Analysis (`/skill-gaps`)**: Strong vs. critical missing vs. improving skills, prerequisite dependency graph, and effort hours.
- **Adaptive Learning Roadmap (`/roadmap`) & Daily Tasks (`/tasks`)**: Phase/week breakdown, practical exercises, traceable external docs, task completion/postponement, dynamic recalculation, and adaptation changelog.
- **Gap-Aligned Project Explorer (`/projects`)**: Beginner / Intermediate / Advanced projects mapped to active gaps with interactive milestones, deliverables, evaluation checklists, and GitHub/live URL tracking.
- **Proof-of-Skill Portfolio (`/portfolio`)**: Skill-organized evidence, file uploads, GitHub repository verification, and chronological timeline.
- **Career Readiness Score (`/readiness`)**: Interactive weight calibration sliders, component bar chart, and historical snapshot progression chart.
- **Contextual AI Career Mentor (`/mentor`)**: Grounded Q&A referencing the student's live profile, gaps, roadmap, and projects with quick prompts and persistent conversation history.
- **Weekly Career Review (`/weekly-review`) & Profile Settings (`/settings`)**: Weekly progress summaries, next-week priorities, onboarding-to-readiness timeline, and full profile editing.

---

## 4. Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend** | Next.js 16.4.6 (App Router), React 19.3.1, TypeScript 5.9.3 (`strict: true`), Tailwind CSS v4, Recharts, Lucide Icons, React Hook Form, Zod |
| **Backend** | Next.js Server-Side Route Handlers (`/api/*`), Next.js Proxy (`src/proxy.ts`), Zod Request/Response Validation |
| **Database & Auth** | Supabase PostgreSQL (25 normalized tables + Row-Level Security), Supabase Auth (`@supabase/ssr`), Supabase Storage (`portfolio-evidence` bucket), plus zero-config persistent local SQLite mirror (`node:sqlite`) |
| **AI Layer** | Google Gemini REST API (`gemini-2.5-flash` default) with structured JSON output, Zod schema validation, bounded retries, rate limiting, and deterministic fallback |
| **Testing** | Vitest (unit & multi-tenant isolation tests), Playwright (17-scenario E2E Chrome verification), ESLint, `tsc --noEmit` |

---

## 5. System Architecture

```
Next.js 16 App Router UI (17 Routes)
        │
        ▼ (HTTPS + HTTP-only Cookie / Supabase SSR JWT)
Server-Side Route Handlers (/api/*) — Zod Validation + Ownership Checks
        │
        ├──► 5 Intelligence Engines (Career DNA, Match, Gaps, Roadmap, Readiness)
        ├──► 7 AI Services (Gemini Live Structured JSON + Demo Deterministic Fallback)
        └──► Dual-Mode Repository (Supabase PostgreSQL + RLS  <──►  Local SQLite Mirror)
```

- Detailed architecture documentation: [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md)
- PostgreSQL schema & RLS migration (25 tables): [supabase/migrations/202611290001_initial_schema.sql](./supabase/migrations/202611290001_initial_schema.sql)
- Curated catalog seed SQL: [supabase/seed.sql](./supabase/seed.sql)

---

## 6. AI Tools & Contributions

### Platform Runtime AI Integration
All runtime AI calls run strictly server-side through `src/lib/ai/provider.ts` and `src/lib/ai/services.ts` using **Google Gemini API (`gemini-2.5-flash`)** configured for `application/json` responses validated against runtime **Zod schemas**:
1. **CareerRecommendationService**: Refines personalized explanations, challenges, and suggested first actions for the student's Top 3 matched roles.
2. **SkillAssessmentService**: Grades open-ended `short_answer` assessment responses against skill rubrics and generates targeted feedback.
3. **SkillGapAnalysisService**: Synthesizes verified vs. self-reported gap priorities and tailored learning actions.
4. **RoadmapGenerationService**: Customizes phase objectives and expected outcomes to the student's schedule and learning preferences.
5. **ProjectRecommendationService**: Explains why each curated Beginner/Intermediate/Advanced project closes active gaps.
6. **CareerMentorService**: Powers `/mentor` Q&A grounded strictly in saved student records and curated documentation URLs (never inventing job postings, salaries, or unverified links).
7. **WeeklyReviewService**: Summarizes completed/postponed roadmap work, verified skill gains, and next-week priorities.

> **Honest Demo Mode**: When `GEMINI_API_KEY` is not configured (or `AI_PROVIDER=demo`), every AI service falls back to a profile-grounded deterministic engine and displays `Demo Mode · Deterministic AI` badges across the UI so no offline heuristic is ever misrepresented as a live LLM response.

### Development Tooling Disclosure
Built using TypeScript, Next.js, Supabase, Playwright, and Vitest, with AI coding assistance used during architecture, scaffolding, test authoring, and verification.

---

## 7. Installation & Setup Instructions

### Prerequisites
- **Node.js**: `>= 22` (verified on `v26.13.0`)
- **npm**: `>= 10` (verified on `11.20.0`)

### 1. Clone & Install Dependencies
```bash
git clone https://github.com/rohanyadav0309-ctrl/CareerVector-AI.git
cd CareerVector-AI
npm install
```

### 2. Configure Environment Variables
Copy the example file:
```bash
cp .env.example .env.local
```
See [.env.example](./.env.example):
- `NEXT_PUBLIC_SUPABASE_URL` — Supabase project URL *(optional for local mode)*
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` — Supabase anon public key *(optional for local mode)*
- `SUPABASE_SERVICE_ROLE_KEY` — Supabase service role key *(server-side only)*
- `GEMINI_API_KEY` — Google Gemini API key *(server-side only; never prefix with `NEXT_PUBLIC_`)*
- `GEMINI_MODEL` — Defaults to `gemini-2.5-flash`
- `AI_PROVIDER` — `gemini` (default) or `demo`
- `CAREERVECTOR_SESSION_SECRET` — Random 32+ byte signing secret for local HTTP-only cookies
- `NEXT_PUBLIC_APP_URL` — Defaults to `http://localhost:3000`

> **Zero-Config Local Mode**: If Supabase and Gemini variables are left as placeholders or omitted, CareerVector AI runs immediately using a persistent SQLite database at `.data/careervector.db` (mirroring all 25 tables with salted `scrypt` authentication and multi-user isolation) plus clearly labeled Deterministic AI Demo Mode.

### 3. (Optional) Enable Live Supabase PostgreSQL
In your Supabase SQL Editor, execute:
1. `supabase/migrations/202611290001_initial_schema.sql`
2. `supabase/seed.sql`

---

## 8. How to Run the Application

### Development Mode
```bash
npm run dev
```
Open `http://localhost:3000`.

### Production Build & Start
```bash
npm run build
npm run start
```

### Synthetic Demo Accounts (For Live Evaluation)
Available via one-click launch on `/auth` or standard email/password sign-in:
- **SOC Analyst L1 Track**: `demo-soc@careervector.local` / `DemoStudent2026!` *(Aarav Sharma · B.Tech CS 2nd Year · Python, C, Java · 10 hrs/wk · 12 weeks)*
- **AI / ML Engineer Track**: `demo-aiml@careervector.local` / `DemoStudent2026!` *(Priya Nair · B.Tech CS 2nd Year · Python, Basic Math, SQL · 10 hrs/wk · 12 weeks)*

### Automated Quality & Test Suite
```bash
npm run typecheck    # TypeScript strict check
npm run lint         # ESLint check
npm test             # Vitest unit + multi-user isolation suite
npm run build        # Production Next.js build
npm run test:e2e     # Full 17-scenario Playwright Chrome E2E journey
```

---

## 9. Screenshots

### Landing Page & Interactive Demo Auth
![Landing Page](./docs/screenshots/01-landing.png)
![Auth & Synthetic Demo Switcher](./docs/screenshots/02-auth-demo.png)

### Student Intelligence Dashboard & Career DNA
![Student Dashboard](./docs/screenshots/03-dashboard.png)
![Career DNA Radar & Evidence Split](./docs/screenshots/04-career-dna.png)

### Career Discovery, Adaptive Assessment & Skill Gap Intelligence
![Career Explorer Top 3 Matches](./docs/screenshots/05-career-explorer.png)
![Skill Assessment Diagnostic Results](./docs/screenshots/06-skill-assessment-results.png)
![Skill Gap Analysis](./docs/screenshots/07-skill-gaps.png)

### Adaptive Roadmap, Gap-Aligned Projects & Proof-of-Skill Portfolio
![Adaptive 12-Week Learning Roadmap](./docs/screenshots/08-adaptive-roadmap.png)
![Gap-Aligned Project Explorer](./docs/screenshots/09-projects.png)
![Proof-of-Skill Portfolio](./docs/screenshots/10-portfolio-evidence.png)

### AI-Powered Mentor, Weekly Review & Career Readiness Results
![AI Career Mentor](./docs/screenshots/11-ai-career-mentor.png)
![Weekly Career Review](./docs/screenshots/12-weekly-review.png)
![Career Readiness Score Breakdown](./docs/screenshots/13-career-readiness.png)

---

## 10. Submission Links

- **Public GitHub Repository**: https://github.com/rohanyadav0309-ctrl/CareerVector-AI
- **Working Demo Video (Google Drive)**: https://drive.google.com/file/d/1-8QBmBMiLyd0oh3ytI5kuUMjkcI-Hn79/view?usp=drive_link
- **Working Demo Video (YouTube)**: https://youtu.be/KXq4HXZNHRY
- **Live Demo URL (Optional Hosted Vercel Deployment)**: `[PLACEHOLDER: Paste Vercel production URL if deployed]`

---

## 11. Submission Readiness Checklist

See [docs/SUBMISSION_CHECKLIST.md](./docs/SUBMISSION_CHECKLIST.md).

---

## 🎥 CareerVector AI – Project Demo Video

Watch the complete working demonstration of CareerVector AI:

- [▶ Watch Demo Video on Google Drive](https://drive.google.com/file/d/1-8QBmBMiLyd0oh3ytI5kuUMjkcI-Hn79/view?usp=drive_link)
- [▶ Watch Demo Video on YouTube](https://youtu.be/KXq4HXZNHRY)
