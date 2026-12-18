-- LectureFlow Phase 5: Lecture Import States, Storage Metadata & Private Bucket RLS

-- 1. Expand lectures.status and add description
ALTER TABLE public.lectures
  ADD COLUMN IF NOT EXISTS description text;

ALTER TABLE public.lectures
  DROP CONSTRAINT IF EXISTS lectures_status_check;

ALTER TABLE public.lectures
  ADD CONSTRAINT lectures_status_check
  CHECK (status IN (
    'draft',
    'validating',
    'uploading',
    'processing',
    'needs_transcript',
    'ready',
    'generating',
    'completed',
    'failed'
  ));

-- 2. Add storage & deduplication metadata to lecture_sources
ALTER TABLE public.lecture_sources
  ADD COLUMN IF NOT EXISTS mime_type text,
  ADD COLUMN IF NOT EXISTS storage_path text,
  ADD COLUMN IF NOT EXISTS content_hash text;

CREATE INDEX IF NOT EXISTS idx_lecture_sources_user_hash
  ON public.lecture_sources (user_id, content_hash);

-- 3. Create private Supabase Storage bucket for uploaded lecture files
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'lecture-sources',
  'lecture-sources',
  false,
  5242880,
  ARRAY['text/plain', 'text/vtt', 'application/x-subrip']
)
ON CONFLICT (id) DO UPDATE SET
  public = false,
  file_size_limit = 5242880,
  allowed_mime_types = ARRAY['text/plain', 'text/vtt', 'application/x-subrip'];

-- 4. Private Storage RLS Policies: path must begin with <auth.uid()>/
CREATE POLICY "lecture_sources_storage_select_own"
  ON storage.objects FOR SELECT
  USING (
    bucket_id = 'lecture-sources'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "lecture_sources_storage_insert_own"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'lecture-sources'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "lecture_sources_storage_delete_own"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'lecture-sources'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );
