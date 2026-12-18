"use client";

import * as React from "react";
import { Loader2, Save, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

interface MemoryControlsProps {
  initialPreferences: {
    explanationStyle: string;
    difficultyLevel: string;
    sessionMinutes: number;
    learningGoals: string[];
  };
  onUpdated: () => void;
}

export function MemoryControls({ initialPreferences, onUpdated }: MemoryControlsProps) {
  const [explanationStyle, setExplanationStyle] = React.useState(
    initialPreferences.explanationStyle
  );
  const [difficultyLevel, setDifficultyLevel] = React.useState(
    initialPreferences.difficultyLevel
  );
  const [sessionMinutes, setSessionMinutes] = React.useState(
    String(initialPreferences.sessionMinutes)
  );
  const [goalsText, setGoalsText] = React.useState(
    initialPreferences.learningGoals.join("\n")
  );
  const [preferredLanguage, setPreferredLanguage] = React.useState("");
  const [explicitInstruction, setExplicitInstruction] = React.useState("");
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const [forgetOpen, setForgetOpen] = React.useState(false);
  const [confirmInput, setConfirmInput] = React.useState("");
  const [purging, setPurging] = React.useState(false);

  async function handleSavePreferences(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);

    try {
      const learningGoals = goalsText
        .split("\n")
        .map((g) => g.trim())
        .filter((g) => g.length >= 2);

      const response = await fetch("/api/memory/preferences", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          explanationStyle,
          difficultyLevel,
          sessionMinutes: Number(sessionMinutes) || 30,
          learningGoals,
          preferredLanguage: preferredLanguage.trim() || undefined,
          explicitInstruction: explicitInstruction.trim() || undefined,
        }),
      });

      const payload = await response.json().catch(() => null);
      if (!response.ok) {
        setError(payload?.error?.message ?? "Unable to save preferences.");
        return;
      }

      if (payload?.data?.geniffySynced) {
        toast.success("Preferences saved and synced to Geniffy memory");
      } else {
        toast.warning(
          payload?.data?.geniffyError ??
            "Saved to database, but Geniffy memory sync is unavailable."
        );
      }

      setExplicitInstruction("");
      onUpdated();
    } catch {
      setError("Network error while saving preferences.");
    } finally {
      setSaving(false);
    }
  }

  async function handleForgetAll() {
    if (confirmInput !== "FORGET_ALL") return;
    setPurging(true);
    try {
      const response = await fetch("/api/memory", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirm: "FORGET_ALL" }),
      });

      const payload = await response.json().catch(() => null);
      if (!response.ok) {
        toast.error(payload?.error?.message ?? "Unable to erase Geniffy memory.");
        return;
      }

      toast.success("Your Geniffy memory space has been erased.");
      setForgetOpen(false);
      setConfirmInput("");
      setGoalsText("");
      onUpdated();
    } catch {
      toast.error("Network error while erasing memory.");
    } finally {
      setPurging(false);
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Explicit Preferences &amp; Learning Goals</CardTitle>
          <CardDescription>
            Update how LectureFlow adapts explanations. Saved preferences are explicitly
            confirmed and synced to your Geniffy space.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {error && (
            <Alert variant="danger" className="mb-4">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <form onSubmit={handleSavePreferences} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <label htmlFor="explanationStyle" className="text-xs font-medium text-[#A1A1AA]">
                  Explanation Style
                </label>
                <select
                  id="explanationStyle"
                  value={explanationStyle}
                  onChange={(e) => setExplanationStyle(e.target.value)}
                  className="flex h-10 w-full rounded-lg border border-[#27272A] bg-[#18181B] px-3 text-sm text-[#FAFAFA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A3E635]/50"
                >
                  <option value="intuitive_analogies">Intuitive Analogies</option>
                  <option value="step_by_step">Step by Step</option>
                  <option value="concise_bullet">Concise Bullets</option>
                  <option value="rigorous_formal">Rigorous Formal</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="difficultyLevel" className="text-xs font-medium text-[#A1A1AA]">
                  Difficulty Level
                </label>
                <select
                  id="difficultyLevel"
                  value={difficultyLevel}
                  onChange={(e) => setDifficultyLevel(e.target.value)}
                  className="flex h-10 w-full rounded-lg border border-[#27272A] bg-[#18181B] px-3 text-sm text-[#FAFAFA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A3E635]/50"
                >
                  <option value="beginner">Beginner</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="advanced">Advanced</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="sessionMinutes" className="text-xs font-medium text-[#A1A1AA]">
                  Session Duration (min)
                </label>
                <Input
                  id="sessionMinutes"
                  type="number"
                  min={5}
                  max={180}
                  value={sessionMinutes}
                  onChange={(e) => setSessionMinutes(e.target.value)}
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label htmlFor="preferredLanguage" className="text-xs font-medium text-[#A1A1AA]">
                  Preferred Example Language (optional)
                </label>
                <Input
                  id="preferredLanguage"
                  placeholder="e.g. Python, TypeScript"
                  value={preferredLanguage}
                  onChange={(e) => setPreferredLanguage(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="explicitInstruction" className="text-xs font-medium text-[#A1A1AA]">
                  Explicit Study Instruction (optional)
                </label>
                <Input
                  id="explicitInstruction"
                  placeholder="e.g. Always include boundary-case examples"
                  value={explicitInstruction}
                  onChange={(e) => setExplicitInstruction(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="learningGoals" className="text-xs font-medium text-[#A1A1AA]">
                Learning Goals (one per line)
              </label>
              <Textarea
                id="learningGoals"
                rows={3}
                placeholder="Master Data Structures and Algorithms&#10;Prepare for university midterms"
                value={goalsText}
                onChange={(e) => setGoalsText(e.target.value)}
              />
            </div>

            <Button type="submit" disabled={saving}>
              {saving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" />
                  Save &amp; Sync Preferences
                </>
              )}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card className="border-[#EF4444]/30">
        <CardHeader>
          <CardTitle className="text-[#EF4444]">Privacy &amp; Forget Me</CardTitle>
          <CardDescription>
            Permanently erase all memories stored in your Geniffy space and clear your
            synced learning goals.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Dialog open={forgetOpen} onOpenChange={setForgetOpen}>
            <DialogTrigger asChild>
              <Button variant="destructive">
                <Trash2 className="h-4 w-4" />
                Forget Me (Erase All Memory)
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Erase all Geniffy memory?</DialogTitle>
                <DialogDescription>
                  This action permanently deletes your Geniffy memory space and clears your
                  saved learning goals. Type <span className="font-mono text-[#FAFAFA]">FORGET_ALL</span>{" "}
                  below to confirm.
                </DialogDescription>
              </DialogHeader>
              <Input
                value={confirmInput}
                onChange={(e) => setConfirmInput(e.target.value)}
                placeholder="Type FORGET_ALL"
              />
              <DialogFooter>
                <Button
                  variant="outline"
                  onClick={() => setForgetOpen(false)}
                  disabled={purging}
                >
                  Cancel
                </Button>
                <Button
                  variant="destructive"
                  onClick={handleForgetAll}
                  disabled={purging || confirmInput !== "FORGET_ALL"}
                >
                  {purging ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Erasing...
                    </>
                  ) : (
                    "Erase Everything"
                  )}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </CardContent>
      </Card>
    </div>
  );
}
