# LectureFlow — Testing Strategy

## 1. Testing Pyramid & Tooling

- **Unit & Integration Tests:** **Vitest** (fast TypeScript test runner compatible with Next.js modules and Zod schemas).
- **End-to-End (E2E) Tests:** **Playwright** for critical user journeys in a real browser.
- **Database / RLS Verification:** SQL/Vitest integration tests against a local or staging Supabase project.

---

## 2. Unit Tests (`tests/unit/`)

1. **Transcript Parsing (`transcripts.test.ts`):**
   - `.srt` parsing: multi-line cues, `HH:MM:SS,mmm` timestamps, HTML tag stripping, speaker extraction.
   - `.vtt` parsing: `WEBVTT` header, `NOTE` block skipping, `<v Speaker>` tag extraction, `MM:SS.mmm` timings.
   - `.txt` & pasted notes: inline `[04:12]` timestamp detection, untimestamped chunking, empty/oversized/binary rejection.
2. **AI Structured Output Validation (`ai-schemas.test.ts`):**
   - Valid payloads pass `LectureNotesOutputSchema`, `FlashcardDeckOutputSchema`, `QuizOutputSchema`, and `TutorResponseSchema`.
   - Malformed payloads (e.g., MCQ with 3 options instead of 4, missing `topicTag`) are rejected cleanly.
   - Refusal handling (`message.refusal !== null` or `parsed === null`) triggers safe error handling without persisting partial records.
3. **Quiz Scoring & Progress Calculation (`quiz-scoring.test.ts`):**
   - Deterministic MCQ grading accuracy.
   - Mastery score aggregation (`< 60%` → `weak`, `60–79%` → `developing`, `≥ 80%` → `mastered`).
   - Revision task creation triggered for weak topics.
4. **Geniffy Service Wrapper (`geniffy-service.test.ts`):**
   - `spaceFor(userId)` always produces `lectureflow_user_<userId>`.
   - `remember()` formats category and verified metadata.
   - `getBriefing()` returns `""` on mocked SDK timeout/error instead of crashing AI Tutor.
5. **Authentication Validation & Route Protection (`auth-validation.test.ts`, `auth-middleware.test.ts`):**
   - Validates Sign Up (password strength, confirmation match, terms agreement), Login, Forgot Password, Reset Password, and Profile Update Zod schemas.
   - Verifies `updateSession` redirects unauthenticated requests from `/dashboard` to `/login?redirectTo=...` and redirects authenticated users away from `/login`.

---

## 3. Integration Tests (`tests/integration/`)

1. **Flashcard Generation & Persistence:**
   - Mock OpenAI `chat.completions.parse` → call generation service → verify `flashcard_decks` and `flashcards` rows created with valid `user_id` and `lecture_id`.
2. **Geniffy Write, Recall & Delete (Live Test Space or Mocked Transport):**
   - Write a `learning_preference` and `quiz_outcome` to `lectureflow_user_test_<uuid>`.
   - Call `getBriefing` / `recall` and verify the written facts are returned.
   - Call `forget` on a specific `sourceId` and `forgetAll` on the space, verifying subsequent `recall` returns empty.
3. **RLS & User Data Isolation (`rls-isolation.test.ts`):**
   - Create User A and User B in Supabase test environment.
   - User A creates a lecture, notes, and quiz attempt.
   - Querying with User B's JWT must return `0` rows for User A's `lectures`, `transcript_segments`, `learning_notes`, `quiz_attempts`, and `learning_progress`.
4. **Unauthorized API Requests (`api-auth.test.ts`):**
   - Unauthenticated requests to `/api/lectures`, `/api/memory`, `/api/quizzes/[id]/attempts`, and `/api/lectures/[id]/tutor` must all return `401 Unauthorized`.

---

## 4. End-to-End (E2E) Tests (`tests/e2e/`)

1. **Core Study Loop:**
   - Sign up / sign in → import lecture via `.srt` upload → generate notes, flashcards, and quiz → complete quiz → verify weak topic appears on Dashboard and Revision Planner.
2. **Cross-Session Personalization:**
   - Set explanation preference ("intuitive analogies") and complete a quiz with a weak topic → open a second lecture → ask AI Tutor a question → verify Geniffy briefing is fetched and response reflects personalized context.
3. **Memory Inspection & Forget Me:**
   - Open `/memory` → verify stored memories are visible → delete one memory → click "Forget Me" with confirmation → verify space is cleared.
