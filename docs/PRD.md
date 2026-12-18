# LectureFlow — Product Requirements Document (PRD)

**Tagline:** _Turn lectures into lasting knowledge._  
**Version:** 1.0 (Phase 1 Planning)  
**Target:** Student Buildathon MVP + Post-Buildathon Roadmap

---

## 1. Product Overview

**LectureFlow** is an AI-powered learning platform that transforms educational YouTube lectures and learner-provided materials (transcripts in `.txt`, `.srt`, `.vtt` formats, or raw notes) into structured study notes, flashcards, quizzes, personalized revision plans, and grounded AI tutoring.

Unlike stateless "paste a link, get a summary" AI wrappers, LectureFlow's core differentiator is **Geniffy persistent memory**. LectureFlow maintains an isolated, cross-session memory space for each authenticated learner—recalling their verified quiz outcomes, strengths, weak topics, learning goals, and study preferences to personalize every explanation, quiz, and revision recommendation over time.

---

## 2. Problem Statement

Students and self-learners consume hours of video lectures on YouTube and university portals, yet retention remains low. Passive watching creates an _illusion of competence_: learners feel they understand a topic while watching, only to forget key definitions, formulas, and conceptual links days later.

Existing AI study tools treat every session as a blank slate. They generate generic one-size-fits-all summaries and flashcards without knowing what the student already mastered last week, which concepts they repeatedly miss on quizzes, or how they prefer explanations to be structured.

---

## 3. Target Audience

1. **University & STEM Students:** Taking lecture-heavy courses (CS, Engineering, Biology, Economics) who watch recorded lectures or YouTube playlists and need structured exam prep.
2. **Self-Learners & Career Switchers:** Learning programming, ML, or system design from long-form YouTube courses and technical talks.
3. **Competitive Exam & Certification Candidates:** Learners who need spaced revision, weak-topic targeting, and verifiable mastery tracking across dozens of lectures.

---

## 4. Existing Problems with Traditional Online Learning

| Problem                        | Impact on Learners                                                                                             |
| :----------------------------- | :------------------------------------------------------------------------------------------------------------- |
| **Passive Video Consumption**  | Watching 60–90 minute lectures without active recall leads to rapid forgetting.                                |
| **Fragmented Study Artifacts** | Notes live in one app, flashcards in another, timestamps in video descriptions, and quizzes nowhere.           |
| **Stateless AI Tools**         | ChatGPT/AI wrappers forget the learner's weak topics, goals, and preferred explanation style between sessions. |
| **No Grounding or Provenance** | Generic AI answers hallucinate outside the lecture scope or fail to point back to exact lecture moments.       |
| **Inefficient Revision**       | Students re-watch entire videos instead of targeting specific weak concepts.                                   |

---

## 5. Proposed Solution

LectureFlow unifies ingestion, structured AI generation, active recall, and persistent learner memory in a single workspace:

1. **Flexible Lecture Ingestion:** Import YouTube lecture metadata via URL, upload `.txt`/`.srt`/`.vtt` transcripts, paste raw lecture notes, or use authorized YouTube caption retrieval for creator-owned videos—with clear fallback when public captions cannot be fetched via the official API.
2. **Structured AI Learning Suite:** Automatically generate detailed summaries, short revision sheets, topic-wise notes, definitions, flashcards, and MCQ/conceptual quizzes validated against strict Zod schemas.
3. **Grounded AI Tutor:** Answer learner questions strictly grounded in lecture transcript segments, citing timestamps when available and clearly distinguishing lecture facts from supplementary explanations.
4. **Geniffy Persistent Memory:** Remember verified quiz results, weak topics, mastered concepts, learning goals, and study preferences across sessions—and give learners full transparency and control (inspect, forget specific memories, or "Forget Me").

---

## 6. Product Objectives

- **Reduce time-to-study-kit:** Turn a 60-minute lecture transcript into structured notes, flashcards, and a quiz in under 45 seconds.
- **Close the retention loop:** Combine active recall (quizzes + flashcards) with verified outcome tracking so revision plans adapt automatically.
- **Make memory tangible:** Demonstrate cross-session personalization visibly in the AI Tutor, Revision Planner, and Memory Dashboard.
- **Ship a reliable buildathon MVP:** Prioritize a clean, modular Next.js + Supabase + OpenAI + Geniffy stack with zero unnecessary microservices.

---

## 7. Core Differentiators

1. **Geniffy Persistent Learner Memory:** Every authenticated user has a dedicated Geniffy memory space that stores _verified_ learning outcomes and explicit preferences—not AI guesses.
2. **Strict Source Grounding:** Notes, quizzes, and tutor answers reference actual transcript segments and timestamps, reducing hallucination.
3. **Honest YouTube Integration:** Respects YouTube Data API v3's owner-only `captions.download` restriction by pairing metadata lookup with first-class `.txt`/`.srt`/`.vtt` upload and pasted-notes workflows.
4. **Memory Sovereignty:** Learners can inspect what LectureFlow remembers about them, delete individual memories, or wipe their entire memory space in one action.

---

## 8. User Personas

### Persona 1: Aarav — Undergraduate CS Student

- **Context:** Watches 3–4 MIT/Stanford/YouTube CS lectures per week alongside university classes.
- **Pain:** Takes messy notes, forgets graph algorithm edge cases before midterms, and wastes time re-watching 1-hour videos.
- **Goal:** Upload lecture transcripts, get structured topic notes + flashcards, take quick quizzes, and have LectureFlow remind him which topics he failed last week.

