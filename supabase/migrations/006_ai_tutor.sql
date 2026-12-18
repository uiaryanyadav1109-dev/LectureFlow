-- LectureFlow Phase 8: Personalized AI Tutor Conversations & Messages

-- 1. tutor_conversations
CREATE TABLE IF NOT EXISTS public.tutor_conversations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  lecture_id uuid REFERENCES public.lectures(id) ON DELETE SET NULL,
  title text NOT NULL DEFAULT 'New Tutor Session',
  teaching_mode text NOT NULL DEFAULT 'standard'
    CHECK (teaching_mode IN ('beginner', 'standard', 'exam_prep', 'deep_learning', 'practice')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_tutor_conversations_user_updated
  ON public.tutor_conversations (user_id, updated_at DESC);

CREATE TRIGGER trg_tutor_conversations_updated_at
  BEFORE UPDATE ON public.tutor_conversations
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 2. tutor_messages
CREATE TABLE IF NOT EXISTS public.tutor_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id uuid NOT NULL REFERENCES public.tutor_conversations(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('user', 'assistant')),
  content text NOT NULL,
  sources jsonb NOT NULL DEFAULT '[]'::jsonb,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_tutor_messages_conv_created
  ON public.tutor_messages (conversation_id, created_at ASC);

-- Enable Row-Level Security
ALTER TABLE public.tutor_conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tutor_messages ENABLE ROW LEVEL SECURITY;

-- tutor_conversations RLS policies
CREATE POLICY "tutor_conversations_select_own" ON public.tutor_conversations
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "tutor_conversations_insert_own" ON public.tutor_conversations
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "tutor_conversations_update_own" ON public.tutor_conversations
  FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "tutor_conversations_delete_own" ON public.tutor_conversations
  FOR DELETE USING (auth.uid() = user_id);

-- tutor_messages RLS policies
CREATE POLICY "tutor_messages_select_own" ON public.tutor_messages
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "tutor_messages_insert_own" ON public.tutor_messages
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "tutor_messages_update_own" ON public.tutor_messages
  FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "tutor_messages_delete_own" ON public.tutor_messages
  FOR DELETE USING (auth.uid() = user_id);
