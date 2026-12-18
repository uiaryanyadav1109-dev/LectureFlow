# LectureFlow — System Architecture

## 1. Architectural Philosophy

LectureFlow uses a **modular monolith** built on **Next.js (App Router)** with TypeScript. This is intentional for a student buildathon:

- **Zero unnecessary microservices:** Frontend UI, Route Handlers (API), transcript parsing, AI orchestration, and Geniffy integration live in one cohesive codebase with clean module boundaries (`src/lib/*`).
- **Server-side secrets:** OpenAI, YouTube, and Geniffy SDKs are instantiated exclusively in server-only modules.
- **Managed stateful services:** Supabase handles Authentication + PostgreSQL + Row Level Security (RLS); Geniffy handles persistent cross-session learner memory.

---

## 2. Layer Breakdown

### 2.1 Frontend Architecture (`src/app`, `src/components`)

- **Next.js App Router** with React Server Components (RSC) for initial authenticated data loading (Dashboard, Lecture list, Memory Dashboard) and Client Components for interactive study flows (Flashcard deck, Quiz runner, AI Tutor chat, File upload dropzone).
- **Styling & UI:** Tailwind CSS + dark-first design tokens (`#09090B` base, `#A3E635` lime accent) + accessible primitives (Radix/shadcn-style components).
- **Client State:** Minimal local React state for active quiz/flashcard sessions; server mutations via typed `fetch` calls to `/api/*` Route Handlers.

### 2.2 Server-Side API Architecture (`src/app/api/*`)

- Every API route:
  1. Verifies the authenticated Supabase user via `createServerClient()` (`supabase.auth.getUser()`).
  2. Validates request payloads with **Zod**.
  3. Enforces ownership checks (in addition to Supabase RLS).
  4. Returns consistent JSON envelopes `{ data, error }`.

### 2.3 Authentication (`src/lib/supabase/*`)

- **Supabase Auth** using `@supabase/ssr` with HTTP-only cookies.
- Middleware (`src/middleware.ts`) refreshes auth sessions and protects `/dashboard`, `/lectures/*`, `/memory`, `/revision`, and `/settings` routes.

### 2.4 Database Communication

- **Supabase PostgreSQL** accessed via `@supabase/ssr` server client using the user's JWT so **Row Level Security (RLS)** is enforced on every query.
- No separate ORM needed for MVP; typed Supabase client queries + SQL migrations in `supabase/migrations/` keep schema and types aligned.

### 2.5 Geniffy Communication (`src/lib/geniffy/*`)

- Centralized server-only service module wrapping the official `geniffy` TypeScript SDK (`new Geniffy()` reading `process.env.GENIFFY_API_KEY`).
- Maps each authenticated user to one isolated space: `client.space(\`lectureflow_user_\${userId}\`)`.
- Exposes internal methods: `spaceFor`, `remember`, `recall`, `getBriefing`, `forget`, `forgetAll`.

### 2.6 OpenAI Communication (`src/lib/ai/*`)

- Centralized server-only OpenAI client (`openai` SDK) using `zodResponseFormat` from `openai/helpers/zod` and `client.chat.completions.parse()`.
- Uses `gpt-4o-mini` for high-volume tasks (chunk summarization, flashcards, tutor) and `gpt-4o` (optional/configurable) for complex synthesis or conceptual grading.

### 2.7 Transcript Processing (`src/lib/transcripts/*`)

- Pure TypeScript parsers for `.srt`, `.vtt`, and `.txt` files plus YouTube URL/metadata helpers.
- Normalizes all inputs into `transcript_segments` (`segment_index`, `start_seconds`, `end_seconds`, `speaker`, `content`).

### 2.8 Background Processing Strategy (Buildathon-Realistic)

- **No Redis/BullMQ cluster required for MVP.**
- **Fast operations** (file upload, parsing, metadata fetch): Executed synchronously in the API route (< 2s).
- **LLM generation** (notes, flashcards, quiz): Executed in Next.js Route Handlers with explicit `lectures.status` state transitions (`generating` → `completed` / `failed`). Client polls `GET /api/lectures/[id]` every 2.5s while status is `generating` (or awaits the route response with `maxDuration = 60` on Vercel/Node).
- Modularized so if a job queue (e.g., Inngest/Trigger.dev) is needed post-MVP, only the trigger layer changes.