### Persona 2: Maya — Self-Taught Data/ML Learner

- **Context:** Studies linear algebra and deep learning via YouTube series after work, 45 minutes a day.
- **Pain:** Prefers intuitive visual analogies before formal math; generic AI tools keep giving dense proofs.
- **Goal:** Set her learning preference once ("intuitive analogies first, then math"), have the AI Tutor remember it across every lecture, and track weak topics over time.

---

## 9. Main User Journeys

1. **Onboarding & Preference Setup:** Sign up via Supabase Auth → set initial learning goals and explanation preferences → saved to PostgreSQL (`learner_preferences`) and Geniffy memory space.
2. **Lecture Import & Generation:** Paste YouTube URL (fetches metadata) + upload `.srt`/`.vtt`/`.txt` transcript (or paste notes) → system normalizes segments → generates summary, topic notes, flashcards, and quiz.
3. **Active Study & Quiz Loop:** Review topic notes → practice flashcards → complete quiz → system scores attempt, updates `learning_progress`, schedules `revision_tasks`, and writes verified quiz outcome + weak/strong topics to Geniffy.
4. **Cross-Session Personalized Tutoring:** Open a _new_ lecture days later → ask AI Tutor a question → backend calls Geniffy `briefing`/`context` first → Tutor adapts explanation style to learner's preferences and connects to past weak topics.
5. **Memory Inspection & Control:** Visit Memory Dashboard → view stored preferences, goals, and verified outcomes → delete a specific memory or trigger "Forget Me" to purge the Geniffy space.

---

## 10. Functional Requirements

- **FR-1 (Auth):** Email/password and OAuth sign-in via Supabase Auth with per-user data isolation.
- **FR-2 (Lecture Import):** Accept YouTube URL (metadata via YouTube Data API v3 / oEmbed), `.txt`/`.srt`/`.vtt` file upload, pasted text notes, and optional authorized owner caption fetch.
- **FR-3 (AI Generation):** Generate detailed summary, short revision summary, topic-wise notes, definitions, key concepts/examples, flashcard deck, and MCQ + conceptual quiz using OpenAI Structured Outputs + Zod.
- **FR-4 (Quiz & Progress):** Grade MCQs deterministically and conceptual answers via structured AI rubric; persist attempts and update topic mastery (`learning_progress`).
- **FR-5 (AI Tutor):** Grounded Q&A over lecture transcript segments with timestamp citations and Geniffy learner briefing injection.
- **FR-6 (Geniffy Memory):** Maintain one space per user; write verified outcomes & explicit preferences; retrieve briefing/context before personalized AI calls; support memory inspection, single-memory deletion, and full space reset.
- **FR-7 (Revision & Dashboard):** Surface recent lectures, study stats, weak topics, upcoming revision tasks, and recent activity.

---

## 11. Non-Functional Requirements

- **Security:** All OpenAI, YouTube, and Geniffy API keys stay strictly server-side. Supabase RLS enforced on every user-owned table.
- **Performance:** Lecture transcript parsing < 2s for typical 1-hour lectures; AI generation endpoints return structured responses within 15–40s with clear loading states.
- **Reliability:** Graceful fallback when YouTube captions are unavailable; Zod validation + bounded retries on all LLM outputs.
- **Usability:** Dark-first, responsive UI (desktop + mobile) with keyboard-friendly flashcard and quiz flows.

---

## 12. MVP Scope (Buildathon Target)

**In Scope for MVP:**

- Supabase Auth (email/password + Google OAuth optional).
- Lecture import via YouTube URL metadata + `.txt`/`.srt`/`.vtt` upload + pasted notes.
- AI generation: Summary (detailed + short), structured topic notes + definitions, flashcards, and MCQ/conceptual quiz.
- Quiz attempt grading + weak-topic tracking + simple revision task list.
- Grounded AI Tutor with timestamp references.
- Geniffy persistent memory integration (remember preferences, goals, verified quiz outcomes; recall/briefing in Tutor & Revision recommendations; Memory Dashboard with forget/forget-all).
- Core Dashboard + Lecture Workspace UI.

**Out of Scope for MVP (Deferred):**

- Arbitrary third-party YouTube caption scraping (explicitly avoided to stay compliant).
- Real-time collaborative study rooms.
- Native mobile apps (iOS/Android).
- Automated spaced-repetition push notifications / email digests.
- Audio/video file transcription via Whisper (can be added post-MVP).

---

## 13. Future Enhancements

- Whisper / server-side audio transcription for uploaded `.mp3`/`.mp4` lectures.
- SM-2 spaced repetition algorithm with calendar/email reminders.
- Multi-lecture concept graph linking topics across an entire course playlist.
- PDF/Markdown export for notes and Anki `.apkg` export for flashcards.

---

## 14. Success Metrics

- **Activation:** % of new users who import at least 1 lecture and generate a study kit within 5 minutes.
- **Active Recall Engagement:** % of generated lectures where the user completes at least 1 quiz attempt or flashcard session.
- **Personalization Signal:** Measurable improvement in quiz scores on previously weak topics across subsequent sessions.
- **Memory Trust:** Zero cross-user data leaks; 100% of "Forget" / "Forget Me" actions reflected immediately in subsequent Geniffy retrievals.
