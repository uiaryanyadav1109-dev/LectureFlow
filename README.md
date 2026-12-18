# LectureFlow

**Turn lectures into lasting knowledge.**

LectureFlow is an AI-powered learning platform that transforms educational YouTube lectures and learner-provided materials (`.txt`, `.srt`, `.vtt` transcripts and pasted notes) into structured study notes, SM-2 flashcards, server-evaluated quizzes, a source-grounded AI tutor, deterministic revision schedules, and real activity analytics—personalized across sessions by **Geniffy persistent learner memory**.

![Next.js](https://img.shields.io/badge/Next.js-15-09090B?style=flat-square&logo=next.js)
![React](https://img.shields.io/badge/React-19-09090B?style=flat-square&logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-Strict-09090B?style=flat-square&logo=typescript)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-09090B?style=flat-square&logo=tailwind-css)
![Supabase](https://img.shields.io/badge/Supabase-Auth_%26_PostgreSQL-09090B?style=flat-square&logo=supabase)
![OpenAI](https://img.shields.io/badge/OpenAI-Structured_Outputs-09090B?style=flat-square&logo=openai)
![Geniffy](https://img.shields.io/badge/Geniffy-Persistent_Memory-A3E635?style=flat-square)

**Status:** Phases 1–10 implemented and verified locally (`typecheck`, `lint`, `vitest`, `next build`); ready for pre-deployment live-environment testing.

---

## Table of Contents

- [Overview](#overview)
- [Problem Statement](#problem-statement)
- [Key Features](#key-features)
- [How It Works](#how-it-works)
- [Technology Stack](#technology-stack)
- [System Architecture](#system-architecture)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [Database Design](#database-design)
- [AI and Geniffy Integration](#ai-and-geniffy-integration)
- [YouTube and Transcript Limitations](#youtube-and-transcript-limitations)
- [API Documentation](#api-documentation)
- [Screenshots and Demo](#screenshots-and-demo)
- [Security and Privacy](#security-and-privacy)
- [Testing](#testing)
- [Roadmap](#roadmap)
- [Known Limitations](#known-limitations)
- [Contributing](#contributing)
- [License](#license)
- [Contact and Acknowledgements](#contact-and-acknowledgements)

---

## Overview

LectureFlow is built for students, self-learners, and technical exam candidates who learn from recorded lectures and study notes. Instead of treating each chat or study session as a blank slate, LectureFlow connects **source-grounded AI generation** with **deterministic spaced repetition**, **server-validated assessments**, **capacity-aware revision planning**, and **Geniffy persistent memory** inside one isolated workspace.

---

## Problem Statement

Traditional online learning creates recurring friction:

- **Long lectures are hard to revise:** Scrubbing through 60–90 minute videos before exams is slow and inefficient.
- **Notes are often unstructured:** Raw transcripts lack topic hierarchy, definitions, and clear examples.
- **Passive watching does not build retention:** Without active recall and testing, comprehension fades quickly.
- **Revision is inconsistent:** Learners rarely know which topics need practice first or how much fits into their week.
- **Weak topics stay hidden:** Most study tools do not connect quiz mistakes back to tutoring and future schedules.
- **Context resets every session:** Standard AI chats forget preferred explanation styles, goals, and verified strengths/weaknesses.

LectureFlow solves these together by grounding every generated artifact in timestamped lecture segments and persisting verified learner outcomes in Geniffy.

---

## Key Features

### Implemented Features

1. **Lecture Import (`/lectures`, `/lectures/new`)**
   - Import YouTube URLs (`youtube.com`, `youtu.be`, Shorts) for metadata lookup (`videos.list` + oEmbed fallback).
   - Upload `.txt`, `.srt`, or `.vtt` transcript files to a private Supabase Storage bucket (`lecture-sources`).
   - Paste lecture transcripts or personal notes directly, with search, filter, sort, rename, and confirmation-gated deletion.
2. **Transcript Processing (`src/lib/transcripts/*`)**
   - Parses `.srt`, `.vtt`, and `.txt` inputs, normalizes whitespace and timestamps, and chunks text along word boundaries into `transcript_segments`.
   - Preserves `needs_transcript` fallback when YouTube captions are unavailable.
3. **AI Summaries & Topic Extraction (`/lectures/[id]`)**
   - Generates short revision summaries, detailed summaries, and evidence-backed topic extractions using OpenAI Structured Outputs (`zodResponseFormat`).
   - Verifies segment references and snaps citations to real transcript timestamps.
4. **Structured Smart Notes (`src/components/learning/SmartNotesEditor.tsx`)**
   - Topic-wise notes with definitions, key concepts, examples, and takeaways.
   - Editable personal notes with debounced autosave, bookmarks, source timestamp links, and Markdown/TXT export—without overwriting learner edits.
5. **Flashcards & Spaced Repetition (`/flashcards`, `/flashcards/[deckId]`)**
   - Generates topic-tagged decks, supports custom card creation/deletion, shuffle, keyboard shortcuts (`Space`, `ArrowLeft`, `ArrowRight`), 3D flip animation, CSV export, and deterministic SM-2 scheduling (`Again`, `Hard`, `Good`, `Easy`).
6. **Interactive Quizzes (`/quizzes`, `/quizzes/[id]`, `/quizzes/attempts/[attemptId]`)**
   - Supports MCQ, multi-select, true/false, short-answer, and conceptual questions with server-side timer validation, confirmation before submit, answer-key protection prior to grading, and topic-wise score breakdowns.
7. **Personalized AI Tutor (`/tutor`)**
   - PostgreSQL full-text search (FTS) retrieval over owned transcript segments and notes, verified `[seg:N]` / `[MM:SS]` citations, 5 teaching modes (`beginner`, `standard`, `exam_prep`, `deep_learning`, `practice`), SSE streaming, stop/regenerate controls, and explicit memory feedback.
8. **Geniffy Persistent Memory (`/memory`)**
   - Isolated memory space per authenticated learner (`geniffy` SDK) storing explicit preferences, learning goals, verified quiz/revision outcomes, and study history—with search, individual Forget, and Forget Me (`FORGET_ALL`) controls.
9. **Personalized Revision Planner (`/revision`)**
   - Configure subject goals, topic importance, exam deadlines, daily study capacity, preferred days, session/break lengths, and timezone.
   - Deterministic topic prioritization (`src/lib/revision/prioritizer.ts`) and non-overlapping schedule generation (`src/lib/revision/scheduler.ts`) with Today, Overdue, Upcoming, and Weekly views.
10. **Learning Analytics (`/analytics`)**
    - Real metrics from recorded `study_sessions` (explicit start/end tracker), submitted `quiz_attempts`, `flashcard_reviews`, and `revision_tasks`.
    - Timezone-aware study streaks, conservative topic performance states (`strong_performance`, `improving`, `needs_practice`, `insufficient_data`), date-range filters (`7d`, `30d`, `90d`, `all`), and Recharts visualizations.
11. **Authentication & User Workspace (`/login`, `/signup`, `/forgot-password`, `/reset-password`, `/settings`, `/dashboard`)**
    - Supabase Auth with email verification, password recovery, middleware + server-side `requireUser()` protection, profile editing, and responsive dark-first navigation.

### Planned / Future Enhancements

- Live E2E CI workflow with ephemeral test Supabase project.
- Public deployment pipeline and production monitoring.

---

## How It Works

```mermaid
flowchart LR
  A["1. Sign In (Supabase Auth)"] --> B["2. Import YouTube URL / Transcript / Notes"]
  B --> C["3. Normalize & Segment Transcript"]
  C --> D["4. Generate Summaries, Notes, Flashcards & Quizzes"]
  D --> E["5. Study & Ask Grounded AI Tutor"]
  E --> F["6. Record Quiz Attempts, Reviews & Study Sessions"]
  F --> G["7. Update Verified Geniffy Memory"]
  G --> H["8. Prioritize & Schedule Revision Plan"]
  H --> E
```

---

## Technology Stack

| Layer             | Technology                                                                                                                                     |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Frontend          | Next.js 15 (App Router), React 19, Lucide React, Sonner, `next-themes`                                                                         |
| Backend           | Next.js Route Handlers & Server Components (`server-only`)                                                                                     |
| Language          | TypeScript (strict mode)                                                                                                                       |
| Styling           | Tailwind CSS v4, Radix UI (`@radix-ui/react-dialog`, `tabs`, `tooltip`, `avatar`, `progress`, `separator`, `slot`), CSS keyframe motion system |
| Database          | Supabase PostgreSQL with Row Level Security (RLS) & full-text search                                                                           |
| Storage           | Supabase Storage (private `lecture-sources` bucket)                                                                                            |
| Authentication    | Supabase Auth (`@supabase/ssr`, `@supabase/supabase-js`)                                                                                       |
| AI                | OpenAI SDK (`openai`) with Zod Structured Outputs                                                                                              |
| Persistent Memory | Geniffy TypeScript SDK (`geniffy`)                                                                                                             |
| Validation        | Zod, React Hook Form, `@hookform/resolvers`                                                                                                    |
| Charts            | Recharts (`recharts`)                                                                                                                          |
| Testing & Tooling | Vitest, Testing Library, Playwright, ESLint, Prettier                                                                                          |

---

## System Architecture

All secret-bearing integrations (**OpenAI**, **Geniffy**, **YouTube Data API**, and **Supabase Service Role**) run strictly on the server inside authenticated Next.js Route Handlers and Server Components. Browser components never receive secret keys and interact only with authenticated `/api/*` endpoints and Supabase SSR session cookies.

```mermaid
flowchart TB
  Browser["Next.js Client Components (Browser)"]
  Middleware["src/middleware.ts (Session Refresh & Route Guard)"]
  API["Next.js App Router Pages & /api/* Route Handlers"]
  Services["Domain Services (src/services/*)"]
  Supabase["Supabase Auth, PostgreSQL (RLS) & Private Storage"]
  OpenAI["OpenAI API (Structured Outputs & Tutor SSE)"]
  Geniffy["Geniffy SDK (Isolated Learner Memory Space)"]
  YouTube["YouTube Data API / oEmbed (Metadata Only)"]

  Browser --> Middleware --> API
  API --> Services
  Services --> Supabase
  Services --> OpenAI
  Services --> Geniffy
  Services --> YouTube
```

---

## Project Structure

```text
LectureFlow/
├── docs/                       # Product, architecture, database, AI, security & API specs
├── public/                     # Static assets (images, icons)
├── src/
│   ├── app/
│   │   ├── (auth)/             # Login, signup, forgot-password, reset-password
│   │   ├── (dashboard)/        # Protected workspace: dashboard, lectures, flashcards, quizzes, tutor, revision, analytics, memory, settings
│   │   ├── (marketing)/        # Public landing page
│   │   ├── api/                # Authenticated REST & SSE endpoints
│   │   ├── auth/               # Supabase OAuth/verification callback & confirm handlers
│   │   ├── error.tsx           # Global error boundary
│   │   ├── globals.css         # Design tokens, focus rules, GPU-composited animations
│   │   ├── layout.tsx          # Root layout, Geist fonts, ThemeProvider, Toaster
│   │   └── not-found.tsx       # 404 page
│   ├── components/             # Feature & reusable shadcn-style UI components
│   ├── config/                 # Navigation and site metadata
│   ├── lib/                    # Auth, env validation, AI, Geniffy, SRS, transcripts, tutor, revision, analytics utilities
│   ├── services/               # Server-only domain services
│   ├── types/                  # Database and domain TypeScript types
│   └── middleware.ts           # Supabase session refresh and protected route enforcement
├── supabase/
│   └── migrations/             # Version-controlled SQL migrations (001 through 007)
├── tests/
│   ├── unit/                   # Vitest unit tests
│   ├── integration/            # API, Geniffy & RLS integration tests
│   └── e2e/                    # Playwright browser interaction tests
├── .env.example                # Environment variable template
├── next.config.ts              # Image remotePatterns configuration
├── package.json                # Dependencies and npm scripts
└── playwright.config.ts        # Playwright test configuration
```

---

## Getting Started

### Prerequisites

- **Node.js:** v20+ recommended
- **npm:** v10+ (lockfile: `package-lock.json`)
- **Supabase Project:** Free or Pro project for Auth, PostgreSQL, and Storage
- **API Keys:** OpenAI API key, Geniffy API key, and optional YouTube Data API v3 key

### Clone Repository

```bash
git clone <your-repository-url>
cd LectureFlow
```

### Install Dependencies

```bash
npm install
```

### Environment Configuration

Copy `.env.example` to `.env.local` (never commit `.env.local`):

```bash
cp .env.example .env.local
```

Fill in the variables in `.env.local` (see [Environment Variables](#environment-variables)).

### Database Setup

Apply all migrations in `supabase/migrations/` (`001_initial_schema.sql` through `007_revision_and_analytics.sql`) using the Supabase CLI:

```bash
npx supabase link --project-ref <your-project-ref>
npx supabase db push
```

Alternatively, execute each SQL file in `supabase/migrations/` in numeric order inside the **Supabase SQL Editor**.

In **Supabase Dashboard → Authentication → URL Configuration**, set:

- **Site URL:** `http://localhost:3000`
- **Redirect URLs:** `http://localhost:3000/auth/callback`, `http://localhost:3000/auth/callback?next=/reset-password`, `http://localhost:3000/auth/confirm`

### Run Locally

```bash
npm run dev
```

Open `http://localhost:3000` in your browser.

### Build and Production Checks

```bash
npm run format:check
npm run typecheck
npm run lint
npm run test
npm run build
```

---

## Environment Variables

| Variable                               | Scope           | Required                         | Purpose                                                                |
| -------------------------------------- | --------------- | -------------------------------- | ---------------------------------------------------------------------- |
| `NEXT_PUBLIC_SUPABASE_URL`             | Public & Server | Yes                              | Supabase project URL                                                   |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Public & Server | Yes                              | Supabase publishable/anon key for RLS-scoped queries                   |
| `SUPABASE_SERVICE_ROLE_KEY`            | **Server-only** | For admin/RLS tests              | Privileged Supabase key isolated in `src/lib/supabase/admin.ts`        |
| `OPENAI_API_KEY`                       | **Server-only** | For AI features                  | OpenAI API key for summaries, notes, flashcards, quizzes, and tutor    |
| `OPENAI_MODEL`                         | **Server-only** | Optional (default `gpt-4o-mini`) | Configurable OpenAI chat model identifier                              |
| `GENIFFY_API_KEY`                      | **Server-only** | For persistent memory            | Geniffy SDK API key for isolated learner memory                        |
| `YOUTUBE_API_KEY`                      | **Server-only** | Optional                         | YouTube Data API v3 key for rich video metadata (falls back to oEmbed) |

---

## Database Design

Schema migrations (`supabase/migrations/001`–`007`) enforce UUID primary keys, foreign-key cascades, and `auth.uid()` Row Level Security across all user-owned tables:

```mermaid
erDiagram
  profiles ||--o{ lectures : owns
  profiles ||--o| learner_preferences : configures
  profiles ||--o{ memory_profiles : maps_to
  profiles ||--o{ study_goals : sets
  profiles ||--o{ study_sessions : records
  lectures ||--o{ lecture_sources : has
  lectures ||--o{ transcript_segments : splits_into
  lectures ||--o{ learning_notes : generates
  lectures ||--o{ flashcard_decks : generates
  lectures ||--o{ quizzes : generates
  lectures ||--o{ tutor_conversations : grounds
  flashcard_decks ||--o{ flashcards : contains
  flashcards ||--o{ flashcard_reviews : tracks
  quizzes ||--o{ quiz_questions : contains
  quizzes ||--o{ quiz_attempts : records
  tutor_conversations ||--o{ tutor_messages : stores
  study_goals ||--o{ revision_tasks : schedules
```

See [docs/DATABASE.md](docs/DATABASE.md) for full column definitions, indexes, and RLS policies.

---

## AI and Geniffy Integration

- **OpenAI (`src/lib/ai/*`, `src/services/ai/*`, `src/services/tutor/*`):** Handles structured JSON generation (`zodResponseFormat`) for short/detailed summaries, topic extraction, notes, flashcards, quizzes, short-answer grading, and SSE-streamed AI tutoring grounded in retrieved lecture segments.
- **Geniffy (`src/lib/geniffy/*`, `src/services/memory/*`):** Provides each authenticated learner with an isolated persistent memory space (`spaceFor(userId)`). Writes only explicit preferences, confirmed study goals, completed revision tasks, and verified quiz outcomes—never unverified AI assumptions. Retrieves relevant context before AI generation, tutoring, and revision scheduling, with graceful fallback if Geniffy is unavailable.

---

## YouTube and Transcript Limitations

- **Metadata Only by Default:** Importing a YouTube URL fetches permitted metadata (`title`, `channel`, `duration`, `thumbnail`) via the official YouTube Data API v3 or public oEmbed.
- **No Unofficial Scraping:** Arbitrary public YouTube videos do **not** allow programmatic caption downloads through the official API without video-owner authorization.
- **Graceful Fallback:** When authorized captions are unavailable, LectureFlow preserves video metadata (`needs_transcript` status) and prompts the learner to upload a `.txt`, `.srt`, or `.vtt` file or paste transcript text/notes directly.

---

## API Documentation

All `/api/*` routes (except auth callbacks) require an authenticated Supabase session (`401 UNAUTHORIZED` otherwise) and validate payloads with Zod. See [docs/API_SPECIFICATION.md](docs/API_SPECIFICATION.md) for full request/response schemas.

| Endpoint                                              | Methods                          | Purpose                                           | Auth     |
| ----------------------------------------------------- | -------------------------------- | ------------------------------------------------- | -------- |
| `/api/auth/logout`                                    | `POST`                           | Sign out and clear session                        | Session  |
| `/api/profile`                                        | `GET`, `PATCH`                   | Read or update learner profile                    | Required |
| `/api/lectures`                                       | `GET`, `POST`                    | List or create lectures                           | Required |
| `/api/lectures/youtube-metadata`                      | `POST`                           | Validate and fetch YouTube metadata               | Required |
| `/api/lectures/[id]`                                  | `GET`, `PATCH`, `DELETE`         | Read, rename, or delete a lecture                 | Required |
| `/api/lectures/[id]/upload`                           | `POST`                           | Upload `.txt`/`.srt`/`.vtt` to private Storage    | Required |
| `/api/lectures/[id]/process`                          | `POST`                           | Parse, normalize, and segment transcript          | Required |
| `/api/lectures/[id]/transcript`                       | `GET`, `POST`                    | Read segments or save pasted transcript           | Required |
| `/api/lectures/[id]/generated`                        | `GET`                            | Fetch generated summaries, notes, topics & jobs   | Required |
| `/api/lectures/[id]/generate/summary`                 | `POST`                           | Generate short/detailed summary                   | Required |
| `/api/lectures/[id]/generate/notes`                   | `POST`                           | Generate structured notes                         | Required |
| `/api/lectures/[id]/generate/topics`                  | `POST`                           | Extract lecture topics                            | Required |
| `/api/lectures/[id]/generate/flashcards`              | `POST`                           | Generate flashcard deck                           | Required |
| `/api/lectures/[id]/generate/quiz`                    | `POST`                           | Generate quiz questions                           | Required |
| `/api/generations/[id]`                               | `GET`                            | Inspect generation job status                     | Required |
| `/api/generations/[id]/retry`                         | `POST`                           | Retry failed generation job                       | Required |
| `/api/notes`, `/api/notes/[id]`                       | `GET`, `POST`, `PATCH`, `DELETE` | Manage, edit, and bookmark notes                  | Required |
| `/api/flashcard-decks`, `/api/flashcard-decks/[id]`   | `GET`, `POST`, `DELETE`          | List, create, or delete flashcard decks           | Required |
| `/api/flashcards`, `/api/flashcards/[id]`             | `POST`, `PATCH`, `DELETE`        | Create, edit, or delete flashcards                | Required |
| `/api/flashcards/[id]/review`                         | `POST`                           | Record SM-2 review rating                         | Required |
| `/api/quizzes/[id]`, `/api/quizzes/[id]/attempts`     | `GET`, `DELETE`, `POST`          | Fetch/delete quiz or start attempt                | Required |
| `/api/quiz-attempts/[id]/submit`, `/results`          | `POST`, `GET`                    | Grade attempt server-side or view results         | Required |
| `/api/tutor/conversations`                            | `GET`, `POST`                    | List or create tutor conversations                | Required |
| `/api/tutor/conversations/[id]`                       | `GET`, `PATCH`, `DELETE`         | Load, update mode/lecture, or delete chat         | Required |
| `/api/tutor/conversations/[id]/messages`              | `POST`                           | Send message (SSE streamed response)              | Required |
| `/api/tutor/conversations/[id]/regenerate`            | `POST`                           | Regenerate last assistant response (SSE)          | Required |
| `/api/tutor/conversations/[id]/feedback`              | `POST`                           | Save explicit preference/goal/struggle to Geniffy | Required |
| `/api/revision`, `/api/revision/goals`                | `GET`, `POST`                    | View revision plan or upsert study goals          | Required |
| `/api/revision/generate`, `/api/revision/[taskId]`    | `POST`, `PATCH`                  | Generate deterministic schedule or update task    | Required |
| `/api/study-sessions`, `/api/study-sessions/[id]/end` | `GET`, `POST`                    | Start/check active study session or end & save    | Required |
| `/api/analytics`                                      | `GET`                            | Fetch real activity metrics, streaks & mastery    | Required |
| `/api/memory`, `/search`, `/preferences`, `/forget`   | `GET`, `POST`, `DELETE`          | Inspect, search, update, or erase Geniffy memory  | Required |

---

## Screenshots and Demo

No screenshots or live deployment URL are bundled in the repository yet. When capturing product screenshots for a release or demo, place them under `public/images/screenshots/` (for example: `landing.png`, `dashboard.png`, `lecture-notes.png`, `flashcards.png`, `ai-tutor.png`, `revision-planner.png`, `analytics.png`).

---

## Security and Privacy

- **Row Level Security (RLS):** Enabled on every PostgreSQL table in `supabase/migrations/001`–`007`, scoping queries to `auth.uid()`.
- **Server-Side Secrets:** `OPENAI_API_KEY`, `GENIFFY_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, and `YOUTUBE_API_KEY` are validated server-side via Zod (`src/lib/env.ts`) and never exposed to client bundles.
- **Private File Storage:** Uploaded transcripts are stored in a private `lecture-sources` bucket with user-scoped RLS paths.
- **Quiz Answer Protection:** Correct answers are stripped from public quiz runner payloads and evaluated strictly on the server.
- **Transparent Memory Controls:** Learners can inspect, search, individually delete, or wipe (`FORGET_ALL`) their Geniffy memory space on `/memory`.

---

## Testing

```bash
npm run test          # Run Vitest unit & integration test suites
npm run test:watch    # Run Vitest in watch mode
npm run test:e2e      # Run Playwright browser interaction tests
```

- **Unit Tests (`tests/unit/*`):** Transcript parsers/chunkers, SM-2 spaced repetition, quiz evaluation, AI pipeline validation, memory context builders, tutor RAG, deterministic revision prioritization/scheduling, timezone-aware streaks, and auth schemas.
- **Integration Tests (`tests/integration/*`):** Authenticated API guards (`401`), Zod validation (`400`), duplicate active session conflict (`409`), Geniffy memory services, and live Supabase RLS checks (`rls-and-auth.test.ts` skips safely when live Supabase credentials are absent).
- **E2E Tests (`tests/e2e/interactions.spec.ts`):** Landing page CTAs and FAQ accordions, auth password toggle and validation, protected route redirects, and responsive layout checks across `360px`, `390px`, `768px`, `1024px`, and `1440px`.

---

## Roadmap

- **Completed:** Phases 1–10 (Planning & Architecture, Foundation, Supabase Auth & RLS, Geniffy Persistent Memory, Lecture Import & Transcript Pipeline, OpenAI Structured Generation, Smart Notes/Flashcards/Quizzes, Personalized AI Tutor, Revision Planner & Learning Analytics, UI/UX Polish, Interaction Audit, Motion System).
- **In Progress:** Pre-deployment live-environment verification (Supabase, OpenAI, Geniffy, and Playwright browser checks).
- **Planned:** Automated CI pipeline with ephemeral test environment and production deployment.

---

## Known Limitations

- Official YouTube API caption download requires video-owner authorization; arbitrary public videos fall back to manual `.txt`/`.srt`/`.vtt` upload or pasted notes.
- AI generation, tutoring, and persistent memory features require valid `OPENAI_API_KEY` and `GENIFFY_API_KEY` credentials.
- Live Supabase RLS integration tests require `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, and `SUPABASE_SERVICE_ROLE_KEY`.

---

## Contributing

1. Fork the repository and create a feature branch (`git checkout -b feat/your-feature`).
2. Follow TypeScript strict mode, existing `src/` module boundaries, and Tailwind/shadcn UI patterns.
3. Run `npm run format:check`, `npm run typecheck`, `npm run lint`, and `npm run test` before committing.
4. Open a pull request describing the change and verification steps.

---

## License

No license has been specified yet. Add a `LICENSE` file before public open-source distribution.

---

## Contact and Acknowledgements

Built with [Next.js](https://nextjs.org), [Supabase](https://supabase.com), [OpenAI](https://openai.com), [Geniffy](https://geniffy.com), [Tailwind CSS](https://tailwindcss.com), and [Recharts](https://recharts.org).
