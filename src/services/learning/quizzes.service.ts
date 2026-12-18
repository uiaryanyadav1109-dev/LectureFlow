import "server-only";
import { invokeStructuredCompletion, isOpenAIConfigured } from "@/lib/ai/client";
import { buildShortAnswerGradingPrompt } from "@/lib/ai/prompts/quiz.prompt";
import { ShortAnswerEvaluationSchema } from "@/lib/ai/schemas/quiz.schema";
import { createClient } from "@/lib/supabase/server";
import { writeLearnerMemory } from "@/services/memory/memory-write.service";

export interface ObjectiveQuestionRecord {
  id: string;
  question_type: string;
  correct_answer: string;
  correct_answers: string[] | null;
  marks: number;
  prompt: string;
  explanation: string;
  topic_tag: string;
}

export function evaluateObjectiveQuestion(
  question: Pick<
    ObjectiveQuestionRecord,
    "question_type" | "correct_answer" | "correct_answers" | "marks"
  >,
  userAnswer: string | string[] | null | undefined
): { isCorrect: boolean; earnedMarks: number } {
  if (!userAnswer || (Array.isArray(userAnswer) && userAnswer.length === 0)) {
    return { isCorrect: false, earnedMarks: 0 };
  }

  if (question.question_type === "multi_select") {
    const expected = new Set(
      (question.correct_answers ?? question.correct_answer.split(","))
        .map((s) => s.trim().toLowerCase())
        .filter(Boolean)
    );
    const actualList = Array.isArray(userAnswer) ? userAnswer : String(userAnswer).split(",");
    const actual = new Set(actualList.map((s) => s.trim().toLowerCase()).filter(Boolean));
    const isCorrect =
      expected.size > 0 &&
      expected.size === actual.size &&
      [...expected].every((v) => actual.has(v));
    return { isCorrect, earnedMarks: isCorrect ? question.marks : 0 };
  }

  const normalizedUser = String(Array.isArray(userAnswer) ? userAnswer[0] : userAnswer)
    .trim()
    .toLowerCase();
  const normalizedCorrect = question.correct_answer.trim().toLowerCase();
  const isCorrect = normalizedUser === normalizedCorrect;
  return { isCorrect, earnedMarks: isCorrect ? question.marks : 0 };
}

export async function listQuizzes(userId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("quizzes")
    .select("*, lectures(id, title)")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (error) throw new Error("Unable to load quizzes.");
  return data ?? [];
}

/**
 * Returns quiz metadata & questions WITHOUT correct_answer, correct_answers, or explanation.
 */
export async function getQuizForTaking(userId: string, quizId: string) {
  const supabase = await createClient();
  const { data: quiz } = await supabase
    .from("quizzes")
    .select("*, lectures(id, title)")
    .eq("id", quizId)
    .eq("user_id", userId)
    .maybeSingle();

  if (!quiz) return null;

  const { data: questions } = await supabase
    .from("quiz_questions")
    .select("id, question_index, question_type, prompt, options, difficulty, topic_tag, marks")
    .eq("quiz_id", quizId)
    .eq("user_id", userId)
    .order("question_index", { ascending: true });

  const { data: attempts } = await supabase
    .from("quiz_attempts")
    .select("id, status, score_percent, earned_marks, total_marks, completed_at")
    .eq("quiz_id", quizId)
    .eq("user_id", userId)
    .order("completed_at", { ascending: false })
    .limit(10);

  return {
    quiz,
    questions: questions ?? [],
    attempts: attempts ?? [],
  };
}

export async function startQuizAttempt(userId: string, quizId: string) {
  const supabase = await createClient();
  const { data: quiz } = await supabase
    .from("quizzes")
    .select("id, time_limit_seconds")
    .eq("id", quizId)
    .eq("user_id", userId)
    .maybeSingle();

  if (!quiz) return null;

  const { data: questions } = await supabase
    .from("quiz_questions")
    .select("marks")
    .eq("quiz_id", quizId)
    .eq("user_id", userId);

  const totalMarks = (questions ?? []).reduce((sum, q) => sum + Number(q.marks ?? 1), 0);
  const now = new Date();
  const expiresAt = quiz.time_limit_seconds
    ? new Date(now.getTime() + Number(quiz.time_limit_seconds) * 1000).toISOString()
    : null;

  const { data: attempt, error } = await supabase
    .from("quiz_attempts")
    .insert({
      quiz_id: quizId,
      user_id: userId,
      status: "in_progress",
      started_at: now.toISOString(),
      expires_at: expiresAt,
      score_percent: 0,
      total_marks: totalMarks,
      earned_marks: 0,
      answers: [],
    })
    .select()
    .single();

  if (error || !attempt) throw new Error("Unable to start quiz attempt.");
  return attempt;
}

