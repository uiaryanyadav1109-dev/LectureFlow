import {
  buildPersonalizationBlock,
  GROUNDING_RULES,
} from "@/lib/ai/prompts/explanation.prompt";
import type { PersonalizedLearningContext } from "@/lib/geniffy/types";

export function buildQuizPrompt(params: {
  lectureTitle: string;
  transcriptText: string;
  questionCount: number;
  difficulty: "easy" | "medium" | "hard" | "mixed";
  questionTypes: string[];
  topicsFilter?: string[];
  personalization: PersonalizedLearningContext | null;
}) {
  const persona = buildPersonalizationBlock(params.personalization);
  const topicNote =
    params.topicsFilter && params.topicsFilter.length > 0
      ? `Focus on these topics: ${params.topicsFilter.join(", ")}.`
      : "Cover multiple distinct topics across the lecture.";

  return {
    systemPrompt: `You are an expert educational assessment designer for LectureFlow.
Generate ${params.questionCount} grounded quiz questions at ${params.difficulty} difficulty using question types: ${params.questionTypes.join(", ")}.
${topicNote}
Rules:
- Single-answer MCQs must have exactly 4 plausible options and only 1 unambiguously correct answer matching one of the options verbatim.
- Multi-select questions must populate both options (4 items) and correctAnswers (array of matching option strings).
- True/False questions must have options ["True", "False"] and correctAnswer "True" or "False".
- Short-answer and conceptual questions must have options: null and a clear model correctAnswer.
- Provide clear explanations and exact [seg:N] sourceReferences.

${persona}

${GROUNDING_RULES}`,
    userPrompt: `Lecture Title: ${params.lectureTitle}\n\n<lecture_transcript>\n${params.transcriptText}\n</lecture_transcript>`,
  };
}

export function buildShortAnswerGradingPrompt(params: {
  questionPrompt: string;
  modelAnswer: string;
  explanation: string;
  userAnswer: string;
}) {
  return {
    systemPrompt: `You are a fair, bounded educational grader. Evaluate the student's answer against the model answer and explanation. Award partial credit (0.0 to 1.0) proportionally for accurate key concepts, and provide concise constructive feedback.`,
    userPrompt: `Question: ${params.questionPrompt}
Model Answer: ${params.modelAnswer}
Concept Explanation: ${params.explanation}
Student Answer: ${params.userAnswer}`,
  };
}
