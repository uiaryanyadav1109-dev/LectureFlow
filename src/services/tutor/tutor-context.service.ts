import "server-only";
import { MAX_HISTORY_MESSAGES } from "@/lib/tutor/tutor-config";

export interface ChatTurn {
  role: "user" | "assistant";
  content: string;
}

export function trimConversationWindow(
  messages: ChatTurn[],
  maxMessages = MAX_HISTORY_MESSAGES
): { recentMessages: ChatTurn[]; olderSummary: string | null } {
  if (messages.length <= maxMessages) {
    return { recentMessages: messages, olderSummary: null };
  }

  const cutoff = messages.length - maxMessages;
  const older = messages.slice(0, cutoff);
  const recentMessages = messages.slice(cutoff);

  const summaryLines = older
    .filter((m) => m.role === "user")
    .slice(-4)
    .map((m) => `- Learner asked: ${m.content.slice(0, 120)}`);

  const olderSummary =
    summaryLines.length > 0 ? `Earlier in this conversation:\n${summaryLines.join("\n")}` : null;

  return { recentMessages, olderSummary };
}
