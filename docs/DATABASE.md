# LectureFlow — Database Design (Supabase PostgreSQL)

## 1. Design Principles

- **Normalized Relational Schema:** Avoids storing redundant copies of large transcripts or generated study artifacts.
- **UUID Primary Keys:** Every table uses `uuid` (`gen_random_uuid()`), preventing sequential ID enumeration.
- **Strict User Ownership:** Every user-owned table carries `user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE` (or inherits ownership via a parent foreign key enforced in RLS).
- **Row Level Security (RLS):** Enabled on all 13 tables so queries using the user's Supabase JWT can only access their own rows.

---

## 2. Entity-Relationship Diagram

```mermaid
erDiagram
    profiles ||--o| learner_preferences : has
    profiles ||--o{ lectures : owns
    profiles ||--o{ learning_progress : tracks
    profiles ||--o{ revision_tasks : schedules

    lectures ||--o{ lecture_sources : ingests
    lectures ||--o{ transcript_segments : contains
    lectures ||--o| learning_notes : generates
    lectures ||--o{ flashcard_decks : generates
    lectures ||--o{ quizzes : generates
    lectures ||--o{ revision_tasks : links

    flashcard_decks ||--o{ flashcards : contains
    quizzes ||--o{ quiz_questions : contains
    quizzes ||--o{ quiz_attempts : records
```

---

## 3. Table Specifications

### 3.1 `profiles`

Stores public/app-level learner profile data linked 1:1 with `auth.users`.

| Column             | Type          | Constraints / Default                                     | Notes                     |
| :----------------- | :------------ | :-------------------------------------------------------- | :------------------------ |
| `id`               | `uuid`        | `PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE` | Matches Supabase Auth UID |
| `email`            | `text`        | `NOT NULL`                                                | Synced from auth          |
| `full_name`        | `text`        | `NULL`                                                    | Display name              |
| `avatar_url`       | `text`        | `NULL`                                                    | Profile image             |
| `geniffy_space_id` | `text`        | `NOT NULL UNIQUE`                                         | `lectureflow_user_<id>`   |
| `created_at`       | `timestamptz` | `NOT NULL DEFAULT now()`                                  |                           |
| `updated_at`       | `timestamptz` | `NOT NULL DEFAULT now()`                                  |                           |

- **Indexes:** `PRIMARY KEY (id)`, `UNIQUE (geniffy_space_id)`.

---

### 3.2 `learner_preferences`

Stores explicit study preferences and learning goals (also mirrored to Geniffy).

| Column              | Type          | Constraints / Default                                         | Notes                                                                                                    |
| :------------------ | :------------ | :------------------------------------------------------------ | :------------------------------------------------------------------------------------------------------- |
| `id`                | `uuid`        | `PRIMARY KEY DEFAULT gen_random_uuid()`                       |                                                                                                          |
| `user_id`           | `uuid`        | `NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE` | 1:1 per user                                                                                             |
| `explanation_style` | `text`        | `NOT NULL DEFAULT 'intuitive_analogies'`                      | `CHECK (explanation_style IN ('intuitive_analogies','concise_bullet','step_by_step','rigorous_formal'))` |
| `difficulty_level`  | `text`        | `NOT NULL DEFAULT 'intermediate'`                             | `CHECK (difficulty_level IN ('beginner','intermediate','advanced'))`                                     |
| `session_minutes`   | `integer`     | `NOT NULL DEFAULT 30`                                         | `CHECK (session_minutes BETWEEN 5 AND 180)`                                                              |
| `learning_goals`    | `jsonb`       | `NOT NULL DEFAULT '[]'::jsonb`                                | Array of goal strings                                                                                    |
| `updated_at`        | `timestamptz` | `NOT NULL DEFAULT now()`                                      |                                                                                                          |

- **Indexes:** `UNIQUE (user_id)`.

---

### 3.3 `lectures`

Core lecture entity representing a YouTube video or user-uploaded study session.

