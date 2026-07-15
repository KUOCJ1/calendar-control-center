import { NextRequest, NextResponse } from "next/server";
import { encryptSecret } from "@/lib/crypto";
import { exchangeGoogleCode } from "@/lib/google";
import { databaseConfigured, tokenEncryptionConfigured } from "@/lib/env";
import { upsertGoogleAccount } from "@/lib/repository";

function respond(request: NextRequest, body: Record<string, unknown>, status = 200) {
  if (status < 400 && request.headers.get("accept")?.includes("text/html")) {
    const response = NextResponse.redirect(new URL("/#members", request.url), 303);
    response.cookies.delete("calendar_oauth_state");
    return response;
  }

  const response = NextResponse.json(body, { status });
  if (status < 400) response.cookies.delete("calendar_oauth_state");
  return response;
}

export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const cookieState = request.cookies.get("calendar_oauth_state")?.value;

  if (!code || !state || state !== cookieState) {
    return respond(request, { ok: false, error: "Invalid OAuth callback state" }, 400);
  }

  if (!tokenEncryptionConfigured()) {
    return respond(
      request,
      { ok: false, error: "TOKEN_ENCRYPTION_KEY is required before storing Google refresh tokens" },
      503
    );
  }

  const { tokens, profile } = await exchangeGoogleCode(code);
  const encryptedRefreshToken = tokens.refresh_token ? encryptSecret(tokens.refresh_token) : null;

  if (databaseConfigured()) {
    const account = await upsertGoogleAccount({
      email: profile.email,
      name: profile.name,
      encryptedRefreshToken
    });

    return respond(request, {
      ok: true,
      mode: "stored",
      profile,
      account,
      hasRefreshToken: Boolean(encryptedRefreshToken),
      message: encryptedRefreshToken
        ? "OAuth completed and Google account was stored."
        : "OAuth completed, but Google did not return a refresh token. Reconnect with consent prompt if sync cannot run."
    });
  }

  return respond(request, {
    ok: true,
    mode: "preview-only",
    profile,
    hasRefreshToken: Boolean(encryptedRefreshToken),
    message: "OAuth completed, but DATABASE_URL is not configured; token was encrypted in-memory only for this response path."
  });
}
