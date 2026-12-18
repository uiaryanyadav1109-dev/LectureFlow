# LectureFlow — UI/UX Design System

## 1. Visual Direction

LectureFlow is a **dark-first, high-contrast EdTech SaaS** built for focused long-form study without eye strain—pairing near-black surfaces with crisp typography, subtle 1px borders, and an electric lime accent (`#A3E635`) reserved for primary actions, active states, and mastery highlights.

---

## 2. Color Palette & Design Tokens

| Token                 | Hex       | Usage                                                    |
| :-------------------- | :-------- | :------------------------------------------------------- |
| `--bg-base`           | `#09090B` | App shell & page background                              |
| `--bg-surface`        | `#111114` | Primary cards, sidebar, panels                           |
| `--bg-elevated`       | `#18181B` | Modals, dropdowns, hover states, active tabs             |
| `--text-primary`      | `#FAFAFA` | Headings, primary copy, key metrics                      |
| `--text-secondary`    | `#A1A1AA` | Metadata, timestamps, helper labels                      |
| `--border-subtle`     | `#27272A` | 1px card borders, dividers, table rules                  |
| `--accent`            | `#A3E635` | Primary CTA buttons, active nav indicator, progress bars |
| `--accent-foreground` | `#09090B` | Text on lime accent buttons (high contrast)              |
| `--success`           | `#22C55E` | Mastered topics (≥ 80%), correct quiz answers            |
| `--warning`           | `#F59E0B` | Developing topics (60–79%), due revision                 |
| `--danger`            | `#EF4444` | Weak topics (< 60%), incorrect answers, Forget Me        |

---

## 3. Typography, Spacing & Motion

- **Fonts:** `Inter` (UI & body), `Plus Jakarta Sans` (display headings), `JetBrains Mono` (timestamps `[04:12]`, scores, memory IDs).
- **Spacing Scale:** `4px` base unit; cards use `20px–24px` padding (`p-5` / `p-6`) and `16px–24px` grid gaps.
- **Cards & Surfaces:** `1px solid #27272A`, `rounded-xl` (`12px`), subtle top-edge highlight `bg-gradient-to-b from-white/[0.03] to-transparent`.
- **Motion:** Subtle `150ms–200ms` ease-out transitions for tab switches, flashcard 3D flip, and drawer reveals; respects `prefers-reduced-motion`.

---

## 4. Page & Layout Architecture

### 4.1 Landing Page (`/`)

- Hero with tagline _"Turn lectures into lasting knowledge."_, concise value prop highlighting **Geniffy persistent memory**, primary CTA ("Start Learning"), and interactive 3-step visual preview (Import → Study Kit → Cross-Session Memory).

### 4.2 Authentication (`/login`, `/signup`)

- Centered elevated card (`#111114`) on `#09090B` canvas with subtle radial lime glow, email/password form, and optional Google OAuth button.

### 4.3 App Shell (Authenticated Pages)

- **Left Sidebar (`240px`, collapsible on mobile):** Brand mark, Dashboard, Import Lecture, Revision Planner, Analytics, Memory Dashboard, Settings, and user profile footer.
- **Top Bar:** Breadcrumbs, quick "+ Import Lecture" button, and Geniffy Memory status pill ("Memory Active").

### 4.4 Dashboard (`/dashboard`)

- **Top KPI Row (4 cards):** Lectures Studied, Average Mastery, Weak Topics Count, Due Revisions.
- **Main Grid (2 columns):**
  - Left: **Recent Lectures** (thumbnail, status badge, quick resume) + **Upcoming Revision** queue.
  - Right: **Weak Topics** (actionable mastery bars) + **Recent Activity** feed.

### 4.5 Lecture Import (`/lectures/new`)

- **Step 1:** Paste YouTube URL → live preview card with fetched title, channel, duration, and honest caption-policy notice.
- **Step 2:** Drag-and-drop `.txt`/`.srt`/`.vtt` file OR switch tab to "Paste Notes / Transcript".
- **Step 3:** Click "Process & Generate Study Kit" → clear progress indicator (`Parsing` → `Generating Notes` → `Creating Quiz`).

### 4.6 Lecture Workspace (`/lectures/[id]`)

- **Header:** Lecture title, YouTube link/metadata, status badge, and regenerate option.
- **Tabbed Workspace:**
  1. **Notes & Summaries:** Toggle between _Short Revision Sheet_ and _Detailed Summary_, followed by collapsible topic cards with `[MM:SS]` badges, definitions, and examples.
  2. **Flashcards:** Centered 3D flip card (`Space` to flip, `1`/`2` to rate "Review Again" / "Know It"), progress bar, and topic filter.
  3. **Quizzes:** Clean single-question or list view supporting MCQs and conceptual text answers, followed by an instant scored breakdown with explanations and weak-topic callouts.
  4. **AI Tutor:** Split or full-height chat panel showing a subtle _"Personalized with your Geniffy memory"_ badge, timestamped citations, `[Beyond Lecture Context]` tags when applicable, and clickable follow-up chips.

### 4.7 Revision Planner (`/revision`) & Analytics (`/analytics`)

- **Revision Planner:** Prioritized task list (`High` / `Medium` / `Low`) with due dates, reason ("Missed 2/3 questions on Memoization"), and one-click "Mark Complete" or "Jump to Lecture".
- **Analytics:** Topic mastery distribution (Mastered / Developing / Weak), quiz score trend, and study consistency summary.

### 4.8 Memory Dashboard (`/memory`) & Settings (`/settings`)

- **Memory Dashboard:** Transparent view of the user's Geniffy space (`lectureflow_user_<id>`), grouped by category (Preferences, Goals, Verified Strengths/Weaknesses, Quiz Outcomes), with per-item **"Forget"** button and a guarded **"Forget Me (Erase All Memory)"** action.
- **Settings:** Explanation style selector, difficulty level, session length, learning goals editor, and account deletion/export controls.