| Column             | Type          | Constraints / Default                                  | Notes                                                                                |
| :----------------- | :------------ | :----------------------------------------------------- | :----------------------------------------------------------------------------------- |
| `id`               | `uuid`        | `PRIMARY KEY DEFAULT gen_random_uuid()`                |                                                                                      |
| `user_id`          | `uuid`        | `NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE` | Owner                                                                                |
| `title`            | `text`        | `NOT NULL`                                             | Video or user-given title                                                            |
| `source_kind`      | `text`        | `NOT NULL`                                             | `CHECK (source_kind IN ('youtube','transcript_file','pasted_notes'))`                |
| `youtube_video_id` | `text`        | `NULL`                                                 | 11-char ID if YouTube                                                                |
| `youtube_url`      | `text`        | `NULL`                                                 | Canonical URL                                                                        |
| `channel_name`     | `text`        | `NULL`                                                 | YouTube channel                                                                      |
| `thumbnail_url`    | `text`        | `NULL`                                                 | Video thumbnail                                                                      |
| `duration_seconds` | `integer`     | `NULL`                                                 | `CHECK (duration_seconds IS NULL OR duration_seconds >= 0)`                          |
| `status`           | `text`        | `NOT NULL DEFAULT 'draft'`                             | `CHECK (status IN ('draft','processing','ready','generating','completed','failed'))` |
| `error_message`    | `text`        | `NULL`                                                 | Safe user-facing error                                                               |
| `created_at`       | `timestamptz` | `NOT NULL DEFAULT now()`                               |                                                                                      |
| `updated_at`       | `timestamptz` | `NOT NULL DEFAULT now()`                               |                                                                                      |

- **Indexes:** `idx_lectures_user_created (user_id, created_at DESC)`, `idx_lectures_user_status (user_id, status)`.

---

### 3.4 `lecture_sources`

Tracks metadata of raw uploaded files or pasted notes (without duplicating segment rows).

| Column              | Type          | Constraints / Default                                  | Notes                                                                          |
| :------------------ | :------------ | :----------------------------------------------------- | :----------------------------------------------------------------------------- |
| `id`                | `uuid`        | `PRIMARY KEY DEFAULT gen_random_uuid()`                |                                                                                |
| `lecture_id`        | `uuid`        | `NOT NULL REFERENCES lectures(id) ON DELETE CASCADE`   | Parent lecture                                                                 |
| `user_id`           | `uuid`        | `NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE` | Owner                                                                          |
| `source_type`       | `text`        | `NOT NULL`                                             | `CHECK (source_type IN ('srt','vtt','txt','pasted_notes','youtube_captions'))` |
| `original_filename` | `text`        | `NULL`                                                 | Sanitized filename                                                             |
| `byte_size`         | `integer`     | `NOT NULL DEFAULT 0`                                   | `CHECK (byte_size >= 0 AND byte_size <= 5242880)` (5 MB max)                   |
| `language_code`     | `text`        | `NOT NULL DEFAULT 'en'`                                | BCP-47 tag                                                                     |
| `has_timestamps`    | `boolean`     | `NOT NULL DEFAULT false`                               | True for SRT/VTT/captions                                                      |
| `created_at`        | `timestamptz` | `NOT NULL DEFAULT now()`                               |                                                                                |

- **Indexes:** `idx_lecture_sources_lecture (lecture_id)`.

---

### 3.5 `transcript_segments`

Normalized, timestamped segments used as the single source of truth for AI generation and AI Tutor grounding.

| Column          | Type      | Constraints / Default                                  | Notes                            |
| :-------------- | :-------- | :----------------------------------------------------- | :------------------------------- |
| `id`            | `uuid`    | `PRIMARY KEY DEFAULT gen_random_uuid()`                |                                  |
| `lecture_id`    | `uuid`    | `NOT NULL REFERENCES lectures(id) ON DELETE CASCADE`   |                                  |
| `user_id`       | `uuid`    | `NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE` |                                  |
| `segment_index` | `integer` | `NOT NULL`                                             | 0-based order                    |
| `start_seconds` | `integer` | `NULL`                                                 | Nullable for untimestamped notes |
| `end_seconds`   | `integer` | `NULL`                                                 |                                  |
| `speaker`       | `text`    | `NULL`                                                 | Optional speaker label           |
| `content`       | `text`    | `NOT NULL`                                             | Cleaned segment text             |

