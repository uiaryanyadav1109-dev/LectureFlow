import "server-only";
import { invokeStructuredCompletion, isOpenAIConfigured } from "@/lib/ai/client";
import { buildQuizPrompt } from "@/lib/ai/prompts/quiz.prompt";
import { QuizGenerationOutputSchema } from "@/lib/ai/schemas/quiz.schema";
import { createClient } from "@/lib/supabase/server";
import { verifySourceReferences } from "@/services/ai/generation-validation.service";
import { loadLectureTranscriptContext } from "@/services/ai/transcript-context.service";
import { retrievePersonalizedContext } from "@/services/memory/memory-retrieval.service";

export async function generateQuizForLecture(params: {
  userId: string;
  lectureId: string;
  questionCount?: number;
  difficulty?: "easy" | "medium" | "hard" | "mixed";
  questionTypes?: string[];
  topicsFilter?: string[];
  timeLimitSeconds?: number | null;
}) {
  if (!isOpenAIConfigured()) {
    throw new Error("OPENAI_API_KEY is not configured on the server.");
  }

  const context = await loadLectureTranscriptContext(params.userId, params.lectureId);
  if (!context) {
    return null;
  }

  const questionCount = Math.min(20, Math.max(3, params.questionCount ?? 6));
  const difficulty = params.difficulty ?? "mixed";
  const questionTypes =
    params.questionTypes && params.questionTypes.length > 0
      ? params.questionTypes
      : ["mcq", "true_false", "short_answer"];

  let personalization = null;
  try {
    personalization = await retrievePersonalizedContext({
      userId: params.userId,
      topic: context.lecture.title,
      task: "Generate quiz",
    });
  } catch {
    personalization = null;
  }

  const transcriptText = context.isLargeTranscript
    ? context.chunks.slice(0, 2).join("\n\n")
    : context.formattedText;

  const prompts = buildQuizPrompt({
    lectureTitle: context.lecture.title,
    transcriptText,
    questionCount,
    difficulty,
    questionTypes,
    topicsFilter: params.topicsFilter,
    personalization,
  });

  const res = await invokeStructuredCompletion({
    schema: QuizGenerationOutputSchema,
    schemaName: "quiz_generation",
    ...prompts,
  });

  const supabase = await createClient();
  const { data: quiz, error: quizErr } = await supabase
    .from("quizzes")
    .insert({
      lecture_id: params.lectureId,
      user_id: params.userId,
      title: res.data.quizTitle,
      difficulty,
      time_limit_seconds: params.timeLimitSeconds ?? null,
      question_count: res.data.questions.length,
    })
    .select("id")
    .single();

  if (quizErr || !quiz) {
    throw new Error("Unable to create quiz.");
  }

  const questionRows = res.data.questions.map((q, index) => {
    const verifiedRefs = verifySourceReferences(q.sourceReferences, context.segmentMap);
    return {
      quiz_id: quiz.id,
      user_id: params.userId,
      question_index: index,
      question_type: q.questionType,
      prompt: q.prompt,
      options: q.options,
      correct_answer: q.correctAnswer,
      correct_answers: q.correctAnswers,
      explanation: q.explanation,
      difficulty: q.difficulty,
      topic_tag: q.topicTag,
      marks: q.marks,
      source_timestamp: verifiedRefs[0]?.timestampSeconds ?? null,
      source_references: verifiedRefs,
    };
  });

  const { error: qErr } = await supabase.from("quiz_questions").insert(questionRows);
  if (qErr) {
    throw new Error("Unable to save quiz questions.");
  }

  return {
    quizId: quiz.id as string,
    title: res.data.quizTitle,
    questionCount: questionRows.length,
    modelUsed: res.modelUsed,
  };
}
