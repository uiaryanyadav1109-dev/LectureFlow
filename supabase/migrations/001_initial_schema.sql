-- LectureFlow Initial Schema & Row-Level Security (Phase 3)
-- Implements the normalized 13-table schema from docs/DATABASE.md

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Shared updated_at trigger function
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- 1. profiles
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL,
  full_name text,
  avatar_url text,
  geniffy_space_id text NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 2. learner_preferences
CREATE TABLE public.learner_preferences (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  explanation_style text NOT NULL DEFAULT 'intuitive_analogies'
    CHECK (explanation_style IN ('intuitive_analogies', 'concise_bullet', 'step_by_step', 'rigorous_formal')),
  difficulty_level text NOT NULL DEFAULT 'intermediate'
    CHECK (difficulty_level IN ('beginner', 'intermediate', 'advanced')),
  session_minutes integer NOT NULL DEFAULT 30
    CHECK (session_minutes BETWEEN 5 AND 180),
  learning_goals jsonb NOT NULL DEFAULT '[]'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_learner_preferences_updated_at
  BEFORE UPDATE ON public.learner_preferences
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 3. lectures
CREATE TABLE public.lectures (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  source_kind text NOT NULL
    CHECK (source_kind IN ('youtube', 'transcript_file', 'pasted_notes')),
  youtube_video_id text,
  youtube_url text,
  channel_name text,
  thumbnail_url text,
  duration_seconds integer CHECK (duration_seconds IS NULL OR duration_seconds >= 0),
  status text NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft', 'processing', 'ready', 'generating', 'completed', 'failed')),
  error_message text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_lectures_user_created ON public.lectures (user_id, created_at DESC);
CREATE INDEX idx_lectures_user_status ON public.lectures (user_id, status);

CREATE TRIGGER trg_lectures_updated_at
  BEFORE UPDATE ON public.lectures
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 4. lecture_sources
CREATE TABLE public.lecture_sources (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lecture_id uuid NOT NULL REFERENCES public.lectures(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  source_type text NOT NULL
    CHECK (source_type IN ('srt', 'vtt', 'txt', 'pasted_notes', 'youtube_captions')),
  original_filename text,
  byte_size integer NOT NULL DEFAULT 0 CHECK (byte_size >= 0 AND byte_size <= 5242880),
  language_code text NOT NULL DEFAULT 'en',
  has_timestamps boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_lecture_sources_lecture ON public.lecture_sources (lecture_id);

-- 5. transcript_segments
CREATE TABLE public.transcript_segments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lecture_id uuid NOT NULL REFERENCES public.lectures(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  segment_index integer NOT NULL,
  start_seconds integer,
  end_seconds integer,
  speaker text,
  content text NOT NULL,
  UNIQUE (lecture_id, segment_index)
);
CREATE INDEX idx_segments_lecture_order ON public.transcript_segments (lecture_id, segment_index);
CREATE INDEX idx_segments_fts ON public.transcript_segments USING gin(to_tsvector('english', content));

-- 6. learning_notes
CREATE TABLE public.learning_notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lecture_id uuid NOT NULL UNIQUE REFERENCES public.lectures(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  detailed_summary text NOT NULL,
  short_summary jsonb NOT NULL,
  topics jsonb NOT NULL,
  model_used text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_notes_user ON public.learning_notes (user_id);

-- 7. flashcard_decks
CREATE TABLE public.flashcard_decks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lecture_id uuid NOT NULL REFERENCES public.lectures(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  card_count integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_decks_lecture ON public.flashcard_decks (lecture_id);
CREATE INDEX idx_decks_user ON public.flashcard_decks (user_id);

-- 8. flashcards
CREATE TABLE public.flashcards (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  deck_id uuid NOT NULL REFERENCES public.flashcard_decks(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  front text NOT NULL,
  back text NOT NULL,
  hint text,
  topic_tag text NOT NULL,
  difficulty text NOT NULL DEFAULT 'medium'
    CHECK (difficulty IN ('easy', 'medium', 'hard')),
  source_timestamp integer,
  mastery_status text NOT NULL DEFAULT 'unseen'
    CHECK (mastery_status IN ('unseen', 'review', 'known'))
);
CREATE INDEX idx_flashcards_deck ON public.flashcards (deck_id);
CREATE INDEX idx_flashcards_user_topic ON public.flashcards (user_id, topic_tag);

-- 9. quizzes
CREATE TABLE public.quizzes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lecture_id uuid NOT NULL REFERENCES public.lectures(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  question_count integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_quizzes_lecture ON public.quizzes (lecture_id);
CREATE INDEX idx_quizzes_user ON public.quizzes (user_id);

-- 10. quiz_questions
CREATE TABLE public.quiz_questions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  quiz_id uuid NOT NULL REFERENCES public.quizzes(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  question_index integer NOT NULL,
  question_type text NOT NULL CHECK (question_type IN ('mcq', 'conceptual')),
  prompt text NOT NULL,
  options jsonb,
  correct_answer text NOT NULL,
  explanation text NOT NULL,
  topic_tag text NOT NULL,
  source_timestamp integer,
  UNIQUE (quiz_id, question_index)
);
CREATE INDEX idx_questions_quiz ON public.quiz_questions (quiz_id);

-- 11. quiz_attempts
CREATE TABLE public.quiz_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  quiz_id uuid NOT NULL REFERENCES public.quizzes(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  score_percent integer NOT NULL CHECK (score_percent BETWEEN 0 AND 100),
  answers jsonb NOT NULL,
  weak_topics jsonb NOT NULL DEFAULT '[]'::jsonb,
  geniffy_synced boolean NOT NULL DEFAULT false,
  completed_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_attempts_user_time ON public.quiz_attempts (user_id, completed_at DESC);
CREATE INDEX idx_attempts_quiz ON public.quiz_attempts (quiz_id);

-- 12. learning_progress
CREATE TABLE public.learning_progress (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  topic_name text NOT NULL,
  attempts_count integer NOT NULL DEFAULT 0,
  correct_count integer NOT NULL DEFAULT 0,
  mastery_score integer NOT NULL DEFAULT 0 CHECK (mastery_score BETWEEN 0 AND 100),
  status text NOT NULL DEFAULT 'developing'
    CHECK (status IN ('weak', 'developing', 'mastered')),
  last_studied_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, topic_name)
);
CREATE INDEX idx_progress_user_status ON public.learning_progress (user_id, status);

-- 13. revision_tasks
CREATE TABLE public.revision_tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  lecture_id uuid REFERENCES public.lectures(id) ON DELETE SET NULL,
  topic_name text NOT NULL,
  reason text NOT NULL,
  priority text NOT NULL DEFAULT 'medium'
    CHECK (priority IN ('high', 'medium', 'low')),
  due_date date NOT NULL DEFAULT CURRENT_DATE,
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'completed', 'dismissed')),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_revision_user_due ON public.revision_tasks (user_id, status, due_date);

-- Enable Row-Level Security on ALL tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learner_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lectures ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lecture_sources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transcript_segments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learning_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.flashcard_decks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.flashcards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quizzes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quiz_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quiz_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learning_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.revision_tasks ENABLE ROW LEVEL SECURITY;

-- Profiles RLS Policies (id = auth.uid())
CREATE POLICY "profiles_select_own" ON public.profiles
  FOR SELECT USING (auth.uid() = id);
CREATE POLICY "profiles_insert_own" ON public.profiles
  FOR INSERT WITH CHECK (auth.uid() = id);
CREATE POLICY "profiles_update_own" ON public.profiles
  FOR UPDATE USING (auth.uid() = id) WITH CHECK (auth.uid() = id);
CREATE POLICY "profiles_delete_own" ON public.profiles
  FOR DELETE USING (auth.uid() = id);

-- Standard user_id ownership RLS policies for all other 12 tables
DO $$
DECLARE
  tbl text;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'learner_preferences', 'lectures', 'lecture_sources', 'transcript_segments',
    'learning_notes', 'flashcard_decks', 'flashcards', 'quizzes',
    'quiz_questions', 'quiz_attempts', 'learning_progress', 'revision_tasks'
  ]
  LOOP
    EXECUTE format(
      'CREATE POLICY "%s_select_own" ON public.%I FOR SELECT USING (auth.uid() = user_id);',
      tbl, tbl
    );
    EXECUTE format(
      'CREATE POLICY "%s_insert_own" ON public.%I FOR INSERT WITH CHECK (auth.uid() = user_id);',
      tbl, tbl
    );
    EXECUTE format(
      'CREATE POLICY "%s_update_own" ON public.%I FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);',
      tbl, tbl
    );
    EXECUTE format(
      'CREATE POLICY "%s_delete_own" ON public.%I FOR DELETE USING (auth.uid() = user_id);',
      tbl, tbl
    );
  END LOOP;
END $$;

-- Auto-create profile and default preferences when a new user signs up
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, geniffy_space_id)
  VALUES (
    NEW.id,
    COALESCE(NEW.email, ''),
    NEW.raw_user_meta_data ->> 'full_name',
    'lectureflow_user_' || NEW.id::text
  )
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.learner_preferences (user_id)
  VALUES (NEW.id)
  ON CONFLICT (user_id) DO NOTHING;

  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
