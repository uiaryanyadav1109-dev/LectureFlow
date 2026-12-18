# LectureFlow — Development Roadmap

Designed for a **student buildathon** with a tight timeline: every phase produces a testable vertical slice, prioritizing a working end-to-end MVP before polish.

---

## Phase 2: Project Foundation & Database (Day 1 Morning)

- **Objective:** Scaffold Next.js App Router + TypeScript + Tailwind + Supabase Auth & PostgreSQL schema.
- **Files & Modules:** `package.json`, `src/lib/supabase/{client,server,middleware}.ts`, `src/middleware.ts`, `supabase/migrations/001_initial_schema.sql`, `/login`, `/signup`.
- **Dependencies:** Supabase project credentials.
- **Acceptance Criteria:** Users can sign up/sign in; all 13 tables exist with RLS enabled; unauthenticated requests to `/dashboard` redirect to `/login`.
- **Tests:** RLS isolation test between two test users.
- **Risks:** Misconfigured cookie middleware on Next.js App Router.

---

## Phase 3: Lecture Import & Transcript Pipeline (Day 1 Afternoon)

- **Objective:** Support YouTube URL metadata lookup + `.txt`/`.srt`/`.vtt` upload + pasted notes.
- **Files & Modules:** `src/lib/transcripts/{srt,vtt,txt,normalize}.ts`, `src/lib/youtube/metadata.ts`, `/api/lectures/*`, `/lectures/new`.
- **Dependencies:** Phase 2; optional `YOUTUBE_API_KEY` (oEmbed fallback works without it).
- **Acceptance Criteria:** Pasting a YouTube URL previews metadata + shows caption notice; uploading `.srt`/`.vtt`/`.txt` or pasting notes creates `transcript_segments` and sets `status = 'ready'`.
- **Tests:** Unit tests for `.srt`, `.vtt`, `.txt` parsers and 5 MB limit enforcement.
- **Risks:** Edge-case `.vtt` styling/voice tags; mitigated by strict regex + sanitization tests.

---

## Phase 4: AI Learning Engine (Day 1 Evening)

- **Objective:** Generate structured notes, summaries, flashcards, and quizzes via OpenAI Structured Outputs.
- **Files & Modules:** `src/lib/ai/{client,schemas,generate-notes,generate-flashcards,generate-quiz,chunker}.ts`, `/api/lectures/[id]/generate`, Lecture Workspace tabs (Notes, Flashcards, Quiz).
- **Dependencies:** Phase 3, `OPENAI_API_KEY`.
- **Acceptance Criteria:** Clicking "Generate Study Kit" produces persisted notes, 10+ flashcards, and 5+ quiz questions; interactive flashcard flip and quiz submission work end-to-end.
- **Tests:** Zod schema validation tests + refusal handling unit tests.
- **Risks:** Long transcripts exceeding context or latency limits; mitigated by `gpt-4o-mini` + 6,000-token chunking.

---

## Phase 5: Geniffy Persistent Memory & Personalization (Day 2 Morning)

- **Objective:** Integrate Geniffy SDK as a core cross-session memory layer across preferences, quiz outcomes, AI Tutor, and Revision Planner.
- **Files & Modules:** `src/lib/geniffy/memory-service.ts`, `/api/quizzes/[quizId]/attempts`, `/api/lectures/[id]/tutor`, `/api/revision`, `/api/memory/*`, `/memory`, `/settings`.
- **Dependencies:** Phase 4, `GENIFFY_API_KEY`.
- **Acceptance Criteria:**
  - Quiz submission updates `learning_progress`, creates `revision_tasks`, and writes verified outcome to Geniffy.
  - AI Tutor retrieves `getBriefing()` + FTS transcript segments and cites `[MM:SS]` timestamps.
  - Memory Dashboard displays memories and supports single-item `forget()` and full `forgetAll()`.
- **Tests:** Geniffy wrapper unit tests + live/mocked write-recall-delete integration test.
- **Risks:** Geniffy SDK TS `forgetAll` method signature mismatch; verify `geniffy` `.d.ts` immediately upon `npm install geniffy`.

---

## Phase 6: Dashboard, Polish & Buildathon Demo Readiness (Day 2 Afternoon)

- **Objective:** Complete Dashboard KPIs, Analytics view, error states, rate limiting, and E2E verification.
- **Files & Modules:** `/dashboard`, `/revision`, `/analytics`, rate-limiter utility, Playwright E2E suite.
- **Dependencies:** Phases 2–5.
- **Acceptance Criteria:** All core user journeys pass E2E tests; dark-first UI is responsive on desktop and mobile; zero secrets leaked to client bundle.
- **Tests:** Full Vitest suite + Playwright core study loop + cross-session memory demo run.
- **Risks:** Time crunch on Analytics charts; keep Analytics clean with simple CSS/SVG progress bars rather than heavy charting libraries.
