import { NextRequest, NextResponse } from "next/server";
import { encryptSecret } from "@/lib/crypto";
import { exchangeGoogleCode } from "@/lib/google";
import { databaseConfigured, tokenEncryptionConfigured } from "@/lib/env";
import { upsertGoogleAccount } from "@/lib/repository";

export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const cookieState = request.cookies.get("calendar_oauth_state")?.value;

  if (!code || !state || state !== cookieState) {
    return NextResponse.json({ ok: false, error: "Invalid OAuth callback state" }, { status: 400 });
  }

  if (!tokenEncryptionConfigured()) {
    return NextResponse.json(
      { ok: false, error: "TOKEN_ENCRYPTION_KEY is required before storing Google refresh tokens" },
      { status: 503 }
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

    return NextResponse.json({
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

  return NextResponse.json({
    ok: true,
    mode: "preview-only",
    profile,
    hasRefreshToken: Boolean(encryptedRefreshToken),
    message: "OAuth completed, but DATABASE_URL is not configured; token was encrypted in-memory only for this response path."
  });
}