- **Constraints:** `UNIQUE (lecture_id, segment_index)`.
- **Indexes:** `idx_segments_lecture_order (lecture_id, segment_index)`, GIN full-text index `idx_segments_fts ON transcript_segments USING gin(to_tsvector('english', content))` for fast AI Tutor grounding.

---

### 3.6 `learning_notes`

Stores the structured AI-generated summaries, topic-wise notes, definitions, and examples (1:1 per lecture).

| Column             | Type          | Constraints / Default                                       | Notes                                                                                    |
| :----------------- | :------------ | :---------------------------------------------------------- | :--------------------------------------------------------------------------------------- |
| `id`               | `uuid`        | `PRIMARY KEY DEFAULT gen_random_uuid()`                     |                                                                                          |
| `lecture_id`       | `uuid`        | `NOT NULL UNIQUE REFERENCES lectures(id) ON DELETE CASCADE` | 1:1 with lecture                                                                         |
| `user_id`          | `uuid`        | `NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE`      |                                                                                          |
| `detailed_summary` | `text`        | `NOT NULL`                                                  | Multi-paragraph overview                                                                 |
| `short_summary`    | `jsonb`       | `NOT NULL`                                                  | Array of 5–8 revision bullets                                                            |
| `topics`           | `jsonb`       | `NOT NULL`                                                  | Array of `{ title, start_seconds, end_seconds, summary, definitions[], key_concepts[] }` |
| `model_used`       | `text`        | `NOT NULL`                                                  | e.g., `gpt-4o-mini`                                                                      |
| `created_at`       | `timestamptz` | `NOT NULL DEFAULT now()`                                    |                                                                                          |

- **Indexes:** `UNIQUE (lecture_id)`, `idx_notes_user (user_id)`.

---

### 3.7 `flashcard_decks`

Groups flashcards for a lecture.

| Column       | Type          | Constraints / Default                                  | Notes        |
| :----------- | :------------ | :----------------------------------------------------- | :----------- |
| `id`         | `uuid`        | `PRIMARY KEY DEFAULT gen_random_uuid()`                |              |
| `lecture_id` | `uuid`        | `NOT NULL REFERENCES lectures(id) ON DELETE CASCADE`   |              |
| `user_id`    | `uuid`        | `NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE` |              |
| `title`      | `text`        | `NOT NULL`                                             | Deck title   |
| `card_count` | `integer`     | `NOT NULL DEFAULT 0`                                   | Cached count |
| `created_at` | `timestamptz` | `NOT NULL DEFAULT now()`                               |              |

- **Indexes:** `idx_decks_lecture (lecture_id)`, `idx_decks_user (user_id)`.

---

### 3.8 `flashcards`

Individual flashcards inside a deck.

| Column             | Type      | Constraints / Default                                       | Notes                                                   |
| :----------------- | :-------- | :---------------------------------------------------------- | :------------------------------------------------------ |
| `id`               | `uuid`    | `PRIMARY KEY DEFAULT gen_random_uuid()`                     |                                                         |
| `deck_id`          | `uuid`    | `NOT NULL REFERENCES flashcard_decks(id) ON DELETE CASCADE` |                                                         |
| `user_id`          | `uuid`    | `NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE`      |                                                         |
| `front`            | `text`    | `NOT NULL`                                                  | Question / term                                         |
| `back`             | `text`    | `NOT NULL`                                                  | Answer / definition                                     |
| `hint`             | `text`    | `NULL`                                                      | Optional hint                                           |
| `topic_tag`        | `text`    | `NOT NULL`                                                  | Links to topic mastery                                  |
| `difficulty`       | `text`    | `NOT NULL DEFAULT 'medium'`                                 | `CHECK (difficulty IN ('easy','medium','hard'))`        |
| `source_timestamp` | `integer` | `NULL`                                                      | Seconds in lecture                                      |
| `mastery_status`   | `text`    | `NOT NULL DEFAULT 'unseen'`                                 | `CHECK (mastery_status IN ('unseen','review','known'))` |

