"use client";

import { TEACHING_MODE_LABELS, TEACHING_MODES, type TeachingMode } from "@/lib/tutor/tutor-config";

interface LectureOption {
  id: string;
  title: string;
}

export function TutorSettings({
  lectures,
  selectedLectureId,
  teachingMode,
  programmingLanguage,
  onLectureChange,
  onModeChange,
  onLanguageChange,
}: {
  lectures: LectureOption[];
  selectedLectureId: string | null;
  teachingMode: TeachingMode;
  programmingLanguage: string;
  onLectureChange: (lectureId: string | null) => void;
  onModeChange: (mode: TeachingMode) => void;
  onLanguageChange: (lang: string) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <select
        value={selectedLectureId ?? ""}
        onChange={(e) => onLectureChange(e.target.value || null)}
        aria-label="Select lecture context"
        className="h-9 max-w-[220px] rounded-lg border border-[#27272A] bg-[#18181B] px-2.5 text-xs text-[#FAFAFA]"
      >
        <option value="">General Study (No Lecture)</option>
        {lectures.map((lec) => (
          <option key={lec.id} value={lec.id}>
            {lec.title}
          </option>
        ))}
      </select>

      <select
        value={teachingMode}
        onChange={(e) => onModeChange(e.target.value as TeachingMode)}
        aria-label="Select teaching mode"
        className="h-9 rounded-lg border border-[#27272A] bg-[#18181B] px-2.5 text-xs text-[#FAFAFA]"
      >
        {TEACHING_MODES.map((m) => (
          <option key={m} value={m}>
            {TEACHING_MODE_LABELS[m]}
          </option>
        ))}
      </select>

      <select
        value={programmingLanguage}
        onChange={(e) => onLanguageChange(e.target.value)}
        aria-label="Select programming language"
        className="h-9 rounded-lg border border-[#27272A] bg-[#18181B] px-2.5 text-xs text-[#FAFAFA]"
      >
        <option value="">Language: Auto</option>
        <option value="Python">Python</option>
        <option value="JavaScript">JavaScript</option>
        <option value="C++">C++</option>
        <option value="Pseudocode">Pseudocode</option>
      </select>
    </div>
  );
}
