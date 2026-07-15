import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { getGoogleAuthUrl } from "@/lib/google";
import { googleOAuthConfigured } from "@/lib/env";

export function GET() {
  if (!googleOAuthConfigured()) {
    return NextResponse.json(
      {
        ok: false,
        error: "Google OAuth is not configured",
        requiredEnv: ["GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET", "GOOGLE_REDIRECT_URI"]
      },
      { status: 503 }
    );
  }

  const state = randomUUID();
  const response = NextResponse.redirect(getGoogleAuthUrl(state));
  response.cookies.set("calendar_oauth_state", state, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 10 * 60,
    path: "/"
  });
  return response;
}
