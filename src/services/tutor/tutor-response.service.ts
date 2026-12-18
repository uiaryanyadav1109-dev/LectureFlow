import "server-only";
import { getOpenAIClient, isOpenAIConfigured, mapOpenAIError } from "@/lib/ai/client";
import { createClient } from "@/lib/supabase/server";
import type { TeachingMode } from "@/lib/tutor/tutor-config";
import { buildTutorSystemPrompt } from "@/lib/tutor/tutor-prompts";
import {
  buildSuggestedActions,
  verifyTutorCitations,
} from "@/services/tutor/tutor-citation.service";
import { trimConversationWindow, type ChatTurn } from "@/services/tutor/tutor-context.service";
import { getTutorPersonalization } from "@/services/tutor/tutor-memory.service";
import { retrieveTutorContext } from "@/services/tutor/tutor-retrieval.service";

export async function createTutorStreamResponse(params: {
  userId: string;
  conversationId: string;
  userMessage: string;
  programmingLanguage?: string;
  topicFilter?: string;
  signal: AbortSignal;
  skipUserInsert?: boolean;
}): Promise<Response> {
  if (!isOpenAIConfigured()) {
    return new Response(
      JSON.stringify({
        error: { code: "OPENAI_NOT_CONFIGURED", message: "OPENAI_API_KEY is not configured." },
      }),
      { status: 503, headers: { "Content-Type": "application/json" } }
    );
  }

  const supabase = await createClient();
  const { data: conversation } = await supabase
    .from("tutor_conversations")
    .select("*")
    .eq("id", params.conversationId)
    .eq("user_id", params.userId)
    .maybeSingle();

  if (!conversation) {
    return new Response(
      JSON.stringify({ error: { code: "NOT_FOUND", message: "Conversation not found." } }),
      { status: 404, headers: { "Content-Type": "application/json" } }
    );
  }

  const { data: existingMsgs } = await supabase
    .from("tutor_messages")
    .select("role, content")
    .eq("conversation_id", params.conversationId)
    .eq("user_id", params.userId)
    .order("created_at", { ascending: true });

  if (!params.skipUserInsert) {
    const { error: insErr } = await supabase.from("tutor_messages").insert({
      conversation_id: params.conversationId,
      user_id: params.userId,
      role: "user",
      content: params.userMessage,
    });
    if (insErr) {
      return new Response(
        JSON.stringify({ error: { code: "DATABASE_ERROR", message: "Unable to save message." } }),
        { status: 500, headers: { "Content-Type": "application/json" } }
      );
    }
  }

  const history: ChatTurn[] = (existingMsgs ?? []).map((m) => ({
    role: m.role as "user" | "assistant",
    content: String(m.content),
  }));
  if (!params.skipUserInsert) {
    history.push({ role: "user", content: params.userMessage });
  }

  const { recentMessages, olderSummary } = trimConversationWindow(history);
  const retrieval = await retrieveTutorContext({
    userId: params.userId,
    lectureId: (conversation.lecture_id as string | null) ?? null,
    query: params.userMessage,
    topicFilter: params.topicFilter,
  });

  const personalization = await getTutorPersonalization(
    params.userId,
    retrieval.lectureTitle ?? params.userMessage.slice(0, 80)
  );

  const teachingMode = conversation.teaching_mode as TeachingMode;
  const systemPrompt = buildTutorSystemPrompt({
    teachingMode,
    personalization,
    programmingLanguage: params.programmingLanguage,
    lectureTitle: retrieval.lectureTitle,
    retrievedSegmentsText: retrieval.formattedSegments,
    retrievedNotesText: retrieval.formattedNotes,
    olderSummary,
  });

  const { client, defaultModel } = getOpenAIClient();
  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      const sendEvent = (payload: Record<string, unknown>) => {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(payload)}\n\n`));
      };

      let fullText = "";
      let modelUsed = defaultModel;

      try {
        const completionStream = await client.chat.completions.create(
          {
            model: defaultModel,
            temperature: 0.3,
            stream: true,
            messages: [
              { role: "system", content: systemPrompt },
              ...recentMessages.map((m) => ({ role: m.role, content: m.content })),
            ],
          },
          { signal: params.signal }
        );

        for await (const chunk of completionStream) {
          if (chunk.model) modelUsed = chunk.model;
          const delta = chunk.choices[0]?.delta?.content ?? "";
          if (delta) {
            fullText += delta;
            sendEvent({ type: "delta", text: delta });
          }
        }

        const verifiedSources = verifyTutorCitations({
          responseText: fullText,
          segmentMap: retrieval.segmentMap,
          lectureId: retrieval.lectureId,
          lectureTitle: retrieval.lectureTitle,
        });
        const suggestions = buildSuggestedActions({
          teachingMode,
          topicNames: retrieval.topicNames,
        });

        const { data: savedMsg, error: saveErr } = await supabase
          .from("tutor_messages")
          .insert({
            conversation_id: params.conversationId,
            user_id: params.userId,
            role: "assistant",
            content: fullText,
            sources: verifiedSources,
            metadata: {
              model_used: modelUsed,
              teaching_mode: teachingMode,
              personalization_used: Boolean(personalization?.memory_available),
              suggestions,
            },
          })
          .select()
          .single();

        await supabase
          .from("tutor_conversations")
          .update({ updated_at: new Date().toISOString() })
          .eq("id", params.conversationId)
          .eq("user_id", params.userId);

        if (saveErr || !savedMsg) {
          sendEvent({
            type: "error",
            message: "Response generated but could not be persisted.",
          });
        } else {
          sendEvent({
            type: "done",
            message: savedMsg,
            sources: verifiedSources,
            suggestions,
          });
        }
      } catch (err) {
        if (params.signal.aborted && fullText.trim().length > 0) {
          await supabase.from("tutor_messages").insert({
            conversation_id: params.conversationId,
            user_id: params.userId,
            role: "assistant",
            content: `${fullText}\n\n[Generation stopped by learner]`,
            sources: [],
            metadata: { partial: true, teaching_mode: teachingMode },
          });
        } else if (!params.signal.aborted) {
          const mapped = mapOpenAIError(err);
          sendEvent({ type: "error", message: mapped.message });
        }
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
