import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import type { DateRangeFilter } from "@/lib/analytics/metrics";
import { getAnalyticsDashboardData } from "@/services/analytics/analytics.service";

const VALID_RANGES = new Set<DateRangeFilter>(["7d", "30d", "90d", "all"]);

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: { code: "UNAUTHORIZED", message: "Authentication required." } },
      { status: 401 }
    );
  }

  const { searchParams } = new URL(request.url);
  const rawRange = searchParams.get("range") ?? "30d";
  const range: DateRangeFilter = VALID_RANGES.has(rawRange as DateRangeFilter)
    ? (rawRange as DateRangeFilter)
    : "30d";
  const timeZone = searchParams.get("tz")?.trim() || "UTC";

  try {
    const analytics = await getAnalyticsDashboardData(user.id, { range, timeZone });
    return NextResponse.json({ data: analytics });
  } catch (error) {
    console.error("[api/analytics GET]", error);
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Failed to load learning analytics." } },
      { status: 500 }
    );
  }
}
