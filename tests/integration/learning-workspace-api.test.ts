// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";

const {
  mockGetCurrentUser,
  mockUpdateNote,
  mockRecordReview,
  mockGetQuizForTaking,
  mockSubmitAttempt,
  mockGetResults,
} = vi.hoisted(() => ({
  mockGetCurrentUser: vi.fn(),
  mockUpdateNote: vi.fn(),
  mockRecordReview: vi.fn(),
  mockGetQuizForTaking: vi.fn(),
  mockSubmitAttempt: vi.fn(),
  mockGetResults: vi.fn(),
}));

vi.mock("@/lib/auth/session", () => ({
  getCurrentUser: mockGetCurrentUser,
}));

vi.mock("@/services/learning/notes.service", () => ({
  listUserNotes: vi.fn(async () => []),
  getNoteById: vi.fn(),
  updateNote: mockUpdateNote,
  deleteNote: vi.fn(),
}));

vi.mock("@/services/learning/flashcards.service", () => ({
  recordFlashcardReview: mockRecordReview,
}));

vi.mock("@/services/learning/quizzes.service", async () => {
  class AttemptAlreadySubmittedError extends Error {}
  return {
    AttemptAlreadySubmittedError,
    getQuizForTaking: mockGetQuizForTaking,
    submitQuizAttempt: mockSubmitAttempt,
    getQuizAttemptResults: mockGetResults,
  };
});

import { POST as reviewCardRoute } from "@/app/api/flashcards/[id]/review/route";
import { PATCH as patchNoteRoute } from "@/app/api/notes/[id]/route";
import { GET as getResultsRoute } from "@/app/api/quiz-attempts/[id]/results/route";
import { POST as submitAttemptRoute } from "@/app/api/quiz-attempts/[id]/submit/route";
import { GET as getQuizRoute } from "@/app/api/quizzes/[id]/route";
import { AttemptAlreadySubmittedError } from "@/services/learning/quizzes.service";

const VALID_UUID = "11111111-1111-4111-8111-111111111111";

describe("Phase 7 Notes, Flashcards & Quizzes API Security", () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it("blocks unauthenticated requests with 401", async () => {
    mockGetCurrentUser.mockResolvedValue(null);

    const noteRes = await patchNoteRoute(
      new Request("http://localhost/api/notes/n1", {
        method: "PATCH",
        body: JSON.stringify({ personalNotes: "My note" }),
      }),
      { params: Promise.resolve({ id: "n1" }) }
    );
    expect(noteRes.status).toBe(401);

    const revRes = await reviewCardRoute(
      new Request("http://localhost/api/flashcards/c1/review", {
        method: "POST",
        body: JSON.stringify({ rating: "good" }),
      }),
      { params: Promise.resolve({ id: "c1" }) }
    );
    expect(revRes.status).toBe(401);
  });

  it("records flashcard SM-2 review when authenticated and validates rating", async () => {
    mockGetCurrentUser.mockResolvedValue({ id: "user-1" });
    mockRecordReview.mockResolvedValue({ id: "c1", interval_days: 1 });

    const badRes = await reviewCardRoute(
      new Request("http://localhost/api/flashcards/c1/review", {
        method: "POST",
        body: JSON.stringify({ rating: "invalid" }),
      }),
      { params: Promise.resolve({ id: "c1" }) }
    );
    expect(badRes.status).toBe(400);

    const okRes = await reviewCardRoute(
      new Request("http://localhost/api/flashcards/c1/review", {
        method: "POST",
        body: JSON.stringify({ rating: "good" }),
      }),
      { params: Promise.resolve({ id: "c1" }) }
    );
    expect(okRes.status).toBe(200);
  });

  it("never exposes answer keys on GET /api/quizzes/[id] and prevents duplicate submit", async () => {
    mockGetCurrentUser.mockResolvedValue({ id: "user-1" });
    mockGetQuizForTaking.mockResolvedValue({
      quiz: { id: "q1", title: "Quiz" },
      questions: [{ id: VALID_UUID, prompt: "2+2?", options: ["3", "4"] }],
      attempts: [],
    });

    const quizRes = await getQuizRoute(new Request("http://localhost/api/quizzes/q1"), {
      params: Promise.resolve({ id: "q1" }),
    });
    const quizJson = await quizRes.json();
    expect(quizRes.status).toBe(200);
    expect(quizJson.data.questions[0].correct_answer).toBeUndefined();

    mockSubmitAttempt.mockRejectedValue(new AttemptAlreadySubmittedError("Already submitted"));
    const dupRes = await submitAttemptRoute(
      new Request("http://localhost/api/quiz-attempts/a1/submit", {
        method: "POST",
        body: JSON.stringify({ answers: [{ questionId: VALID_UUID, userAnswer: "4" }] }),
      }),
      { params: Promise.resolve({ id: "a1" }) }
    );
    expect(dupRes.status).toBe(409);

    mockGetResults.mockResolvedValue(null);
    const notSubmittedRes = await getResultsRoute(
      new Request("http://localhost/api/quiz-attempts/a1/results"),
      { params: Promise.resolve({ id: "a1" }) }
    );
    expect(notSubmittedRes.status).toBe(404);
  });
});
