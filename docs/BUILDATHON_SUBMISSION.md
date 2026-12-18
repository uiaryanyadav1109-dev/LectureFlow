# LectureFlow — Buildathon Submission Dossier

## 1. Project Identity

- **Project Name:** LectureFlow
- **Tagline:** Turn Lectures into Lasting Knowledge.
- **Category:** AI-Powered EdTech SaaS / Personalized Learning Platform

---

## 2. Problem & Target Users

**Target Users:** University students, self-learners, and technical exam/interview candidates studying from recorded lectures and course notes.

**The Problem:**

1. Long video lectures are painful to review before exams.
2. Transcripts are flat walls of text without topic hierarchy, definitions, or active recall.
3. Passive watching creates an illusion of competence without revealing weak topics.
4. Existing AI study tools treat every session as a blank slate—forgetting what the learner already struggled with or how they prefer to learn.

---

## 3. Proposed Solution & Key Differentiator

LectureFlow turns imported lectures and transcripts into a closed-loop study workspace—**Summaries, Editable Smart Notes, SM-2 Flashcards, Server-Graded Quizzes, a Source-Grounded AI Tutor, Deterministic Revision Plans, and Real Learning Analytics**—connected across sessions by **Geniffy Persistent Learner Memory**.

Unlike generic chat wrappers:

- **Strict Grounding:** Every generated note, flashcard, quiz question, and tutor citation is anchored to real `transcript_segments` and timestamps.
- **Verified Memory Only:** Geniffy stores only explicit learner preferences, confirmed study goals, completed revision tasks, and verified quiz outcomes—never unverified AI guesses.
- **Honest YouTube Handling:** Respects official YouTube Data API restrictions (metadata retrieval + graceful `.txt`/`.srt`/`.vtt` upload or pasted-notes fallback when captions are unavailable).

---

## 4. Technology Stack & Architecture

- **Frontend / Full-Stack:** Next.js 15 (App Router), React 19, TypeScript (strict), Tailwind CSS v4, Radix UI, Recharts, Lucide React.
- **Auth, DB & Storage:** Supabase Auth (`@supabase/ssr`), PostgreSQL with Row Level Security (`001`–`007` migrations), PostgreSQL FTS, private `lecture-sources` Storage bucket.
- **AI & Memory:** OpenAI SDK (`zodResponseFormat` Structured Outputs + SSE streaming) and Geniffy SDK (`geniffy`) isolated server-side.
- **Quality & Testing:** Zod, React Hook Form, Vitest, Testing Library, Playwright, ESLint, Prettier.

---

## 5. 60–90 Second Pitch

> "Students spend hours watching recorded lectures, yet days later they can't recall key concepts—and when they ask an AI chatbot for help, it forgets everything by the next session.
>
> **LectureFlow** turns any lecture or transcript into lasting knowledge. Import a YouTube URL, `.srt`/`.vtt`/`.txt` transcript, or notes, and LectureFlow generates timestamped summaries, editable smart notes, SM-2 spaced-repetition flashcards, and server-graded quizzes.
>
> What makes LectureFlow different is **Geniffy persistent learner memory**. Instead of guessing, LectureFlow records your explicit goals, preferred explanation style, and verified quiz weaknesses in an isolated server-side Geniffy space. When you open the grounded AI Tutor or generate a Revision Plan, LectureFlow automatically adapts—explaining weak areas step by step and scheduling focused revision around your real daily capacity and exam deadlines. And you stay in full control with a transparent My Memory dashboard to inspect or forget anything anytime."

---

## 6. 3–5 Minute Demo Script

1. **Landing & Auth (0:00–0:40):** Show the dark-first landing page (`/`), minimal L/Play branding, workflow preview, and sign in via Supabase Auth (`/login`).
2. **Dashboard & Lecture Import (0:40–1:30):** Show `/dashboard` live snapshot, open `/lectures/new`, paste a YouTube URL (showing metadata lookup + honest caption fallback) or upload an `.srt`/`.vtt` transcript, and process it into timestamped segments.
3. **AI Study Kit & Smart Notes (1:30–2:15):** Open `/lectures/[id]`, trigger Structured Notes & Summary generation, show timestamp links, edit/bookmark a personal note (autosaved without overwriting AI source).
4. **Active Recall — Flashcards & Quiz (2:15–3:05):** Study a deck on `/flashcards/[deckId]` (3D card flip + SM-2 rating), then take and submit a quiz on `/quizzes/[id]` to show server-side grading and topic-level weakness detection.
5. **Grounded AI Tutor & Geniffy Memory (3:05–4:00):** Ask a question in `/tutor` showing `[seg:N]` citations and personalized teaching mode, then open `/memory` to inspect the verified quiz outcome and learning preferences stored in Geniffy (plus Forget controls).
6. **Revision Planner & Analytics (4:00–4:45):** Generate a capacity-aware weekly plan on `/revision` with exam countdown, and show real study session tracking, streaks, and Recharts trends on `/analytics`.

---

## 7. Recommended Screenshots (`public/images/screenshots/`)

1. `01-landing.png` — Hero + Workspace Preview
2. `02-dashboard.png` — Live Overview & Snapshots
3. `03-lecture-notes.png` — Lecture Detail with Timestamped Smart Notes
4. `04-flashcards.png` — 3D Flashcard Study Mode
5. `05-ai-tutor.png` — Grounded Tutor with Source Citations
6. `06-revision-planner.png` — Daily/Weekly Revision Schedule
7. `07-analytics.png` — Real Study Session Tracker & Recharts Trends
8. `08-memory.png` — Geniffy My Memory Transparency Dashboard
