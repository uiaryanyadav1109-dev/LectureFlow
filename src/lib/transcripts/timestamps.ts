export function parseTimestampToSeconds(ts: string): number | null {
  const cleaned = ts.trim().replace(",", ".");
  const match = cleaned.match(/^(?:(\d{1,2}):)?(\d{1,2}):(\d{2})(?:\.(\d{1,3}))?$/);
  if (!match) return null;

  const hours = match[1] !== undefined ? Number(match[1]) : 0;
  const minutes = Number(match[2]);
  const seconds = Number(match[3]);

  if (minutes >= 60 || seconds >= 60) return null;
  return hours * 3600 + minutes * 60 + seconds;
}

export function validateTimestampRange(
  startSeconds: number | null,
  endSeconds: number | null
): { valid: boolean; start: number | null; end: number | null } {
  if (startSeconds === null) {
    return { valid: true, start: null, end: null };
  }
  if (startSeconds < 0) {
    return { valid: false, start: null, end: null };
  }
  if (endSeconds !== null && endSeconds < startSeconds) {
    return { valid: false, start: startSeconds, end: startSeconds };
  }
  return { valid: true, start: startSeconds, end: endSeconds };
}

export function formatTimestamp(seconds: number | null): string | null {
  if (seconds === null || seconds < 0) return null;
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);
  if (hrs > 0) {
    return `${String(hrs).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}
