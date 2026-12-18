# LectureFlow — Geniffy Persistent Memory Integration Plan

## 1. Role in LectureFlow

Geniffy is a **core architectural pillar**, not an optional chatbot add-on. Every authenticated learner has an isolated persistent memory space that bridges sessions, lectures, quizzes, and AI Tutor interactions.

---

## 2. Verified SDK Details & Constraints (`geniffy@0.8.0`)

Verified directly against installed `geniffy@0.8.0` (`node_modules/geniffy/dist/index.d.ts`):

- **Package:** `geniffy` (`npm install geniffy`).
- **Authentication:** `new Geniffy({ apiKey, timeout, maxRetries })` reads `process.env.GENIFFY_API_KEY` on the server (`src/lib/geniffy/client.ts`). **Never expose `GENIFFY_API_KEY` in client components or `NEXT_PUBLIC_*` env vars.**
- **Space Isolation:** `const space = client.space(\`lectureflow_user_\${userId}\`)` isolates each learner's memory space (max 128 chars).
- **Verified Space & Client Methods:**
  - `space.memories.add({ text, title, externalId, labels })` — adds a memory with structured `labels` (`Record<string, string>`) and optional `externalId` for deduplication.
  - `space.memories.list({ kind, labels, limit })` — lists stored memories (`MemoryPage { memories, counts, total, next }`).
  - `space.memories.delete(memoryId: number)` — permanently deletes an individual memory by numeric ID.
  - `space.sources.delete(sourceId: string)` — deletes a source and what only it taught.
  - `space.briefing({ cue, project, budgetChars })` — fast read-only prompt briefing tailored to a cue.
  - `space.search(q, { limit, kind, labels })` — semantic search across stored memories.
  - `client.forgetSpace(spaceId)` — erases everything held for a user's space.
- **Typed Error Handling:** SDK throws `GeniffyError` subclasses (`AuthenticationError`, `RateLimitError`, `UsageLimitError`, `NotFoundError`, `BadRequestError`, `UnreadableError`, `APIConnectionError`, `InternalServerError`), mapped safely in `mapGeniffyError()`.
- **Retries:** The SDK automatically retries reads and deletes on network errors, 408, 429, and 5xx, and retries `add` only on 429 so a retry never saves a note twice.

---

## 3. Centralized Service Interface (`src/lib/geniffy/memory-service.ts`)

All application code interacts with Geniffy **only** through this server-side module:

```typescript
export type MemoryCategory =
  | "learning_preference"
  | "learning_goal"
  | "verified_strength"
  | "verified_weakness"
  | "quiz_outcome"
  | "revision_history"
  | "study_preference";

export interface RememberMetadata {
  category: MemoryCategory;
  lectureId?: string;
  topic?: string;
  verifiedAt: string; // ISO timestamp
}

// Internal LectureFlow service interface:
export function spaceFor(userId: string);
export async function remember(
  userId: string,
  content: string,
  metadata: RememberMetadata
): Promise<{ sourceId: string }>;
export async function recall(userId: string, query: string): Promise<MemorySearchResult[]>;
export async function getBriefing(userId: string, cue: string): Promise<string>;
export async function forget(userId: string, sourceId: string): Promise<void>;
export async function forgetAll(userId: string): Promise<void>;
```

---

## 4. Memory Categories & Write Rules

| Category              | When Written                           | Example Content                                                                      |
| :-------------------- | :------------------------------------- | :----------------------------------------------------------------------------------- |
| `learning_preference` | User updates Settings                  | _"Learner prefers intuitive analogies before formal mathematical proofs."_           |
| `learning_goal`       | User sets/updates Goals                | _"Learner goal: Master Transformer attention mechanisms for CS224N."_                |
| `verified_strength`   | Quiz mastery ≥ 80% on topic            | _"Verified strength: Scored 90% on Eigenvalues in 'Linear Algebra Lec 4'."_          |
| `verified_weakness`   | Quiz mastery < 60% on topic            | _"Verified weakness: Scored 40% on Dynamic Programming Memoization."_                |
| `quiz_outcome`        | Every completed quiz attempt           | _"Quiz completed on 'Intro to React Hooks': 75% overall; missed useEffect cleanup."_ |
| `revision_history`    | User completes a `revision_tasks` item | _"Completed revision task on Backpropagation Chain Rule on 2026-12-18."_             |
| `study_preference`    | User sets session length/difficulty    | _"Prefers 30-minute study sessions at intermediate difficulty."_                     |

### Strict Guardrails

1. **Verified Outcomes & Explicit Statements Only:** Never write speculative AI inferences (e.g., _"User seems confused about X"_ from a single chat message) as permanent memory.
2. **No Sensitive PII:** Do not send passwords, email addresses, payment info, or full raw lecture transcripts into Geniffy—only concise, structured learner facts.
3. **Graceful Degradation:** If Geniffy is temporarily unreachable, LectureFlow logs a warning, sets `quiz_attempts.geniffy_synced = false`, and continues serving the core study UI using PostgreSQL data.

---

## 5. Memory Lifecycle Diagram

```mermaid
sequenceDiagram
    participant U as Learner
    participant API as Next.js API Route
    participant DB as Supabase Postgres
    participant G as Geniffy Space (lectureflow_user_id)

    Note over U,G: Session 1 — Preference & Quiz
    U->>API: Save Preferences & Goals
    API->>DB: Upsert learner_preferences
    API->>G: remember(userId, "[learning_preference] ...", meta)

    U->>API: Submit Quiz Attempt
    API->>DB: Save quiz_attempts & learning_progress
    API->>G: remember(userId, "[quiz_outcome] ...", meta)

    Note over U,G: Session 2 — New Lecture AI Tutor
    U->>API: Ask AI Tutor question
    API->>G: getBriefing(userId, question)
    G-->>API: Returns preferences + weak topics + goals
    API->>U: Grounded, personalized explanation

    Note over U,G: Memory Control
    U->>API: Click "Forget" or "Forget Me"
    API->>G: forget(userId, sourceId) / forgetAll(userId)
    G-->>API: Confirmed removed
```

---

## 6. Test Strategy for Geniffy Integration

- **Unit Tests (Mocked SDK):** Verify `spaceFor(userId)` formats `lectureflow_user_<userId>`, `remember()` formats category tags and metadata, and `getBriefing()` degrades gracefully (returns empty string, never crashes) on SDK errors.
- **Integration Tests (Test Space):** Write a preference + quiz outcome to a disposable test space → verify `getBriefing()` / `recall()` returns it → call `forget()` → verify removal.
- **Security Tests:** Confirm `GENIFFY_API_KEY` is never bundled in client JS and API routes enforce `auth.uid()` before calling `spaceFor(user.id)`.
