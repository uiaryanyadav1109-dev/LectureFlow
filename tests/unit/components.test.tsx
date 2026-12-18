import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { BookOpen } from "lucide-react";
import { describe, expect, it, vi } from "vitest";
import { ErrorMessage } from "@/components/shared/error-message";
import { EmptyState } from "@/components/ui/empty-state";

describe("EmptyState", () => {
  it("renders title and description", () => {
    render(
      <EmptyState
        icon={BookOpen}
        title="No lectures yet"
        description="Import a lecture to begin."
      />
    );

    expect(screen.getByText("No lectures yet")).toBeInTheDocument();
    expect(screen.getByText("Import a lecture to begin.")).toBeInTheDocument();
  });
});

describe("ErrorMessage", () => {
  it("renders message and triggers retry handler", () => {
    const onRetry = vi.fn();
    render(<ErrorMessage message="Failed to load data" onRetry={onRetry} />);

    expect(screen.getByText("Failed to load data")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /try again/i }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});
