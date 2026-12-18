-- LectureFlow Phase 7: Smart Notes, Spaced Repetition Flashcards, and Quizzes

-- 1. Extend learning_notes for learner edits, bookmarks, and completion tracking
ALTER TABLE public.learning_notes
  ADD COLUMN IF NOT EXISTS personal_notes text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS bookmarked_topics jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS completed_topics jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS is_user_edited boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

CREATE TRIGGER trg_learning_notes_updated_at
  BEFORE UPDATE ON public.learning_notes
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 2. Extend flashcard_decks
ALTER TABLE public.flashcard_decks
  ADD COLUMN IF NOT EXISTS description text,
  ADD COLUMN IF NOT EXISTS source_type text NOT NULL DEFAULT 'ai_generated'
    CHECK (source_type IN ('ai_generated', 'custom', 'mixed')),
  ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

CREATE TRIGGER trg_flashcard_decks_updated_at
  BEFORE UPDATE ON public.flashcard_decks
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 3. Extend flashcards with SM-2 scheduling & user-edit protection
ALTER TABLE public.flashcards
  ADD COLUMN IF NOT EXISTS card_type text NOT NULL DEFAULT 'qa'
    CHECK (card_type IN ('qa', 'definition', 'concept', 'comparison', 'formula', 'code')),
  ADD COLUMN IF NOT EXISTS source_references jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS is_user_edited boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS review_count integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS interval_days integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS ease_factor numeric(4,2) NOT NULL DEFAULT 2.50,
  ADD COLUMN IF NOT EXISTS next_review_at timestamptz,
  ADD COLUMN IF NOT EXISTS last_reviewed_at timestamptz,
  ADD COLUMN IF NOT EXISTS created_at timestamptz NOT NULL DEFAULT now(),
  ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

CREATE INDEX IF NOT EXISTS idx_flashcards_user_due
  ON public.flashcards (user_id, next_review_at);

CREATE TRIGGER trg_flashcards_updated_at
  BEFORE UPDATE ON public.flashcards
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 4. Create flashcard_reviews history table
CREATE TABLE IF NOT EXISTS public.flashcard_reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  flashcard_id uuid NOT NULL REFERENCES public.flashcards(id) ON DELETE CASCADE,
  rating text NOT NULL CHECK (rating IN ('again', 'hard', 'good', 'easy')),
  previous_interval integer NOT NULL DEFAULT 0,
  new_interval integer NOT NULL DEFAULT 0,
  reviewed_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_flashcard_reviews_card
  ON public.flashcard_reviews (flashcard_id, reviewed_at DESC);

ALTER TABLE public.flashcard_reviews ENABLE ROW LEVEL SECURITY;

CREATE POLICY "flashcard_reviews_select_own" ON public.flashcard_reviews
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "flashcard_reviews_insert_own" ON public.flashcard_reviews
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "flashcard_reviews_delete_own" ON public.flashcard_reviews
  FOR DELETE USING (auth.uid() = user_id);

-- 5. Extend quizzes & quiz_questions
ALTER TABLE public.quizzes
  ADD COLUMN IF NOT EXISTS difficulty text NOT NULL DEFAULT 'mixed'
    CHECK (difficulty IN ('easy', 'medium', 'hard', 'mixed')),
  ADD COLUMN IF NOT EXISTS time_limit_seconds integer,
  ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

CREATE TRIGGER trg_quizzes_updated_at
  BEFORE UPDATE ON public.quizzes
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.quiz_questions
  DROP CONSTRAINT IF EXISTS quiz_questions_question_type_check;

ALTER TABLE public.quiz_questions
  ADD CONSTRAINT quiz_questions_question_type_check
  CHECK (question_type IN ('mcq', 'multi_select', 'true_false', 'short_answer', 'conceptual'));

ALTER TABLE public.quiz_questions
  ADD COLUMN IF NOT EXISTS difficulty text NOT NULL DEFAULT 'medium'
    CHECK (difficulty IN ('easy', 'medium', 'hard')),
  ADD COLUMN IF NOT EXISTS marks integer NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS source_references jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS correct_answers jsonb;

-- 6. Extend quiz_attempts & create quiz_attempt_answers
ALTER TABLE public.quiz_attempts
  ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'submitted'
    CHECK (status IN ('in_progress', 'submitted')),
  ADD COLUMN IF NOT EXISTS started_at timestamptz NOT NULL DEFAULT now(),
  ADD COLUMN IF NOT EXISTS expires_at timestamptz,
  ADD COLUMN IF NOT EXISTS total_marks integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS earned_marks numeric(6,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS topic_breakdown jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS flagged_questions jsonb NOT NULL DEFAULT '[]'::jsonb;

CREATE TABLE IF NOT EXISTS public.quiz_attempt_answers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  attempt_id uuid NOT NULL REFERENCES public.quiz_attempts(id) ON DELETE CASCADE,
  question_id uuid NOT NULL REFERENCES public.quiz_questions(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  user_answer jsonb,
  is_correct boolean,
  earned_marks numeric(6,2) NOT NULL DEFAULT 0,
  ai_assisted boolean NOT NULL DEFAULT false,
  feedback text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (attempt_id, question_id)
);

CREATE INDEX IF NOT EXISTS idx_quiz_attempt_answers_attempt
  ON public.quiz_attempt_answers (attempt_id);

ALTER TABLE public.quiz_attempt_answers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "quiz_attempt_answers_select_own" ON public.quiz_attempt_answers
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "quiz_attempt_answers_insert_own" ON public.quiz_attempt_answers
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "quiz_attempt_answers_update_own" ON public.quiz_attempt_answers
  FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "quiz_attempt_answers_delete_own" ON public.quiz_attempt_answers
  FOR DELETE USING (auth.uid() = user_id);
