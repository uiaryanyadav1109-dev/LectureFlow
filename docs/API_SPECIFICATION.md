# LectureFlow — API Specification

All endpoints live under `/api/*` in Next.js App Router. Every protected route requires a valid Supabase Auth session cookie and validates inputs with **Zod**.

**Standard Error Envelope:**

```json
{
  "error": {
    "code": "VALIDATION_ERROR | UNAUTHORIZED | NOT_FOUND | RATE_LIMITED | UPSTREAM_ERROR",
    "message": "Human-readable description"
  }
}
```

---

## 1. Lectures & Metadata

### `GET /api/lectures`

- **Auth:** Required.
- **Response (`200`):** `{ lectures: Lecture[] }` (owned by `auth.uid()`, ordered by `created_at DESC`).

### `POST /api/lectures`

- **Auth:** Required.
- **Request Body:**
  ```json
  {
    "title": "Optional custom title",
    "sourceKind": "youtube | transcript_file | pasted_notes",
    "youtubeUrl": "https://www.youtube.com/watch?v=..."
  }
  ```
- **Behavior:** If `youtubeUrl` is provided, extracts `videoId` and fetches metadata via YouTube Data API v3 (or oEmbed fallback). Creates `lectures` row (`status: 'draft'`).
- **Response (`201`):** `{ lecture, metadataFetched: boolean, captionPolicyNotice?: string }`.
- **Errors:** `400` invalid YouTube URL, `401` unauthorized.

### `GET /api/lectures/[id]`

- **Auth:** Required (ownership enforced).
- **Response (`200`):** `{ lecture, sources, notes, flashcardDeck, quiz, segmentCount }`.
- **Errors:** `404` if not found or not owned by user.

### `DELETE /api/lectures/[id]`

- **Auth:** Required.
- **Response (`200`):** `{ deleted: true }`.

### `POST /api/lectures/youtube-metadata`

- **Auth:** Required.
- **Request Body:** `{ youtubeUrl: string }`.
- **Response (`200`):** `{ videoId, title, channelName, thumbnailUrl, durationSeconds, captionNote }`.

---

## 2. Transcript Upload & Processing

### `POST /api/lectures/[id]/transcript`

- **Auth:** Required.
- **Request Body:** `multipart/form-data` (file `.txt`/`.srt`/`.vtt`, max 5 MB) **OR** `application/json` `{ sourceType: "pasted_notes", text: string }`.
- **Behavior:** Validates size/UTF-8, parses into `NormalizedSegment[]`, saves `lecture_sources` + `transcript_segments`, updates `lectures.status = 'ready'`.
- **Response (`200`):** `{ lectureId, status: "ready", segmentCount, hasTimestamps }`.
- **Errors:** `400` unsupported format / empty text / > 5 MB, `404` lecture not found.

---

## 3. AI Learning Generation

### `POST /api/lectures/[id]/generate`

- **Auth:** Required.
- **Request Body:**
  ```json
  {
    "targets": ["notes", "flashcards", "quiz"]
  }
  ```
- **Behavior:** Sets `status = 'generating'`, fetches Geniffy briefing (`getBriefing`), runs OpenAI `chat.completions.parse` with `zodResponseFormat`, persists `learning_notes`, `flashcard_decks` + `flashcards`, and `quizzes` + `quiz_questions`, sets `status = 'completed'`.
- **Response (`200`):** `{ status: "completed", notesId, deckId, quizId }`.
- **Errors:** `409` no transcript segments yet, `429` rate limit, `502` upstream AI error (sets `status = 'failed'`).

---

## 4. Flashcards

### `GET /api/lectures/[id]/flashcards`

- **Auth:** Required.
- **Response (`200`):** `{ deck, cards: Flashcard[] }`.

### `PATCH /api/flashcards/[cardId]`

- **Auth:** Required.
- **Request Body:** `{ masteryStatus: "unseen" | "review" | "known" }`.
- **Response (`200`):** `{ card }`.

---

## 5. Quizzes & Attempts

### `GET /api/lectures/[id]/quiz`

- **Auth:** Required.
- **Response (`200`):** `{ quiz, questions: QuizQuestion[] }` (omits `correct_answer` until submitted if desired, or includes for client review after submit).

### `POST /api/quizzes/[quizId]/attempts`

- **Auth:** Required.
- **Request Body:**
  ```json
  {
    "answers": [{ "questionId": "uuid", "userAnswer": "A" }]
  }
  ```
- **Behavior:** Grades MCQs deterministically and conceptual answers via OpenAI rubric; saves `quiz_attempts`; upserts `learning_progress`; creates `revision_tasks` for topics < 60%; writes verified quiz outcome + weak/strong topics to Geniffy via `remember()`.
- **Response (`201`):** `{ attempt, topicUpdates, revisionTasksCreated, geniffySynced }`.

