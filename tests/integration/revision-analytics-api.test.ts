// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ActiveSessionConflictError } from "@/services/analytics/analytics.service";

const mockGetCurrentUser = vi.fn();
const mockUpsertStudyGoal = vi.fn();
const mockUpdateRevisionTask = vi.fn();
const mockStartStudySession = vi.fn();
const mockGetActiveStudySession = vi.fn();
const mockGetAnalyticsDashboardData = vi.fn();

vi.mock("@/lib/auth/session", () => ({
  getCurrentUser: () => mockGetCurrentUser(),
}));

vi.mock("@/services/revision/revision.service", () => ({
  listStudyGoals: vi.fn().mockResolvedValue([]),
  upsertStudyGoal: (...args: unknown[]) => mockUpsertStudyGoal(...args),
  generateRevisionPlan: vi.fn().mockResolvedValue(null),
  getRevisionPlanView: vi.fn().mockResolvedValue({
    goals: [],
    todayIso: "2026-04-10",
    todayTasks: [],
    overdueTasks: [],
    upcomingTasks: [],
    allTasks: [],
    remainingTodayMinutes: 0,
  }),
  updateRevisionTask: (...args: unknown[]) => mockUpdateRevisionTask(...args),
}));

vi.mock("@/services/analytics/analytics.service", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/services/analytics/analytics.service")>();
  return {
    ...actual,
    getActiveStudySession: (...args: unknown[]) => mockGetActiveStudySession(...args),
    startStudySession: (...args: unknown[]) => mockStartStudySession(...args),
    endStudySession: vi.fn().mockResolvedValue(null),
    getAnalyticsDashboardData: (...args: unknown[]) => mockGetAnalyticsDashboardData(...args),
  };
});

describe("Phase 9 Revision & Analytics API Security and Validation", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("rejects unauthenticated requests with 401 across revision and analytics routes", async () => {
    mockGetCurrentUser.mockResolvedValue(null);

    const { GET: getPlan } = await import("@/app/api/revision/route");
    const { POST: postGoal } = await import("@/app/api/revision/goals/route");
    const { GET: getAnalytics } = await import("@/app/api/analytics/route");
    const { POST: startSession } = await import("@/app/api/study-sessions/route");

    expect((await getPlan()).status).toBe(401);
    expect(
      (
        await postGoal(
          new Request("http://localhost/api/revision/goals", {
            method: "POST",
            body: JSON.stringify({}),
          })
        )
      ).status
    ).toBe(401);
    expect(
      (await getAnalytics(new Request("http://localhost/api/analytics?range=7d"))).status
    ).toBe(401);
    expect(
      (
        await startSession(
          new Request("http://localhost/api/study-sessions", {
            method: "POST",
            body: JSON.stringify({}),
          })
        )
      ).status
    ).toBe(401);
  });

  it("validates study goal constraints and returns 400 when session exceeds daily capacity", async () => {
    mockGetCurrentUser.mockResolvedValue({ id: "user-123" });
    const { POST: postGoal } = await import("@/app/api/revision/goals/route");

    const res = await postGoal(
      new Request("http://localhost/api/revision/goals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subjectName: "Operating Systems",
          topics: [{ name: "Scheduling", importance: "high" }],
          dailyStudyMinutes: 30,
          sessionMinutes: 60, // Invalid: exceeds dailyStudyMinutes
          breakMinutes: 5,
          preferredDays: [1, 3, 5],
          preferredMethods: ["review_notes"],
          timezone: "UTC",
        }),
      })
    );

    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json.error.code).toBe("VALIDATION_ERROR");
  });

  it("returns 409 Conflict when starting a study session while one is already active", async () => {
    mockGetCurrentUser.mockResolvedValue({ id: "user-123" });
    mockStartStudySession.mockRejectedValue(
      new ActiveSessionConflictError("An active study session is already running.")
    );

    const { POST: startSession } = await import("@/app/api/study-sessions/route");
    const res = await startSession(
      new Request("http://localhost/api/study-sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subjectName: "Algorithms",
          sessionType: "revision",
        }),
      })
    );

    expect(res.status).toBe(409);
    const json = await res.json();
    expect(json.error.code).toBe("ACTIVE_SESSION_EXISTS");
  });

  it("returns 404 when updating a revision task not owned by the authenticated user", async () => {
    mockGetCurrentUser.mockResolvedValue({ id: "user-123" });
    mockUpdateRevisionTask.mockResolvedValue(null);

    const { PATCH } = await import("@/app/api/revision/[taskId]/route");
    const res = await PATCH(
      new Request("http://localhost/api/revision/task-999", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "completed" }),
      }),
      { params: Promise.resolve({ taskId: "task-999" }) }
    );

    expect(res.status).toBe(404);
  });
});
