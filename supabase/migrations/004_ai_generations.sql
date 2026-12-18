-- LectureFlow Phase 6: AI Learning Generation Tables & Job Tracking
-- Reuses existing learning_notes table from 001_initial_schema.sql

-- 1. lecture_summaries (short & detailed summaries per lecture)
CREATE TABLE IF NOT EXISTS public.lecture_summaries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lecture_id uuid NOT NULL REFERENCES public.lectures(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  summary_length text NOT NULL CHECK (summary_length IN ('short', 'detailed')),
  main_topic text NOT NULL,
  overview text NOT NULL,
  sections jsonb NOT NULL DEFAULT '[]'::jsonb,
  key_takeaways jsonb NOT NULL DEFAULT '[]'::jsonb,
  terminology jsonb NOT NULL DEFAULT '[]'::jsonb,
  source_references jsonb NOT NULL DEFAULT '[]'::jsonb,
  uncovered_note text,
  model_used text NOT NULL,
  usage_tokens jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (lecture_id, summary_length)
);

CREATE INDEX IF NOT EXISTS idx_lecture_summaries_lecture
  ON public.lecture_summaries (lecture_id);

CREATE TRIGGER trg_lecture_summaries_updated_at
  BEFORE UPDATE ON public.lecture_summaries
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 2. lecture_topics (extracted topics with transparent importance evidence)
CREATE TABLE IF NOT EXISTS public.lecture_topics (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lecture_id uuid NOT NULL REFERENCES public.lectures(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  topic_index integer NOT NULL,
  title text NOT NULL,
  description text NOT NULL,
  subtopics jsonb NOT NULL DEFAULT '[]'::jsonb,
  source_segment_indices jsonb NOT NULL DEFAULT '[]'::jsonb,
  start_seconds integer,
  end_seconds integer,
  importance_level text NOT NULL CHECK (importance_level IN ('high', 'medium', 'supporting')),
  importance_evidence text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (lecture_id, topic_index)
);

CREATE INDEX IF NOT EXISTS idx_lecture_topics_lecture
  ON public.lecture_topics (lecture_id, topic_index);

-- 3. generation_jobs (tracks pending/processing/completed/failed states)
CREATE TABLE IF NOT EXISTS public.generation_jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lecture_id uuid NOT NULL REFERENCES public.lectures(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  generation_type text NOT NULL
    CHECK (generation_type IN ('short_summary', 'detailed_summary', 'notes', 'topics')),
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'processing', 'completed', 'failed', 'cancelled')),
  model_used text,
  personalization_used boolean NOT NULL DEFAULT false,
  usage_tokens jsonb,
  error_message text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_generation_jobs_lecture_created
  ON public.generation_jobs (lecture_id, created_at DESC);

-- Prevent duplicate concurrent active jobs for the same lecture & generation_type
CREATE UNIQUE INDEX IF NOT EXISTS idx_generation_jobs_active_unique
  ON public.generation_jobs (lecture_id, generation_type)
  WHERE status IN ('pending', 'processing');

CREATE TRIGGER trg_generation_jobs_updated_at
  BEFORE UPDATE ON public.generation_jobs
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Enable Row-Level Security
ALTER TABLE public.lecture_summaries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lecture_topics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.generation_jobs ENABLE ROW LEVEL SECURITY;

DO $$
DECLARE
  tbl text;
BEGIN
  FOREACH tbl IN ARRAY ARRAY['lecture_summaries', 'lecture_topics', 'generation_jobs']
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