export class AttemptAlreadySubmittedError extends Error {
  constructor() {
    super("This quiz attempt has already been submitted.");
    this.name = "AttemptAlreadySubmittedError";
  }
}

export async function submitQuizAttempt(
  userId: string,
  attemptId: string,
  input: {
    answers: Array<{ questionId: string; userAnswer: string | string[] | null }>;
    flaggedQuestions?: string[];
  }
) {
  const supabase = await createClient();
  const { data: attempt } = await supabase
    .from("quiz_attempts")
    .select("*")
    .eq("id", attemptId)
    .eq("user_id", userId)
    .maybeSingle();

  if (!attempt) return null;
  if (attempt.status === "submitted") {
    throw new AttemptAlreadySubmittedError();
  }

  // Server-side timer check (5-second network grace)
  const expired =
    attempt.expires_at !== null &&
    Date.now() > new Date(String(attempt.expires_at)).getTime() + 5000;

  const { data: questions } = await supabase
    .from("quiz_questions")
    .select("*")
    .eq("quiz_id", attempt.quiz_id)
    .eq("user_id", userId)
    .order("question_index", { ascending: true });

  const questionList = (questions ?? []) as ObjectiveQuestionRecord[];
  const answerMap = new Map(input.answers.map((a) => [a.questionId, a.userAnswer]));

  let totalMarks = 0;
  let earnedMarks = 0;
  const topicStats = new Map<string, { total: number; earned: number }>();
  const gradedRecords: Array<{
    attempt_id: string;
    question_id: string;
    user_id: string;
    user_answer: string | string[] | null;
    is_correct: boolean;
    earned_marks: number;
    ai_assisted: boolean;
    feedback: string;
  }> = [];

  for (const q of questionList) {
    totalMarks += q.marks;
    const rawUserAnswer = answerMap.get(q.id) ?? null;
    const tStat = topicStats.get(q.topic_tag) ?? { total: 0, earned: 0 };
    tStat.total += q.marks;

    let isCorrect = false;
    let qEarned = 0;
    let aiAssisted = false;
    let feedback = q.explanation;

    if (!rawUserAnswer || (Array.isArray(rawUserAnswer) && rawUserAnswer.length === 0)) {
      isCorrect = false;
      qEarned = 0;
      feedback = "Question left unanswered.";
    } else if (
      q.question_type === "mcq" ||
      q.question_type === "multi_select" ||
      q.question_type === "true_false"
    ) {
      const evalRes = evaluateObjectiveQuestion(q, rawUserAnswer);
      isCorrect = evalRes.isCorrect;
      qEarned = evalRes.earnedMarks;
    } else {
      // short_answer or conceptual
      const textAnswer = String(
        Array.isArray(rawUserAnswer) ? rawUserAnswer.join(" ") : rawUserAnswer
      ).trim();

      if (isOpenAIConfigured() && textAnswer.length > 0) {
        try {
          const prompt = buildShortAnswerGradingPrompt({
            questionPrompt: q.prompt,
            modelAnswer: q.correct_answer,
            explanation: q.explanation,
            userAnswer: textAnswer,
          });
          const aiRes = await invokeStructuredCompletion({
            schema: ShortAnswerEvaluationSchema,
            schemaName: "short_answer_grading",
            ...prompt,
          });
          isCorrect = aiRes.data.isCorrect;
          qEarned = Number((q.marks * aiRes.data.scoreRatio).toFixed(2));
          aiAssisted = true;
          feedback = aiRes.data.feedback;
        } catch {
          aiAssisted = false;
          isCorrect = textAnswer
            .toLowerCase()
            .includes(q.correct_answer.toLowerCase().slice(0, 20));
          qEarned = isCorrect ? q.marks : 0;
        }
      } else {
        isCorrect = textAnswer.toLowerCase().includes(q.correct_answer.toLowerCase().slice(0, 20));
        qEarned = isCorrect ? q.marks : 0;
      }
    }

    earnedMarks += qEarned;
    tStat.earned += qEarned;
    topicStats.set(q.topic_tag, tStat);

    gradedRecords.push({
      attempt_id: attemptId,
      question_id: q.id,
      user_id: userId,
      user_answer: rawUserAnswer,
      is_correct: isCorrect,
      earned_marks: qEarned,
      ai_assisted: aiAssisted,
      feedback,
    });
  }

  await supabase.from("quiz_attempt_answers").upsert(gradedRecords, {
    onConflict: "attempt_id,question_id",
  });

  const scorePercent = totalMarks > 0 ? Math.round((earnedMarks / totalMarks) * 100) : 0;
  const topicBreakdown = [...topicStats.entries()].map(([topic, stat]) => ({
    topic,
    totalMarks: stat.total,
    earnedMarks: stat.earned,
    percent: stat.total > 0 ? Math.round((stat.earned / stat.total) * 100) : 0,
  }));
  const weakTopics = topicBreakdown.filter((t) => t.percent < 60).map((t) => t.topic);

  // Update learning_progress per topic
  for (const tb of topicBreakdown) {
    const status = tb.percent < 60 ? "weak" : tb.percent < 80 ? "developing" : "mastered";
    await supabase.from("learning_progress").upsert(
      {
        user_id: userId,
        topic_name: tb.topic,
        attempts_count: 1,
        correct_count: tb.percent >= 60 ? 1 : 0,
        mastery_score: tb.percent,
        status,
        last_studied_at: new Date().toISOString(),
      },
      { onConflict: "user_id,topic_name" }
    );
  }

  // Non-blocking Geniffy memory write for verified quiz outcome
  let geniffySynced = false;
  try {
    const summaryText = `Verified quiz attempt (${scorePercent}%, ${earnedMarks}/${totalMarks} marks).${
      weakTopics.length > 0
        ? ` Weak topics: ${weakTopics.join(", ")}.`
        : " All tested topics >= 60%."
    }`;
    const memRes = await writeLearnerMemory(userId, {
      category: "topic_progress",
      source: "verified_quiz_attempt",
      sourceId: attemptId,
      topic: weakTopics[0] ?? topicBreakdown[0]?.topic ?? "Quiz",
      title: `Quiz Outcome (${scorePercent}%)`,
      externalId: `quiz-attempt-${attemptId}`,
      text: summaryText,
    });
    geniffySynced = memRes.saved;
  } catch {
    geniffySynced = false;
  }

  const { data: updatedAttempt, error: upErr } = await supabase
    .from("quiz_attempts")
    .update({
      status: "submitted",
      score_percent: scorePercent,
      total_marks: totalMarks,
      earned_marks: earnedMarks,
      weak_topics: weakTopics,
      topic_breakdown: topicBreakdown,
      flagged_questions: input.flaggedQuestions ?? [],
      answers: gradedRecords.map((r) => ({
        question_id: r.question_id,
        user_answer: r.user_answer,
        is_correct: r.is_correct,
        earned_marks: r.earned_marks,
        feedback: r.feedback,
      })),
      geniffy_synced: geniffySynced,
      completed_at: new Date().toISOString(),
    })
    .eq("id", attemptId)
    .eq("user_id", userId)
    .select()
    .single();

  if (upErr) throw new Error("Unable to finalize quiz attempt.");

  return {
    attempt: updatedAttempt,
    expired,
    geniffySynced,
  };
}

export async function getQuizAttemptResults(userId: string, attemptId: string) {
  const supabase = await createClient();
  const { data: attempt } = await supabase
    .from("quiz_attempts")
    .select("*, quizzes(id, title, lecture_id)")
    .eq("id", attemptId)
    .eq("user_id", userId)
    .maybeSingle();

  if (!attempt || attempt.status !== "submitted") {
    return null;
  }

  const [questionsRes, answersRes] = await Promise.all([
    supabase
      .from("quiz_questions")
      .select("*")
      .eq("quiz_id", attempt.quiz_id)
      .eq("user_id", userId)
      .order("question_index", { ascending: true }),
    supabase
      .from("quiz_attempt_answers")
      .select("*")
      .eq("attempt_id", attemptId)
      .eq("user_id", userId),
  ]);

  const answerByQ = new Map((answersRes.data ?? []).map((a) => [a.question_id, a]));
  const items = (questionsRes.data ?? []).map((q) => ({
    ...q,
    attemptAnswer: answerByQ.get(q.id) ?? null,
  }));

  return {
    attempt,
    items,
  };
}
