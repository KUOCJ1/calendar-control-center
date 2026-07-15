import { NextResponse } from "next/server";
import { calendars } from "@/lib/seed";
import { listCalendars } from "@/lib/google";
import { googleOAuthConfigured } from "@/lib/env";

export async function GET() {
  const refreshToken = process.env.GOOGLE_REFRESH_TOKEN_FOR_DEV;

  if (!googleOAuthConfigured() || !refreshToken) {
    return NextResponse.json({
      ok: true,
      mode: "seed-data",
      message: "Set GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REDIRECT_URI, and GOOGLE_REFRESH_TOKEN_FOR_DEV to list real calendars.",
      calendars
    });
  }

  const googleCalendars = await listCalendars(refreshToken);
  return NextResponse.json({
    ok: true,
    mode: "google-api",
    calendars: googleCalendars
  });
}
