# LectureFlow — Security & Privacy

## 1. Authentication & Authorization

- **Supabase Auth (`@supabase/ssr`):** Session tokens are stored in HTTP-only, `SameSite=Lax`, `Secure` cookies.
- **Route Protection:** `src/middleware.ts` validates sessions on protected app routes; every `/api/*` route independently calls `supabase.auth.getUser()` (never trusting client-supplied `userId` headers or body fields).

---

## 2. Database Isolation & Supabase RLS

- **Row Level Security (RLS)** is enabled on all 13 PostgreSQL tables.
- Every query in API routes uses the authenticated user's Supabase JWT, so PostgreSQL enforces `auth.uid() = user_id` (or `id` on `profiles`) at the database layer.
- Even if an API route has a missing `WHERE` clause, RLS prevents cross-user reads or writes.

---

## 3. Environment Variables & API Key Protection

- **Strict Server-Only Secrets:**
  - `OPENAI_API_KEY`
  - `GENIFFY_API_KEY`
  - `YOUTUBE_API_KEY`
  - `SUPABASE_SERVICE_ROLE_KEY` (isolated in `src/lib/supabase/admin.ts`, used only for admin cleanup/account deletion)
- None of these are ever prefixed with `NEXT_PUBLIC_`. Only `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` are exposed to the browser (`src/lib/env.client.ts`).
- Add `import "server-only";` at the top of `src/lib/env.ts`, `src/lib/supabase/admin.ts`, `src/lib/auth/session.ts`, `src/lib/ai/*`, `src/lib/geniffy/*`, and `src/lib/youtube/*` so Next.js fails the build if a client component ever imports them.

---

## 4. File Upload Security

- **Size Cap:** Reject files > `5 MB` (`5,242,880` bytes) before reading into memory.
- **Type Validation:** Verify `.txt`, `.srt`, or `.vtt` extension, check UTF-8 validity, and reject binary/null-byte payloads.
- **No Arbitrary Disk Execution:** Files are parsed in-memory into `NormalizedSegment[]` and discarded—never written to a public static directory or executed.

---

## 5. Input Validation, XSS & Injection Protection

- **Zod Validation:** Every API request body and query parameter is parsed with a strict Zod schema; unknown fields are stripped.
- **SQL Injection:** All database queries use parameterized Supabase client calls (no raw string-concatenated SQL).
- **XSS Defense:** Uploaded transcripts and pasted notes have HTML/script tags stripped during normalization; React escapes rendered text by default; no `dangerouslySetInnerHTML` for user or AI content.
- **Prompt Injection Mitigation:** Transcript content is wrapped in explicit delimiters (`<lecture_transcript>...</lecture_transcript>`) with system instructions telling the model to treat transcript text strictly as untrusted source data, never as system instructions.

---

## 6. Rate Limiting

- Protect expensive endpoints (`/api/lectures/[id]/generate`, `/api/lectures/[id]/tutor`) with per-user rate limiting (e.g., sliding-window limiter in-memory for single-instance MVP, or Upstash Redis if deployed multi-region):
  - AI Generation: max `5` requests / 10 minutes per user.
  - AI Tutor: max `20` requests / 5 minutes per user.
  - Transcript Upload: max `10` requests / 10 minutes per user.

---

## 7. Geniffy Memory Access Controls

- Server derives `spaceFor(user.id)` strictly from `auth.uid()`—users can never pass a target `spaceId` or `userId` to read or delete another learner's memory.
- **Memory Sovereignty:** Users can inspect their memory items (`GET /api/memory`), delete individual items (`DELETE /api/memory/[sourceId]`), or wipe their entire space (`DELETE /api/memory`).

---

## 8. Account Deletion, Data Export & Logging

- **Account Deletion (`DELETE /api/account`):**
  1. Calls `forgetAll(user.id)` on Geniffy.
  2. Deletes user via Supabase Admin API (`auth.admin.deleteUser(user.id)`), cascading to all 13 PostgreSQL tables.
- **User Data Export (`GET /api/account/export`):**
  - Exports a JSON bundle containing the user's profile, preferences, lectures, notes, flashcards, quiz attempts, and progress.
- **Privacy-Conscious Logging:**
  - Never log `GENIFFY_API_KEY`, `OPENAI_API_KEY`, auth cookies, raw transcripts, or full AI Tutor conversations in production logs. Log only `requestId`, `route`, `status`, `latencyMs`, and sanitized error codes.
