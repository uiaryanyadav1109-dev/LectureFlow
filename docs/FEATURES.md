# LectureFlow — Feature Specification

This document specifies the functional behavior, states, inputs, outputs, and edge cases for every core feature in LectureFlow.

---

## A. Lecture Import

### A.1 YouTube URL Input & Metadata Retrieval

- **Input:** User pastes a standard YouTube URL (`youtube.com/watch?v=...`, `youtu.be/...`, or `youtube.com/shorts/...`).
- **Behavior:**
  - Server extracts and validates the 11-character `videoId`.
  - Server queries YouTube Data API v3 (`videos.list?part=snippet,contentDetails`) using server-side `YOUTUBE_API_KEY` (1 quota unit per call) to retrieve title, channel title, description, published date, duration (ISO 8601), and thumbnail URL.
  - Fallback if `YOUTUBE_API_KEY` is unconfigured/quota-exceeded: YouTube oEmbed endpoint (`https://www.youtube.com/oembed`) for basic title, author, and thumbnail.
- **Caption Availability Handling:**
  - Because YouTube Data API v3 `captions.download` requires OAuth from the **video owner/channel editor**, LectureFlow does **not** claim to auto-download arbitrary third-party public YouTube captions.
  - If the user has connected Google OAuth with `youtube.force-ssl` scope _and_ owns the video, LectureFlow offers an "Import My YouTube Captions" action.
  - Otherwise, LectureFlow clearly informs the user: _"YouTube restricts caption downloads to video owners. Upload a `.txt`, `.srt`, or `.vtt` transcript or paste your lecture notes below to generate your study kit."_

### A.2 User-Uploaded Transcripts (`.txt`, `.srt`, `.vtt`)

- **Accepted Formats:** Plain text (`.txt`), SubRip (`.srt`), WebVTT (`.vtt`).
- **Constraints:** Max file size `5 MB`, UTF-8 text validation, MIME/extension check, and HTML/script sanitization.
- **Parsing:**
  - `.srt` / `.vtt`: Extracts sequence index, start/end timestamps (normalized to integer seconds), optional speaker tags (`<v Speaker>` or `Speaker:`), and cleaned text.
  - `.txt`: Splits into logical paragraphs/chunks; detects optional inline timestamps (e.g., `[04:12]` or `04:12 -`) if present.

### A.3 User-Provided Notes

- **Input:** Rich/plain textarea where the learner pastes raw lecture notes, slides text, or a copied transcript.
- **Behavior:** Treated as a first-class `lecture_sources` entry (`source_type = 'pasted_notes'`), normalized into `transcript_segments` (with `start_seconds = null` if no timestamps exist).

### A.4 Processing States

Every lecture tracks an explicit `status`:

- `draft` — Metadata saved, awaiting transcript/notes.
- `processing` — Parsing transcript and normalizing segments.
- `ready` — Transcript segments stored; ready for AI generation.
- `generating` — AI study artifacts currently being generated.
- `completed` — All requested artifacts generated and persisted.
- `failed` — Processing or generation error occurred (stores user-friendly `error_message` and allows retry).

---

## B. AI Learning Generation

All AI outputs are generated server-side using OpenAI Structured Outputs (`zodResponseFormat`) and validated with Zod before saving to PostgreSQL.

### B.1 Summaries

- **Detailed Lecture Summary:** Multi-paragraph executive overview covering lecture arc, core thesis, key arguments, and conclusions.
- **Short Revision Summary:** High-density 5–8 bullet "cheat sheet" designed for 2-minute pre-exam review.

### B.2 Topic-Wise Structured Notes

- Organized into logical **Topics/Modules** (e.g., 3–8 topics per lecture), each containing:
  - Topic title and optional timestamp range (`start_seconds` – `end_seconds`).
  - Concise explanation grounded in the transcript.
  - **Important Definitions:** Term + clear definition + source grounding quote/timestamp.
  - **Key Concepts & Examples:** Core principles paired with concrete examples from the lecture (or clearly labeled `[Supplementary Example]` if added for clarity).

### B.3 Flashcard Generation

- Generates a `flashcard_decks` record and 10–20 `flashcards` per lecture.
- Each card includes: `front` (question/term), `back` (concise answer), `hint` (optional), `topic_tag`, `difficulty` (`easy` | `medium` | `hard`), and `source_timestamp` (if available).
- Interactive study mode supports flip, "Know It" / "Review Again" self-rating, and progress tracking.