- **Indexes:** `idx_flashcards_deck (deck_id)`, `idx_flashcards_user_topic (user_id, topic_tag)`.

---

### 3.9 `quizzes`

Quiz container for a lecture.

| Column           | Type          | Constraints / Default                                  | Notes |
| :--------------- | :------------ | :----------------------------------------------------- | :---- |
| `id`             | `uuid`        | `PRIMARY KEY DEFAULT gen_random_uuid()`                |       |
| `lecture_id`     | `uuid`        | `NOT NULL REFERENCES lectures(id) ON DELETE CASCADE`   |       |
| `user_id`        | `uuid`        | `NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE` |       |
| `title`          | `text`        | `NOT NULL`                                             |       |
| `question_count` | `integer`     | `NOT NULL DEFAULT 0`                                   |       |
| `created_at`     | `timestamptz` | `NOT NULL DEFAULT now()`                               |       |

- **Indexes:** `idx_quizzes_lecture (lecture_id)`, `idx_quizzes_user (user_id)`.

---

### 3.10 `quiz_questions`

Individual MCQ or conceptual questions belonging to a quiz.

| Column             | Type      | Constraints / Default                                  | Notes                                           |
| :----------------- | :-------- | :----------------------------------------------------- | :---------------------------------------------- |
| `id`               | `uuid`    | `PRIMARY KEY DEFAULT gen_random_uuid()`                |                                                 |
| `quiz_id`          | `uuid`    | `NOT NULL REFERENCES quizzes(id) ON DELETE CASCADE`    |                                                 |
| `user_id`          | `uuid`    | `NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE` |                                                 |
| `question_index`   | `integer` | `NOT NULL`                                             | Order in quiz                                   |
| `question_type`    | `text`    | `NOT NULL`                                             | `CHECK (question_type IN ('mcq','conceptual'))` |
| `prompt`           | `text`    | `NOT NULL`                                             | Question text                                   |
| `options`          | `jsonb`   | `NULL`                                                 | 4 options for MCQ; NULL for conceptual          |
| `correct_answer`   | `text`    | `NOT NULL`                                             | Option key (`A`-`D`) or model answer            |
| `explanation`      | `text`    | `NOT NULL`                                             | Detailed explanation                            |
| `topic_tag`        | `text`    | `NOT NULL`                                             | Topic for mastery tracking                      |
| `source_timestamp` | `integer` | `NULL`                                                 | Grounding timestamp                             |

- **Constraints:** `UNIQUE (quiz_id, question_index)`.
- **Indexes:** `idx_questions_quiz (quiz_id)`.

---

### 3.11 `quiz_attempts`

Stores verified learner quiz submissions and per-question grading results.

| Column           | Type          | Constraints / Default                                  | Notes                                                                |
| :--------------- | :------------ | :----------------------------------------------------- | :------------------------------------------------------------------- |
| `id`             | `uuid`        | `PRIMARY KEY DEFAULT gen_random_uuid()`                |                                                                      |
| `quiz_id`        | `uuid`        | `NOT NULL REFERENCES quizzes(id) ON DELETE CASCADE`    |                                                                      |
| `user_id`        | `uuid`        | `NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE` |                                                                      |
| `score_percent`  | `integer`     | `NOT NULL`                                             | `CHECK (score_percent BETWEEN 0 AND 100)`                            |
| `answers`        | `jsonb`       | `NOT NULL`                                             | Array of `{ question_id, user_answer, is_correct, score, feedback }` |
| `weak_topics`    | `jsonb`       | `NOT NULL DEFAULT '[]'::jsonb`                         | Topics missed in this attempt                                        |
| `geniffy_synced` | `boolean`     | `NOT NULL DEFAULT false`                               | Whether outcome was written to Geniffy                               |
| `completed_at`   | `timestamptz` | `NOT NULL DEFAULT now()`                               |                                                                      |

