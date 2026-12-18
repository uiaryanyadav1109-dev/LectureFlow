# LectureFlow — AI Learning Engine

## 1. Overview

The AI Learning Engine (`src/lib/ai/`) powers all structured study material generation, conceptual quiz grading, revision recommendations, and lecture-grounded tutoring. It uses the official `openai` TypeScript SDK with **Structured Outputs** (`zodResponseFormat` from `openai/helpers/zod` and `client.chat.completions.parse()`).

---

## 2. Prompt Architecture

Every AI call separates:

1. **System Prompt:** Role, strict grounding rules, output formatting discipline, and Geniffy learner briefing (preferences + weak topics + goals).
2. **User Prompt:** The bounded lecture transcript chunk(s) with `[MM:SS]` timestamps, or the learner's question + retrieved transcript segments.

### Grounding & Hallucination Prevention Rules

- **Explicit Source Grounding:** Every definition, topic summary, and tutor answer must be anchored in the provided transcript segments.
- **Clear Separation:** If the model adds a helpful analogy or background clarification not explicitly stated in the lecture (especially when `explanation_style = 'intuitive_analogies'`), it must be explicitly tagged as `[Supplementary Explanation]`.
- **Restraint:** If a learner asks the AI Tutor something not covered in the lecture, the model must state: _"This topic is not covered in the provided lecture transcript."_ before offering optional general context.

---

## 3. Structured JSON Schemas (Zod)

All generation outputs use `zodResponseFormat(Schema, "schema_name")` (which enforces `strict: true` and `additionalProperties: false`):

### 3.1 Lecture Notes & Summaries Schema

```typescript
const DefinitionSchema = z.object({
  term: z.string().describe("Key term or concept name"),
  definition: z.string().describe("Clear definition grounded in the lecture"),
  timestampSeconds: z.number().nullable().describe("Start timestamp in seconds if available"),
});

const TopicNoteSchema = z.object({
  title: z.string().describe("Topic heading"),
  startSeconds: z.number().nullable(),
  endSeconds: z.number().nullable(),
  summary: z.string().describe("Structured explanation of the topic"),
  definitions: z.array(DefinitionSchema),
  keyConceptsAndExamples: z
    .array(z.string())
    .describe("Core takeaways and examples from the lecture"),
});

export const LectureNotesOutputSchema = z.object({
  detailedSummary: z.string().describe("Comprehensive multi-paragraph lecture summary"),
  shortSummary: z.array(z.string()).min(5).max(8).describe("5-8 high-yield revision bullets"),
  topics: z.array(TopicNoteSchema).min(2).max(10),
});
```

### 3.2 Flashcards Schema

```typescript
export const FlashcardDeckOutputSchema = z.object({
  cards: z
    .array(
      z.object({
        front: z.string().describe("Clear question or term"),
        back: z.string().describe("Concise, accurate answer"),
        hint: z.string().nullable(),
        topicTag: z.string().describe("Matching topic name from lecture"),
        difficulty: z.enum(["easy", "medium", "hard"]),
        sourceTimestamp: z.number().nullable(),
      })
    )
    .min(8)
    .max(20),
});
```

### 3.3 Quiz Schema

```typescript
export const QuizOutputSchema = z.object({
  questions: z
    .array(
      z.object({
        questionType: z.enum(["mcq", "conceptual"]),
        prompt: z.string(),
        options: z
          .array(z.string())
          .nullable()
          .describe("Exactly 4 options for mcq, null for conceptual"),
        correctAnswer: z
          .string()
          .describe("Option text/letter for mcq, or model answer for conceptual"),
        explanation: z.string().describe("Why the answer is correct and common misconceptions"),
        topicTag: z.string(),
        sourceTimestamp: z.number().nullable(),
      })
    )
    .min(5)
    .max(12),
});
```

### 3.4 AI Tutor Response Schema

```typescript
export const TutorResponseSchema = z.object({
  answer: z.string().describe("Grounded answer adapted to learner preferences"),
  citations: z.array(
    z.object({
      timestampSeconds: z.number().nullable(),
      quoteSnippet: z.string().describe("Short supporting quote from transcript"),
    })
  ),
  beyondLectureContextUsed: z.boolean(),
  followUpQuestions: z.array(z.string()).min(2).max(3),
});
```

---

## 4. Transcript Chunking, Token Management & Context Limits

A 60–90 minute lecture transcript is typically 9,000–16,000 words (~12,000–22,000 tokens).

- **Short/Medium Lectures (≤ 25,000 tokens):** Sent in a single pass with `[MM:SS]` markers preserved.
- **Long Lectures (> 25,000 tokens):**
  - Split `transcript_segments` into overlapping chunks of ~6,000 tokens (200-token overlap) along segment boundaries.
  - **Map step:** Extract per-chunk topic summaries and key terms using `gpt-4o-mini`.
  - **Reduce step:** Synthesize the final `LectureNotesOutputSchema`, `FlashcardDeckOutputSchema`, and `QuizOutputSchema` from the condensed chunk outputs.
- **AI Tutor Grounding Retrieval:** Instead of stuffing an entire 2-hour transcript into every chat turn, run PostgreSQL full-text search (`to_tsvector`) on `transcript_segments` to select the top 10–15 most relevant segments (plus neighboring ±1 segments for continuity), keeping prompt size under ~4,000 tokens.

---

## 5. Retry Handling, Refusal Checks & Cost Optimization

- **Refusal Handling:** With `client.chat.completions.parse()`, always check `completion.choices[0].message.refusal` and verify `completion.choices[0].message.parsed !== null` before persisting.
- **Retries:** Up to **2 retries** with exponential backoff for transient `429`/`5xx` OpenAI errors or rare schema parse failures.
- **Cost Optimization:**
  - Default model: `gpt-4o-mini` for notes, flashcards, quiz generation, and tutor Q&A (fast and inexpensive for a buildathon).
  - Optional `gpt-4o` override via `OPENAI_QUALITY_MODEL` env var for complex conceptual grading.
  - Generate and persist artifacts **once** per lecture (stored in PostgreSQL) rather than regenerating on page reload.
