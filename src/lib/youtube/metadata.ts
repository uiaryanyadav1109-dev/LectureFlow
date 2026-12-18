import "server-only";

export interface YouTubeMetadata {
  videoId: string;
  canonicalUrl: string;
  title: string;
  channelName: string | null;
  thumbnailUrl: string;
  durationSeconds: number | null;
  captionNote: string;
}

const CAPTION_POLICY_NOTE =
  "YouTube restricts official caption downloads to video owners. Upload a .txt, .srt, or .vtt transcript or paste your lecture notes below.";

export function extractYouTubeVideoId(rawUrl: string): string | null {
  try {
    const parsed = new URL(rawUrl.trim());
    const host = parsed.hostname.replace(/^www\./, "").toLowerCase();

    if (host === "youtu.be") {
      const id = parsed.pathname.split("/").filter(Boolean)[0];
      return id && /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
    }

    if (host === "youtube.com" || host === "m.youtube.com") {
      const vParam = parsed.searchParams.get("v");
      if (vParam && /^[a-zA-Z0-9_-]{11}$/.test(vParam)) {
        return vParam;
      }

      const parts = parsed.pathname.split("/").filter(Boolean);
      if ((parts[0] === "shorts" || parts[0] === "embed") && parts[1]) {
        return /^[a-zA-Z0-9_-]{11}$/.test(parts[1]) ? parts[1] : null;
      }
    }

    return null;
  } catch {
    return null;
  }
}

export function parseIso8601Duration(iso: string): number | null {
  const match = iso.match(/^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/);
  if (!match) return null;
  const hours = Number(match[1] ?? 0);
  const minutes = Number(match[2] ?? 0);
  const seconds = Number(match[3] ?? 0);
  return hours * 3600 + minutes * 60 + seconds;
}

export async function fetchYouTubeMetadata(rawUrl: string): Promise<YouTubeMetadata> {
  const videoId = extractYouTubeVideoId(rawUrl);
  if (!videoId) {
    throw new Error("Invalid YouTube URL. Please provide a standard watch or youtu.be link.");
  }

  const canonicalUrl = `https://www.youtube.com/watch?v=${videoId}`;
  const fallbackThumb = `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
  const apiKey = process.env.YOUTUBE_API_KEY?.trim();

  if (apiKey) {
    try {
      const apiUrl = new URL("https://www.googleapis.com/youtube/v3/videos");
      apiUrl.searchParams.set("part", "snippet,contentDetails");
      apiUrl.searchParams.set("id", videoId);
      apiUrl.searchParams.set("key", apiKey);

      const res = await fetch(apiUrl.toString(), { signal: AbortSignal.timeout(8000) });
      if (res.ok) {
        const json = await res.json();
        const item = json?.items?.[0];
        if (item) {
          const snippet = item.snippet ?? {};
          const durationIso = item.contentDetails?.duration as string | undefined;
          const thumb =
            snippet.thumbnails?.high?.url ??
            snippet.thumbnails?.medium?.url ??
            fallbackThumb;

          return {
            videoId,
            canonicalUrl,
            title: String(snippet.title ?? `YouTube Lecture (${videoId})`),
            channelName: snippet.channelTitle ? String(snippet.channelTitle) : null,
            thumbnailUrl: String(thumb),
            durationSeconds: durationIso ? parseIso8601Duration(durationIso) : null,
            captionNote: CAPTION_POLICY_NOTE,
          };
        }
      }
    } catch {
      // Fall through to oEmbed
    }
  }

  try {
    const oembedUrl = `https://www.youtube.com/oembed?url=${encodeURIComponent(canonicalUrl)}&format=json`;
    const res = await fetch(oembedUrl, { signal: AbortSignal.timeout(8000) });
    if (res.ok) {
      const data = await res.json();
      return {
        videoId,
        canonicalUrl,
        title: String(data.title ?? `YouTube Lecture (${videoId})`),
        channelName: data.author_name ? String(data.author_name) : null,
        thumbnailUrl: data.thumbnail_url ? String(data.thumbnail_url) : fallbackThumb,
        durationSeconds: null,
        captionNote: CAPTION_POLICY_NOTE,
      };
    }
  } catch {
    // Fall through to minimal metadata
  }

  return {
    videoId,
    canonicalUrl,
    title: `YouTube Lecture (${videoId})`,
    channelName: null,
    thumbnailUrl: fallbackThumb,
    durationSeconds: null,
    captionNote: CAPTION_POLICY_NOTE,
  };
}
