import { NextResponse } from "next/server";
import { getReadinessSummary } from "@/lib/readiness";

export function GET() {
  return NextResponse.json({
    ok: true,
    readiness: getReadinessSummary()
  });
}
