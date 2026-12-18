# LectureFlow — Turn lectures into lasting knowledge

LectureFlow is an AI-powered learning platform that transforms educational YouTube lectures and learner-provided materials (`.txt`, `.srt`, `.vtt` transcripts and notes) into structured study notes, flashcards, quizzes, personalized revision plans, and grounded AI tutoring—powered by **Geniffy persistent learner memory**.

---

## Current Implementation Status

- **Phase 1 (Complete):** Product planning and system architecture documentation in `docs/`.
- **Phase 2 (Complete):** Next.js App Router foundation, dark-first design system, 18 reusable `shadcn/ui` components, Zod env validation, marketing & dashboard shells, ESLint, Prettier, Vitest, and Playwright setup.
- **Phase 3 (Complete):** Supabase Auth (Sign Up with email verification, Login, Forgot/Reset Password, Logout), server-side route protection (`src/middleware.ts` + `getCurrentUser()` / `requireUser()` / `getCurrentProfile()`), Profile Management (`/settings` + `/api/profile`), and version-controlled 13-table PostgreSQL migration with Row-Level Security (`supabase/migrations/001_initial_schema.sql`).
- **Phase 4 (Complete):** Server-side Geniffy persistent memory integration (`geniffy@0.8.0`), controlled memory write & relevance-scoped retrieval services (`src/services/memory/*`), authenticated Memory API routes (`/api/memory/*`), `memory_profiles` & `memory_events` migration (`supabase/migrations/002_memory_tables.sql`), and the interactive **My Memory** dashboard (`/memory`) with individual Forget and Forget Me controls.
- **Phase 5 (Complete):** Lecture import & transcript processing pipeline—YouTube URL metadata lookup (`videos.list` + oEmbed fallback with honest owner-only caption notice), `.txt`/`.srt`/`.vtt` upload & pasted notes, private `lecture-sources` Supabase Storage bucket + RLS (`supabase/migrations/003_lectures_storage.sql`), word-boundary segmentation (`src/lib/transcripts/*`), Lecture Library search/filter/sort (`/lectures`), and Lecture Detail with rename, delete, and timestamp navigation (`/lectures/[id]`).
- **Phase 6 (Complete):** AI Learning Generation Engine—OpenAI Structured Outputs (`zodResponseFormat` + `chat.completions.parse`), hierarchical large-lecture chunking, Geniffy personalization injection with graceful fallback, source-reference verification (`segmentIndex` & timestamp snapping), generation job tracking (`supabase/migrations/004_ai_generations.sql`), authenticated generation endpoints (`/api/lectures/[id]/generate/*`), and Summary/Notes/Topics viewers in `/lectures/[id]`.
- **Phase 7 (Complete):** Smart Notes, Flashcards & Quizzes Workspace—editable notes with debounced autosave, bookmarks & Markdown/TXT export; SM-2 spaced-repetition flashcards (`/flashcards`, `/flashcards/[deckId]`, CSV export); server-side timed & graded MCQ/multi-select/true-false/short-answer quizzes (`/quizzes`, `/quizzes/[id]`, `/quizzes/attempts/[attemptId]`); `supabase/migrations/005_notes_flashcards_quizzes.sql`; and verified Geniffy outcome updates.
- **Phase 8 (Complete):** Personalized AI Tutor (`/tutor`)—PostgreSQL FTS retrieval over owned transcript segments & notes, verified `[seg:N]` / `[MM:SS]` citations, Geniffy personalization, 5 teaching modes (`beginner`, `standard`, `exam_prep`, `deep_learning`, `practice`), SSE streaming with cancellation & retry, explicit memory feedback, and `supabase/migrations/006_ai_tutor.sql`.
- **Upcoming Phases (Not Yet Implemented):** Revision Planner and Learning Analytics.

---

## Tech Stack

- **Framework:** Next.js 15 (App Router), React 19, TypeScript (strict)
- **Auth & Database:** Supabase Auth (`@supabase/ssr`), PostgreSQL with Row-Level Security (RLS)
- **Styling & UI:** Tailwind CSS v4, Radix UI / shadcn/ui, Lucide React, Sonner, `next-themes`, Geist Sans & Geist Mono
- **Validation & Forms:** Zod, React Hook Form
- **Testing & Tooling:** Vitest, Testing Library, Playwright, ESLint, Prettier

---

## Supabase Setup Guide

### 1. Create a Supabase Project

1. Sign in to [supabase.com](https://supabase.com) and create a new project.
2. From **Project Settings → API**, copy:
   - **Project URL** → `NEXT_PUBLIC_SUPABASE_URL`
   - **Publishable / anon key** → `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
   - **Service role key** (keep strictly server-only) → `SUPABASE_SERVICE_ROLE_KEY`

### 2. Configure Environment Variables

Copy `.env.example` to `.env.local` (never commit `.env.local`):

```bash
cp .env.example .env.local
```

Set the Supabase keys required for Phase 3:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-publishable-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
```

### 3. Apply Database Migrations

Apply `supabase/migrations/001_initial_schema.sql` using the Supabase CLI or SQL Editor:

```bash
npx supabase link --project-ref <your-project-ref>
npx supabase db push
```

Alternatively, paste the contents of `supabase/migrations/001_initial_schema.sql` into the **Supabase SQL Editor** and run it.

### 4. Configure Email Verification & Password Recovery URLs

In **Supabase Dashboard → Authentication → URL Configuration**:

- **Site URL:** `http://localhost:3000` (or your production domain)
- **Redirect URLs:** Add:
  - `http://localhost:3000/auth/callback`
  - `http://localhost:3000/auth/callback?next=/reset-password`
  - `http://localhost:3000/auth/confirm`

### 5. How Row-Level Security (RLS) Protects Data

Every table in `001_initial_schema.sql` has `ENABLE ROW LEVEL SECURITY` with explicit `SELECT`, `INSERT`, `UPDATE`, and `DELETE` policies scoped to `auth.uid() = user_id` (or `auth.uid() = id` on `profiles`). User-facing queries use the authenticated user's JWT via `@supabase/ssr`, so PostgreSQL enforces data isolation at the database layer.

---

## Development & Testing Commands

```bash
npm install          # Install dependencies
npm run dev          # Start local dev server at http://localhost:3000
npm run typecheck    # Run tsc --noEmit
npm run lint         # Run ESLint
npm run format:check # Verify Prettier formatting
npm run test         # Run Vitest unit & integration tests
npm run build        # Build production bundle
```

_(Note: Live Supabase RLS integration tests in `tests/integration/rls-and-auth.test.ts` run automatically when `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` are set, and skip safely otherwise.)_


---

## Phase 9 Implementation: Personalized Revision Planner & Learning Analytics

- **Migration:** `supabase/migrations/007_revision_and_analytics.sql` adds `study_goals`, `study_sessions` (with partial unique index enforcing a single active session per user), and extends `revision_tasks` with deterministic scheduling fields.
- **Revision Planner (`/revision`):** Study goals & preferences, deterministic evidence-based topic prioritization (`src/lib/revision/prioritizer.ts`), capacity- & deadline-aware schedule generation (`src/lib/revision/scheduler.ts`), Geniffy memory context integration, and Today / Overdue / Upcoming / Weekly views.
- **Learning Analytics (`/analytics`):** Real-data dashboard powered by recorded `study_sessions`, submitted `quiz_attempts`, `flashcard_reviews`, `revision_tasks`, timezone-aware study streaks, conservative topic performance evaluation (`src/lib/analytics/metrics.ts`), and Recharts visualizations.