---

## 6. AI Tutor

### `POST /api/lectures/[id]/tutor`

- **Auth:** Required.
- **Request Body:**
  ```json
  {
    "question": "Why does attention scale by sqrt(d_k)?",
    "history": [{ "role": "user" | "assistant", "content": "..." }]
  }
  ```
- **Behavior:** Runs FTS over `transcript_segments` for lecture grounding + calls Geniffy `getBriefing(userId, question)` + calls OpenAI `TutorResponseSchema`.
- **Response (`200`):** `{ answer, citations, beyondLectureContextUsed, followUpQuestions }`.

---

## 7. Learning Progress & Revision Planner

### `GET /api/progress`

- **Auth:** Required.
- **Response (`200`):** `{ stats, topicProgress: LearningProgress[], recentAttempts: QuizAttempt[] }`.

### `GET /api/revision`

- **Auth:** Required.
- **Response (`200`):** `{ tasks: RevisionTask[], geniffyRecommendations: string }`.

### `PATCH /api/revision/[taskId]`

- **Auth:** Required.
- **Request Body:** `{ status: "pending" | "completed" | "dismissed" }`.
- **Behavior:** Updates task; if `completed`, logs `revision_history` to Geniffy via `remember()`.
- **Response (`200`):** `{ task }`.

---

## 8. Preferences & Geniffy Memory Controls

### `GET /api/preferences` & `PUT /api/preferences`

- **Auth:** Required.
- **PUT Body:** `{ explanationStyle, difficultyLevel, sessionMinutes, learningGoals }`.
- **Behavior:** Upserts `learner_preferences` in Supabase and writes explicit preference/goal updates to Geniffy via `remember()`.

### `GET /api/memory`

- **Auth:** Required.
- **Behavior:** Queries the authenticated user's Geniffy space (`space.memories.list`) plus `learner_preferences` and `memory_events` from Supabase.
- **Response (`200`):** `{ data: MemoryOverviewData }`.

### `POST /api/memory/search`

- **Auth:** Required.
- **Request Body:** `{ query: string, category?: MemoryCategory, limit?: number }`.
- **Response (`200`):** `{ data: { results: NormalizedMemoryItem[] } }`.

### `POST /api/memory/preferences`

- **Auth:** Required.
- **Request Body:** `{ explanationStyle, difficultyLevel, sessionMinutes, learningGoals, preferredLanguage?, explicitInstruction? }`.
- **Behavior:** Upserts `learner_preferences` in Supabase and syncs confirmed preferences/goals to Geniffy.
- **Response (`200`):** `{ data: { preferencesSaved: true, geniffySynced: boolean, geniffyError: string | null } }`.

### `POST /api/memory/forget`

- **Auth:** Required.
- **Request Body:** `{ memoryId?: number, sourceId?: string }`.
- **Behavior:** Deletes individual memory (`space.memories.delete(memoryId)` or `space.sources.delete(sourceId)`).
- **Response (`200`):** `{ data: { deleted: true } }`.

### `DELETE /api/memory` ("Forget Me")

- **Auth:** Required.
- **Request Body:** `{ confirm: "FORGET_ALL" }`.
- **Behavior:** Calls `client.forgetSpace(spaceId)` to erase the user's Geniffy space and clears `learning_goals` in `learner_preferences`.
- **Response (`200`):** `{ data: { purged: true } }`.


---

## Phase 9: Revision Planner & Learning Analytics Endpoints

All Phase 9 endpoints require an authenticated Supabase session (`401 UNAUTHORIZED` otherwise) and enforce user ownership.

- **`GET /api/revision`:** Returns `{ goals, todayIso, todayTasks, overdueTasks, upcomingTasks, allTasks, remainingTodayMinutes }`.
- **`GET /api/revision/goals` & `POST /api/revision/goals`:** Lists or creates/updates a `study_goals` record (validated with `studyGoalSchema`, writes confirmed goal to Geniffy).
- **`POST /api/revision/generate`:** Runs deterministic prioritization & scheduling (`generateScheduleSchema`) using quiz, flashcard, exam, and Geniffy context.
- **`PATCH /api/revision/[taskId]`:** Updates task `status` (`pending | completed | skipped | dismissed`), `scheduledDate`, `recommendedMinutes`, `priority`, or `sortOrder` (records completed task in Geniffy).
- **`GET /api/study-sessions` & `POST /api/study-sessions`:** Fetches active session or starts a new session (`409 ACTIVE_SESSION_EXISTS` if one is already active).
- **`POST /api/study-sessions/[id]/end`:** Ends an active session and computes server-validated `duration_seconds`.
- **`GET /api/analytics?range=7d|30d|90d|all&tz=<IANA>`:** Returns real activity overview metrics, Recharts trend series, timezone-aware streaks, and conservative topic performance evaluation.
