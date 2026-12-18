"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { BarChart3 } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";

interface AnalyticsChartsProps {
  studyTrend: Array<{ date: string; minutes: number }>;
  quizTrend: Array<{ date: string; score: number }>;
  flashcardDistribution: Array<{ rating: string; count: number }>;
}

const tooltipStyle = {
  backgroundColor: "#18181B",
  border: "1px solid #27272A",
  borderRadius: "8px",
  color: "#FAFAFA",
  fontSize: "12px",
};

export function AnalyticsCharts({
  studyTrend,
  quizTrend,
  flashcardDistribution,
}: AnalyticsChartsProps) {
  const hasFlashcardData = flashcardDistribution.some((item) => item.count > 0);

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Daily Study Time</CardTitle>
          <CardDescription>
            Minutes recorded from completed study sessions.
          </CardDescription>
        </CardHeader>
        <CardContent className="h-64">
          {studyTrend.length === 0 ? (
            <EmptyState
              icon={BarChart3}
              title="No study sessions yet"
              description="Start and end a study session to track actual study time."
            />
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={studyTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#27272A" />
                <XAxis dataKey="date" stroke="#A1A1AA" fontSize={11} />
                <YAxis stroke="#A1A1AA" fontSize={11} unit="m" />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="minutes" name="Minutes" fill="#A3E635" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Quiz Performance Trend</CardTitle>
          <CardDescription>
            Scores from submitted quiz attempts over time.
          </CardDescription>
        </CardHeader>
        <CardContent className="h-64">
          {quizTrend.length === 0 ? (
            <EmptyState
              icon={BarChart3}
              title="No submitted quizzes"
              description="Complete a quiz to track accuracy trends."
            />
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={quizTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#27272A" />
                <XAxis dataKey="date" stroke="#A1A1AA" fontSize={11} />
                <YAxis domain={[0, 100]} stroke="#A1A1AA" fontSize={11} unit="%" />
                <Tooltip contentStyle={tooltipStyle} />
                <Line
                  type="monotone"
                  dataKey="score"
                  name="Score (%)"
                  stroke="#A3E635"
                  strokeWidth={2}
                  dot={{ fill: "#A3E635", r: 3 }}
                />
              </LineChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Flashcard Recall Distribution</CardTitle>
          <CardDescription>
            Self-rated recall breakdown across reviewed cards.
          </CardDescription>
        </CardHeader>
        <CardContent className="h-64">
          {!hasFlashcardData ? (
            <EmptyState
              icon={BarChart3}
              title="No flashcard reviews"
              description="Review flashcards to see your recall rating distribution."
            />
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={flashcardDistribution}>
                <CartesianGrid strokeDasharray="3 3" stroke="#27272A" />
                <XAxis dataKey="rating" stroke="#A1A1AA" fontSize={11} />
                <YAxis stroke="#A1A1AA" fontSize={11} allowDecimals={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="count" name="Reviews" fill="#22C55E" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
