# LectureFlow — Transcript & YouTube Integration Pipeline

## 1. Official YouTube Data API v3 Capabilities & Limitations

Verified against official Google YouTube Data API v3 documentation:

1. **Public Video Metadata (`videos.list`):**
   - Endpoint: `GET https://www.googleapis.com/youtube/v3/videos?part=snippet,contentDetails&id={videoId}`
   - Auth: Server-side `YOUTUBE_API_KEY` (1 quota unit per call; default project quota = 10,000 units/day).
   - Returns: Title, channel name, description, thumbnails, and ISO 8601 duration.
   - Fallback: Public oEmbed (`https://www.youtube.com/oembed?url=...&format=json`) if `YOUTUBE_API_KEY` is omitted.
2. **Caption Track Listing (`captions.list`):**
   - Costs 50 quota units; returns track metadata (language, kind).
3. **Caption Download (`captions.download`) — Critical Limitation:**
   - Costs 200 quota units.
   - **Strictly Owner-Only:** Requires OAuth 2.0 (`https://www.googleapis.com/auth/youtube.force-ssl` or `youtubepartner`) where the authenticated user **owns or manages** the video's YouTube channel.
   - **Arbitrary third-party public video captions CANNOT be downloaded via the official YouTube Data API.**

### Architectural Decision

LectureFlow **does not** use unofficial scraping tools or claim to auto-download third-party YouTube captions. Instead:

- **Primary Path:** User-uploaded `.txt`, `.srt`, `.vtt` transcript files or pasted lecture notes alongside the YouTube URL (which provides metadata & video link).
- **Authorized Path (Optional):** For educators/creators importing their _own_ YouTube lectures, an authenticated Google OAuth flow with `youtube.force-ssl` can call `captions.download?tfmt=vtt`.
- **Graceful Fallback UX:** When a user pastes a YouTube URL, LectureFlow fetches video metadata immediately, clearly explains YouTube's owner-only caption rule, and presents a 1-click dropzone for `.srt`/`.vtt`/`.txt` or pasted notes.

---

## 2. Supported Transcript Formats & Parsing

All parsers live in `src/lib/transcripts/` and output a uniform `NormalizedSegment[]`:

```typescript
export interface NormalizedSegment {
  segmentIndex: number;
  startSeconds: number | null;
  endSeconds: number | null;
  speaker: string | null;
  content: string;
}
```

### 2.1 `.srt` (SubRip) Parser

- Strips BOM, normalizes `\r\n` to `\n`.
- Parses `HH:MM:SS,mmm --> HH:MM:SS,mmm` timestamps into integer seconds.
- Strips HTML formatting tags (`<i>`, `<b>`, `<font>`) safely.
- Detects optional `Speaker Name: text` prefixes.

### 2.2 `.vtt` (WebVTT) Parser

- Validates `WEBVTT` header; skips `NOTE`, `STYLE`, and `REGION` blocks.
- Parses `HH:MM:SS.mmm` or `MM:SS.mmm` cue timings.
- Extracts `<v Speaker Name>` voice tags into `speaker` field and strips remaining cue tags (`<c>`, `<b>`).

### 2.3 `.txt` & Pasted Notes Parser

- Detects optional inline timestamps at line starts (`[04:12]`, `(04:12)`, `04:12 -`).
- Groups untimestamped prose into logical segments (~400–600 characters on paragraph/sentence boundaries) so full-text search and AI chunking work uniformly.

---

## 3. Validation, Limits & Secure Processing

- **File Size Limit:** `5 MB` (`5,242,880` bytes) enforced both on the client and in the API route before parsing.
- **Allowed Extensions & MIME Types:** `.txt` (`text/plain`), `.srt` (`application/x-subrip`, `text/plain`), `.vtt` (`text/vtt`, `text/plain`).
- **Content Checks:** Reject binary/null-byte payloads, verify valid UTF-8, and enforce a minimum of `50` characters and maximum of `250,000` characters per lecture.
- **Sanitization:** Strip HTML/script tags from parsed text before storage and rendering; React escapes text nodes by default.
- **Segment Merging:** Adjacent short subtitle cues (< 15 words) within a 15-second window are merged into readable 2–3 sentence segments to reduce database row count and improve LLM context quality.
