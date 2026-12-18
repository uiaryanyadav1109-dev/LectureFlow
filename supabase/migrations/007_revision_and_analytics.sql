-- LectureFlow Phase 9: Personalized Revision Planner & Learning Analytics

-- 1. study_goals
CREATE TABLE IF NOT EXISTS public.study_goals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  subject_name text NOT NULL,
  topics jsonb NOT NULL DEFAULT '[]'::jsonb,
  exam_date date,
  target_completion_date date,
  daily_study_minutes integer NOT NULL DEFAULT 60
    CHECK (daily_study_minutes BETWEEN 15 AND 480),
  preferred_days jsonb NOT NULL DEFAULT '[1,2,3,4,5]'::jsonb,
  session_minutes integer NOT NULL DEFAULT 30
    CHECK (session_minutes BETWEEN 10 AND 180),
  break_minutes integer NOT NULL DEFAULT 5
    CHECK (break_minutes BETWEEN 0 AND 60),
  preferred_methods jsonb NOT NULL DEFAULT '["review_notes","review_flashcards","attempt_quiz"]'::jsonb,
  timezone text NOT NULL DEFAULT 'UTC',
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_study_goals_user_active
  ON public.study_goals (user_id, is_active, updated_at DESC);

CREATE TRIGGER trg_study_goals_updated_at
  BEFORE UPDATE ON public.study_goals
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 2. Extend revision_tasks
ALTER TABLE public.revision_tasks
  DROP CONSTRAINT IF EXISTS revision_tasks_status_check;

ALTER TABLE public.revision_tasks
  ADD CONSTRAINT revision_tasks_status_check
  CHECK (status IN ('pending', 'completed', 'skipped', 'dismissed'));

ALTER TABLE public.revision_tasks
  ADD COLUMN IF NOT EXISTS goal_id uuid REFERENCES public.study_goals(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS subject_name text,
  ADD COLUMN IF NOT EXISTS task_title text,
  ADD COLUMN IF NOT EXISTS task_type text NOT NULL DEFAULT 'practice_weak_topics'
    CHECK (task_type IN (
      'review_notes',
      'revise_concepts',
      'review_flashcards',
      'practice_weak_topics',
      'attempt_quiz',
      'ask_tutor',
      'overdue_revision',
      'self_assessment'
    )),
  ADD COLUMN IF NOT EXISTS recommended_minutes integer NOT NULL DEFAULT 25
    CHECK (recommended_minutes BETWEEN 5 AND 240),
  ADD COLUMN IF NOT EXISTS scheduled_date date NOT NULL DEFAULT CURRENT_DATE,
  ADD COLUMN IF NOT EXISTS start_time text,
  ADD COLUMN IF NOT EXISTS sort_order integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS evidence_category text NOT NULL DEFAULT 'insufficient_data'
    CHECK (evidence_category IN (
      'verified_weak',
      'needs_practice',
      'insufficient_data',
      'user_priority'
    )),
  ADD COLUMN IF NOT EXISTS completed_at timestamptz,
  ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

CREATE INDEX IF NOT EXISTS idx_revision_tasks_user_sched
  ON public.revision_tasks (user_id, scheduled_date, status);

CREATE TRIGGER trg_revision_tasks_updated_at
  BEFORE UPDATE ON public.revision_tasks
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 3. study_sessions (explicit user-started/ended study tracking)
CREATE TABLE IF NOT EXISTS public.study_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  lecture_id uuid REFERENCES public.lectures(id) ON DELETE SET NULL,
  subject_name text,
  topic_name text,
  session_type text NOT NULL DEFAULT 'revision'
    CHECK (session_type IN ('reading', 'flashcards', 'quiz', 'tutor', 'revision')),
  status text NOT NULL DEFAULT 'active'
    CHECK (status IN ('active', 'completed', 'interrupted')),
  started_at timestamptz NOT NULL DEFAULT now(),
  ended_at timestamptz,
  duration_seconds integer NOT NULL DEFAULT 0
    CHECK (duration_seconds >= 0 AND duration_seconds <= 28800),
  notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_study_sessions_user_started
  ON public.study_sessions (user_id, started_at DESC);

-- Prevent duplicate active study sessions per user
CREATE UNIQUE INDEX IF NOT EXISTS idx_study_sessions_active_unique
  ON public.study_sessions (user_id)
  WHERE status = 'active';

-- Enable RLS
ALTER TABLE public.study_goals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.study_sessions ENABLE ROW LEVEL SECURITY;

DO $$
DECLARE
  tbl text;
BEGIN
  FOREACH tbl IN ARRAY ARRAY['study_goals', 'study_sessions']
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
