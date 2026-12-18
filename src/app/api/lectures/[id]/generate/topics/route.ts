import { handleGenerationRequest } from "@/lib/ai/route-helper";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  return handleGenerationRequest({
    lectureId: id,
    generationType: "topics",
  });
}
