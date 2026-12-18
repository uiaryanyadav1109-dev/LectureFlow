import { NextResponse } from "next/server";
import { z } from "zod";
import { handleGenerationRequest } from "@/lib/ai/route-helper";

const summaryRequestSchema = z.object({
  length: z.enum(["short", "detailed"]).default("short"),
});

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const body = await request.json().catch(() => ({}));
  const parsed = summaryRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: "length must be 'short' or 'detailed'.",
        },
      },
      { status: 400 }
    );
  }

  const { id } = await params;
  return handleGenerationRequest({
    lectureId: id,
    generationType: parsed.data.length === "short" ? "short_summary" : "detailed_summary",
  });
}
