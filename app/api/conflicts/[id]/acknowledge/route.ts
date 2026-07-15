import { NextRequest, NextResponse } from "next/server";
import { databaseConfigured } from "@/lib/env";
import { acknowledgeConflict } from "@/lib/repository";

export async function POST(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const wantsHtml = request.headers.get("accept")?.includes("text/html");

  if (!databaseConfigured()) {
    if (wantsHtml) return NextResponse.redirect(new URL("/#conflicts", request.url), 303);
    return NextResponse.json({
      ok: true,
      mode: "preview-only",
      acknowledged: false,
      message: "DATABASE_URL is not configured; conflict acknowledgement was not persisted."
    });
  }

  const acknowledged = await acknowledgeConflict(id);

  if (wantsHtml) return NextResponse.redirect(new URL("/#conflicts", request.url), 303);
  return NextResponse.json({
    ok: true,
    mode: "database",
    acknowledged
  });
}