### 2.9 Error Handling & Data Flow

- External API failures (OpenAI rate limit, Geniffy transient error, YouTube quota) are caught, logged without PII/transcript dumps, mapped to safe HTTP status codes (`400`, `401`, `404`, `429`, `502`), and persisted on `lectures.error_message` when applicable so users can retry cleanly.

---

## 3. System Diagrams

### 3.1 Overall System Architecture

```mermaid
flowchart TB
    User["Learner Browser (Next.js Client)"] -->|"HTTPS / Auth Cookies"| NextApp["Next.js App Router (RSC + API Routes)"]
    NextApp -->|"JWT + RLS Queries"| SupabaseDB["Supabase (Auth + PostgreSQL)"]
    NextApp -->|"Structured Outputs (Zod)"| OpenAI["OpenAI API (chat.completions.parse)"]
    NextApp -->|"Server-Side SDK (GENIFFY_API_KEY)"| Geniffy["Geniffy Persistent Memory"]
    NextApp -->|"Metadata / Owner Captions"| YouTube["YouTube Data API v3"]
```

### 3.2 Lecture Processing Workflow

```mermaid
flowchart LR
    A["User Submits YouTube URL + Transcript/Notes"] --> B["Validate Input & Auth"]
    B --> C{"YouTube URL Provided?"}
    C -->|Yes| D["Fetch Metadata (videos.list / oEmbed)"]
    C -->|No| E["Create Lecture Record"]
    D --> E
    E --> F{"Transcript Source?"}
    F -->|"Upload .txt/.srt/.vtt"| G["Parse & Normalize Timestamps"]
    F -->|"Pasted Notes"| H["Split into Text Segments"]
    F -->|"Owner OAuth Captions"| I["Fetch via captions.download"]
    G --> J["Save lecture_sources & transcript_segments"]
    H --> J
    I --> J
    J --> K["Update lectures.status = 'ready'"]
```

### 3.3 AI Generation Workflow

```mermaid
flowchart TD
    A["Trigger Generate (Notes / Flashcards / Quiz)"] --> B["Set status = 'generating'"]
    B --> C["Load transcript_segments"]
    C --> D["Chunk Transcript (Token Budget)"]
    D --> E["Fetch Geniffy Briefing (Preferences & Weak Topics)"]
    E --> F["Call OpenAI chat.completions.parse + zodResponseFormat"]
    F --> G{"Zod Validation & Refusal Check"}
    G -->|Valid| H["Persist Notes / Flashcards / Quiz to Supabase"]
    G -->|Invalid / Transient Error| I["Retry (max 2) or Mark 'failed'"]
    H --> J["Set status = 'completed'"]
```

### 3.4 Personalized Learning Workflow

```mermaid
flowchart LR
    A["Learner Completes Quiz"] --> B["Score MCQ (Deterministic) & Conceptual (AI Rubric)"]
    B --> C["Save quiz_attempts"]
    C --> D["Update learning_progress (Mastery Score)"]
    D --> E{"Mastery < 60%?"}
    E -->|Yes| F["Create/Prioritize revision_tasks"]
    E -->|No| G["Mark Topic Developing/Mastered"]
    F --> H["Write Verified Outcome to Geniffy"]
    G --> H
    H --> I["Next Session: AI Tutor & Revision Planner Recall Context"]
```

### 3.5 Geniffy Memory Lifecycle

```mermaid
stateDiagram-v2
    [*] --> SpaceCreated: User signs up / first memory write
    SpaceCreated --> ActiveMemory: remember() explicit goal/pref or verified quiz outcome
    ActiveMemory --> Recalled: getBriefing() / recall() before AI Tutor or Revision
    Recalled --> ActiveMemory: New verified outcomes appended
    ActiveMemory --> Corrected: Preference or goal updated
    Corrected --> ActiveMemory
    ActiveMemory --> ItemForgotten: forget(userId, sourceId)
    ItemForgotten --> ActiveMemory
    ActiveMemory --> Purged: forgetAll(userId) via Memory Dashboard
    Purged --> [*]
```
