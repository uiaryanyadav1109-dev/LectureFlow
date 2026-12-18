import type { EvidenceCategory, PrioritizedTopic, TaskPriority } from "@/lib/revision/prioritizer";

export type RevisionTaskType =
  | "review_notes"
  | "revise_concepts"
  | "review_flashcards"
  | "practice_weak_topics"
  | "attempt_quiz"
  | "ask_tutor"
  | "overdue_revision"
  | "self_assessment";

export interface ScheduleConfig {
  subjectName: string;
  goalId: string;
  prioritizedTopics: PrioritizedTopic[];
  dailyStudyMinutes: number;
  sessionMinutes: number;
  breakMinutes: number;
  preferredDays: number[]; // 0 = Sun .. 6 = Sat
  preferredMethods: RevisionTaskType[];
  startDateIso: string; // YYYY-MM-DD
  daysToSchedule?: number; // default 7
  overdueCount?: number;
}

export interface ScheduledTaskItem {
  goalId: string;
  subjectName: string;
  topicName: string;
  taskTitle: string;
  taskType: RevisionTaskType;
  recommendedMinutes: number;
  scheduledDate: string;
  startTime: string;
  priority: TaskPriority;
  reason: string;
  evidenceCategory: EvidenceCategory;
  sortOrder: number;
}

function addDaysIso(isoDate: string, days: number): { iso: string; dayOfWeek: number } {
  const [y, m, d] = isoDate.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return {
    iso: dt.toISOString().slice(0, 10),
    dayOfWeek: dt.getUTCDay(),
  };
}

function formatTimeSlot(minutesFromDayStart: number): string {
  const baseMinutes = 9 * 60 + minutesFromDayStart; // Start daily slots at 09:00
  const hrs = Math.floor(baseMinutes / 60) % 24;
  const mins = baseMinutes % 60;
  return `${String(hrs).padStart(2, "0")}:${String(mins).padStart(2, "0")}`;
}

function pickTaskType(
  topic: PrioritizedTopic,
  methods: RevisionTaskType[],
  index: number
): RevisionTaskType {
  if (topic.evidenceCategory === "verified_weak") {
    return index % 2 === 0 ? "practice_weak_topics" : "attempt_quiz";
  }
  if (methods.length > 0) {
    return methods[index % methods.length];
  }
  return "revise_concepts";
}

/**
 * Deterministic schedule generator.
 * Enforces daily capacity, preferred study days, break durations, and non-overlapping slots.
 */
export function generateDeterministicSchedule(config: ScheduleConfig): ScheduledTaskItem[] {
  if (config.prioritizedTopics.length === 0) return [];

  const days = Math.min(14, Math.max(1, config.daysToSchedule ?? 7));
  const allowedDays = new Set(
    config.preferredDays.length > 0 ? config.preferredDays : [1, 2, 3, 4, 5]
  );
  const sessionLen = Math.min(config.dailyStudyMinutes, Math.max(10, config.sessionMinutes));
  const scheduled: ScheduledTaskItem[] = [];
  let topicCursor = 0;

  for (let dayOffset = 0; dayOffset < days; dayOffset++) {
    const { iso, dayOfWeek } = addDaysIso(config.startDateIso, dayOffset);
    if (!allowedDays.has(dayOfWeek)) continue;

    let remainingMinutes = config.dailyStudyMinutes;
    let slotOffsetMinutes = 0;
    let order = 0;

    while (remainingMinutes >= Math.min(15, sessionLen)) {
      const topic = config.prioritizedTopics[topicCursor % config.prioritizedTopics.length];
      const duration = Math.min(sessionLen, remainingMinutes);
      const taskType = pickTaskType(topic, config.preferredMethods, topicCursor);

      const titleMap: Record<RevisionTaskType, string> = {
        review_notes: `Review notes: ${topic.topic}`,
        revise_concepts: `Revise concepts: ${topic.topic}`,
        review_flashcards: `Flashcard review: ${topic.topic}`,
        practice_weak_topics: `Practice weak topic: ${topic.topic}`,
        attempt_quiz: `Quiz practice: ${topic.topic}`,
        ask_tutor: `AI Tutor review: ${topic.topic}`,
        overdue_revision: `Overdue revision: ${topic.topic}`,
        self_assessment: `Self-assessment: ${topic.topic}`,
      };

      scheduled.push({
        goalId: config.goalId,
        subjectName: config.subjectName,
        topicName: topic.topic,
        taskTitle: titleMap[taskType],
        taskType,
        recommendedMinutes: duration,
        scheduledDate: iso,
        startTime: formatTimeSlot(slotOffsetMinutes),
        priority: topic.priority,
        reason: topic.reason,
        evidenceCategory: topic.evidenceCategory,
        sortOrder: order,
      });

      remainingMinutes -= duration;
      slotOffsetMinutes += duration + config.breakMinutes;
      order++;
      topicCursor++;

      if (remainingMinutes < config.breakMinutes + 10) {
        break;
      }
      remainingMinutes -= config.breakMinutes;
    }
  }

  return scheduled;
}