### B.4 Quiz Generation & Explanations

- Generates a `quizzes` record with 5–12 `quiz_questions` mixing:
  - **Multiple Choice (MCQ):** 4 options (`A`–`D`), 1 correct answer, detailed explanation for why the correct answer is right and why distractors are wrong.
  - **Conceptual / Short Answer:** Open-ended conceptual prompt with a reference rubric and model answer.
- **Grading:**
  - MCQs are graded deterministically on the server.
  - Conceptual answers are evaluated server-side via OpenAI Structured Outputs against the question's rubric and lecture context, returning a score (`0–100`), feedback, and whether the concept is mastered or needs revision.

---

## C. Personalized Learning

### C.1 Learner Preferences & Learning Goals

- Stored in `learner_preferences` (PostgreSQL) **and** synced to the user's Geniffy memory space:
  - Explanation style (`intuitive_analogies`, `concise_bullet`, `step_by_step`, `rigorous_formal`).
  - Difficulty level (`beginner`, `intermediate`, `advanced`).
  - Active learning goals (e.g., _"Pass CS301 Algorithms final"_, _"Master transformer attention math"_).
  - Preferred session length (`15m`, `30m`, `45m+`).

### C.2 Topic Mastery & Weak-Topic Identification

- Each quiz attempt updates `learning_progress` per `(user_id, topic_name)`:
  - Tracks `attempts_count`, `correct_count`, `mastery_score` (`0–100`), and `status` (`weak` < 60%, `developing` 60–79%, `mastered` ≥ 80%).
- Verified quiz outcomes (e.g., _"Scored 40% on Dynamic Programming Memoization in Lecture X"_) are written to Geniffy memory.

### C.3 Personalized Revision Recommendations & Study History

- Generates prioritized `revision_tasks` based on weak topics, time since last review, and Geniffy cross-session context.
- Study history logs completed quizzes, reviewed flashcard decks, and tutor sessions.

---

## D. AI Tutor

### D.1 Lecture-Grounded Q&A

- Learner asks questions inside a Lecture Workspace.
- **Context Assembly:**
  1. Retrieve relevant `transcript_segments` from the current lecture (keyword/chunk matching).
  2. Call Geniffy `getBriefing(userId, question)` to pull learner preferences, goals, and relevant past strengths/weaknesses.
  3. Prompt OpenAI with strict grounding rules:
     - Answer primarily from the provided lecture segments.
     - Cite `[MM:SS]` timestamps when referencing transcript segments.
     - Explicitly label any outside knowledge as **"[Beyond Lecture Context]"**.
     - If the transcript does not cover the question, say so honestly instead of fabricating.
- **Follow-up Questions:** Returns 2–3 suggested follow-up questions tailored to the learner's mastery level.

---

## E. Geniffy Memory

Geniffy is a first-class, server-side subsystem (never exposed to the browser):

- **Single Authorized Space per Learner:** `lectureflow_user_<userId>`.
- **What Is Remembered:** Only explicit learner statements (goals, preferences) and verified system outcomes (quiz scores, mastered/weak topics, completed revision milestones). AI-generated hypotheses are never saved as facts.
- **Cross-Session Recall:** Before AI Tutor responses, personalized explanations, or revision planning, LectureFlow retrieves a targeted Geniffy briefing/context.
- **Transparency & Control (Memory Dashboard):**
  - View stored memory sources/items with timestamps and categories.
  - **Forget Specific Memory:** Delete an individual memory/source from Geniffy.
  - **Forget Me:** Erase the entire Geniffy memory space for the user and clear synced memory references, with confirmation dialog.

---

## F. Dashboard

The main learner home screen surfaces:

1. **Recent Lectures:** Cards with thumbnail/source badge, processing status, topic count, and quick "Resume" action.
2. **Learning Statistics:** Total lectures studied, quizzes completed, average mastery score, and flashcards reviewed.
3. **Study Progress:** Visual breakdown of mastered vs. developing vs. weak topics.
4. **Weak Topics:** Actionable list of topics below 60% mastery with "Practice Quiz" / "Review Notes" shortcuts.
5. **Upcoming Revision:** Due and overdue `revision_tasks` ordered by priority.
6. **Recent Activity:** Chronological feed of imports, quiz scores, and memory updates.