- **Indexes:** `idx_attempts_user_time (user_id, completed_at DESC)`, `idx_attempts_quiz (quiz_id)`.

---

### 3.12 `learning_progress`

Aggregated per-user, per-topic mastery state across all lectures.

| Column            | Type          | Constraints / Default                                  | Notes                                                |
| :---------------- | :------------ | :----------------------------------------------------- | :--------------------------------------------------- |
| `id`              | `uuid`        | `PRIMARY KEY DEFAULT gen_random_uuid()`                |                                                      |
| `user_id`         | `uuid`        | `NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE` |                                                      |
| `topic_name`      | `text`        | `NOT NULL`                                             | Normalized topic label                               |
| `attempts_count`  | `integer`     | `NOT NULL DEFAULT 0`                                   |                                                      |
| `correct_count`   | `integer`     | `NOT NULL DEFAULT 0`                                   |                                                      |
| `mastery_score`   | `integer`     | `NOT NULL DEFAULT 0`                                   | `CHECK (mastery_score BETWEEN 0 AND 100)`            |
| `status`          | `text`        | `NOT NULL DEFAULT 'developing'`                        | `CHECK (status IN ('weak','developing','mastered'))` |
| `last_studied_at` | `timestamptz` | `NOT NULL DEFAULT now()`                               |                                                      |

- **Constraints:** `UNIQUE (user_id, topic_name)`.
- **Indexes:** `idx_progress_user_status (user_id, status)`.

---

### 3.13 `revision_tasks`

Actionable revision queue generated from weak topics and Geniffy context.

| Column       | Type          | Constraints / Default                                  | Notes                                                   |
| :----------- | :------------ | :----------------------------------------------------- | :------------------------------------------------------ |
| `id`         | `uuid`        | `PRIMARY KEY DEFAULT gen_random_uuid()`                |                                                         |
| `user_id`    | `uuid`        | `NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE` |                                                         |
| `lecture_id` | `uuid`        | `NULL REFERENCES lectures(id) ON DELETE SET NULL`      | Optional lecture link                                   |
| `topic_name` | `text`        | `NOT NULL`                                             | Target topic                                            |
| `reason`     | `text`        | `NOT NULL`                                             | Why recommended                                         |
| `priority`   | `text`        | `NOT NULL DEFAULT 'medium'`                            | `CHECK (priority IN ('high','medium','low'))`           |
| `due_date`   | `date`        | `NOT NULL DEFAULT CURRENT_DATE`                        |                                                         |
| `status`     | `text`        | `NOT NULL DEFAULT 'pending'`                           | `CHECK (status IN ('pending','completed','dismissed'))` |
| `created_at` | `timestamptz` | `NOT NULL DEFAULT now()`                               |                                                         |

- **Indexes:** `idx_revision_user_due (user_id, status, due_date)`.

---

### 3.14 `memory_profiles` & `memory_events` (`002_memory_tables.sql`)

Added in Phase 4 to track per-user Geniffy space status (`active | degraded | cleared`) and non-sensitive memory operation audit events (`add | delete_item | forget_space | sync_preferences`) without storing raw memory payloads or secrets. Both enforce `auth.uid() = user_id` via RLS.

---

### 3.15 Private Storage & Lecture States (`003_lectures_storage.sql`)

Added in Phase 5: expands `lectures.status` (`draft | validating | uploading | processing | needs_transcript | ready | generating | completed | failed`), adds `description` on `lectures`, adds `mime_type`, `storage_path`, and `content_hash` on `lecture_sources`, and provisions the private `lecture-sources` Supabase Storage bucket (5 MB limit) with user-folder RLS (`auth.uid()::text = (storage.foldername(name))[1]`).

---

### 3.16 AI Generation Tables (`004_ai_generations.sql`)

