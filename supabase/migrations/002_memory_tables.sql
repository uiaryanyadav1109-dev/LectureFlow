-- LectureFlow Phase 4: Geniffy Memory Tracking Tables
-- Reuses existing learner_preferences table from 001_initial_schema.sql

-- 1. memory_profiles: Tracks per-user Geniffy space status without storing secrets
CREATE TABLE public.memory_profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  geniffy_space_id text NOT NULL UNIQUE,
  status text NOT NULL DEFAULT 'active'
    CHECK (status IN ('active', 'degraded', 'cleared')),
  last_synced_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_memory_profiles_updated_at
  BEFORE UPDATE ON public.memory_profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 2. memory_events: Non-sensitive audit log of memory operations (no raw memory text or secrets)
CREATE TABLE public.memory_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  category text NOT NULL
    CHECK (category IN (
      'learning_preference',
      'learning_goal',
      'topic_progress',
      'learning_history',
      'explicit_instruction',
      'system'
    )),
  source text NOT NULL,
  source_id text,
  operation text NOT NULL
    CHECK (operation IN ('add', 'delete_item', 'forget_space', 'sync_preferences')),
  status text NOT NULL
    CHECK (status IN ('succeeded', 'failed', 'skipped')),
  error_code text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_memory_events_user_created ON public.memory_events (user_id, created_at DESC);

-- Enable Row-Level Security
ALTER TABLE public.memory_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.memory_events ENABLE ROW LEVEL SECURITY;

-- memory_profiles RLS policies
CREATE POLICY "memory_profiles_select_own" ON public.memory_profiles
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "memory_profiles_insert_own" ON public.memory_profiles
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "memory_profiles_update_own" ON public.memory_profiles
  FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "memory_profiles_delete_own" ON public.memory_profiles
  FOR DELETE USING (auth.uid() = user_id);

-- memory_events RLS policies
CREATE POLICY "memory_events_select_own" ON public.memory_events
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "memory_events_insert_own" ON public.memory_events
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "memory_events_delete_own" ON public.memory_events
  FOR DELETE USING (auth.uid() = user_id);
