import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";

export function SuggestedQuestions({
  suggestions,
  disabled,
  onSelect,
}: {
  suggestions: string[];
  disabled?: boolean;
  onSelect: (prompt: string) => void;
}) {
  if (suggestions.length === 0) return null;

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="flex items-center gap-1 text-xs text-[#A1A1AA]">
        <Sparkles className="h-3 w-3 text-[#A3E635]" />
        Next:
      </span>
      {suggestions.map((s) => (
        <Button
          key={s}
          type="button"
          size="sm"
          variant="outline"
          disabled={disabled}
          onClick={() => onSelect(s)}
          className="h-7 rounded-full text-xs"
        >
          {s}
        </Button>
      ))}
    </div>
  );
}