Added in Phase 6: `lecture_summaries` (`short` & `detailed`), `lecture_topics` (with verified `source_segment_indices`, timestamps, and `importance_evidence`), and `generation_jobs` (with partial unique index `idx_generation_jobs_active_unique` preventing duplicate concurrent jobs). All three enforce `auth.uid() = user_id` via RLS.

---

### 3.17 Notes Editing, Spaced Repetition & Quiz Evaluation (`005_notes_flashcards_quizzes.sql`)

Added in Phase 7: extends `learning_notes` (personal notes, bookmarks, completion, `is_user_edited`), `flashcard_decks`, `flashcards` (SM-2 `review_count`, `interval_days`, `ease_factor`, `next_review_at`), `quizzes`, `quiz_questions` (`multi_select`, `true_false`, `short_answer`), and `quiz_attempts` (`in_progress` / `submitted`, `expires_at`, `topic_breakdown`), and adds `flashcard_reviews` and `quiz_attempt_answers` with RLS.

---

### 3.18 AI Tutor Conversations & Messages (`006_ai_tutor.sql`)

Added in Phase 8: `tutor_conversations` (links user + optional `lecture_id`, `teaching_mode`) and `tutor_messages` (`role`, `content`, verified `sources` jsonb, `metadata` jsonb). Both enforce `auth.uid() = user_id` via RLS.

---

## 4. Row Level Security (RLS) Strategy

RLS is enabled on **every** table (`ALTER TABLE <table> ENABLE ROW LEVEL SECURITY;`) in `supabase/migrations/001_initial_schema.sql`.

- **`profiles`:** `SELECT`, `INSERT`, `UPDATE`, `DELETE` all enforce `auth.uid() = id`.
- **All other 12 tables:**
  - `SELECT`: `USING (auth.uid() = user_id)`
  - `INSERT`: `WITH CHECK (auth.uid() = user_id)`
  - `UPDATE`: `USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id)`
  - `DELETE`: `USING (auth.uid() = user_id)`
- **Triggers:** `handle_new_user()` auto-creates `profiles` and `learner_preferences` rows on `auth.users` insert; `set_updated_at()` maintains `updated_at` timestamps.
- **Service Role Usage:** `SUPABASE_SERVICE_ROLE_KEY` is isolated in `src/lib/supabase/admin.ts` (`server-only`) and is never used in standard user-facing queries.

---

## 5. Data Retention and Deletion Strategy

- **Cascade Deletion:** Deleting a lecture cascades automatically to `lecture_sources`, `transcript_segments`, `learning_notes`, `flashcard_decks`, `flashcards`, `quizzes`, `quiz_questions`, and `quiz_attempts`.
- **Account Deletion:** Deleting a user from `auth.users` cascades to all 13 PostgreSQL tables, and the `/api/account` delete handler invokes `forgetAll(userId)` on Geniffy before removing the auth user.
- **No Redundant Blobs:** Raw uploaded `.srt`/`.vtt`/`.txt` files are parsed in memory and stored once as normalized `transcript_segments`—we do not store duplicate copies of the raw file text in `lecture_sources` or S3.


---

## 6. Phase 9 Extensions (`007_revision_and_analytics.sql`)

- **`study_goals`:** Stores learner-configured `subject_name`, `topics` (JSONB array with `importance`), `exam_date`, `target_completion_date`, `daily_study_minutes`, `preferred_days`, `session_minutes`, `break_minutes`, `preferred_methods`, and `timezone`. RLS scoped to `auth.uid() = user_id`.
- **`revision_tasks` (extended):** Adds `goal_id`, `subject_name`, `topic_name`, `start_time`, `completed_at`, `sort_order`, and `skipped` status while preserving `auth.uid() = user_id` RLS.
- **`study_sessions`:** Tracks explicit start/end study sessions (`started_at`, `ended_at`, `duration_seconds`, `session_type`, `status`, `notes`) with partial unique index `idx_study_sessions_active_unique` (`user_id WHERE status = 'active'`) preventing duplicate active sessions. RLS scoped to `auth.uid() = user_id`.
