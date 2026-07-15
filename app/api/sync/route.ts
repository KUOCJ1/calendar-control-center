import { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { runCalendarSync } from "@/lib/sync";

export async function POST(request: NextRequest) {
  const result = await runCalendarSync();
  if (request.headers.get("accept")?.includes("text/html")) {
    return NextResponse.redirect(new URL("/#dashboard", request.url), 303);
  }
  return NextResponse.json(result);
}
