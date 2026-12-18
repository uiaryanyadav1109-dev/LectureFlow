# LectureFlow — Turn lectures into lasting knowledge

LectureFlow is an AI-powered learning platform that transforms educational YouTube lectures and learner-provided materials (`.txt`, `.srt`, `.vtt` transcripts and notes) into structured study notes, flashcards, quizzes, personalized revision plans, and grounded AI tutoring—powered by **Geniffy persistent learner memory**.

---

## Current Implementation Status

- **Phase 1 (Complete):** Product planning, system architecture, database design, Geniffy integration plan, AI engine spec, API spec, design system, security, testing strategy, and roadmap in `docs/`.
- **Phase 2 (Complete):** Next.js App Router foundation, TypeScript strict mode, Tailwind CSS v4 dark-first design system, 18 reusable `shadcn/ui`-style components, Zod environment validation, marketing landing page, responsive dashboard shell, error/loading states, ESLint, Prettier, Vitest, and Playwright configuration.
- **Upcoming Phases (Not Yet Implemented):** Supabase Auth, PostgreSQL migrations, YouTube/transcript ingestion, OpenAI structured study kit generation, flashcards, quizzes, AI Tutor, Revision Planner, and Geniffy memory sync.

---

## Tech Stack

- **Framework:** Next.js (App Router), React, TypeScript (strict)
- **Styling & UI:** Tailwind CSS, Radix UI / shadcn/ui, Lucide React, Recharts, Sonner, `next-themes`, Geist Sans & Geist Mono
- **Validation & Forms:** Zod, React Hook Form
- **Backend Services (Planned):** Supabase (Auth + PostgreSQL + RLS), OpenAI API (Structured Outputs), Geniffy TypeScript SDK, YouTube Data API v3
- **Testing & Tooling:** Vitest, Testing Library, Playwright, ESLint, Prettier

---

## Requirements

- Node.js 20+
- npm 10+

---

## Installation & Environment Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Copy `.env.example` to `.env.local` and fill in your credentials when configuring backend phases:
   ```bash
   cp .env.example .env.local
   ```
   Variables:
   - `GENIFFY_API_KEY` (server-only)
   - `OPENAI_API_KEY` (server-only)
   - `NEXT_PUBLIC_SUPABASE_URL` (public)
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (public)
   - `SUPABASE_SERVICE_ROLE_KEY` (server-only)
   - `YOUTUBE_API_KEY` (server-only, optional)

---

## Development Commands

| Command                | Description                                   |
| :--------------------- | :-------------------------------------------- |
| `npm run dev`          | Start local development server                |
| `npm run build`        | Build production bundle                       |
| `npm run start`        | Start production server                       |
| `npm run typecheck`    | Run TypeScript type checking (`tsc --noEmit`) |
| `npm run lint`         | Run ESLint                                    |
| `npm run format`       | Format codebase with Prettier                 |
| `npm run format:check` | Verify Prettier formatting                    |
| `npm run test`         | Run Vitest unit tests                         |
| `npm run test:watch`   | Run Vitest in watch mode                      |
| `npm run test:e2e`     | Run Playwright E2E tests                      |

---

## Project Structure

```text
src/
  app/
    (marketing)/        # Public marketing layout & landing page
    (auth)/             # Auth route group placeholder
    (dashboard)/        # Authenticated workspace shell & route views
    error.tsx           # Global error boundary
    not-found.tsx       # Global 404 page
  components/
    ui/                 # Reusable shadcn/ui-style primitives
    layout/             # Responsive dashboard shell
    marketing/          # Marketing header & footer
    shared/             # Shared ErrorMessage & SectionPlaceholder
  config/               # Site & navigation configuration
  lib/                  # Env validation (client/server) & utilities
  types/                # Shared TypeScript interfaces
docs/                   # Phase 1 planning & architecture docs
tests/                  # Unit, integration, and E2E test suites
```
