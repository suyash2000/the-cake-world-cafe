import { NextResponse } from "next/server";
import crypto from "crypto";
import { buildGoogleAuthUrl } from "@/lib/auth";

export async function GET() {
  const state = crypto.randomBytes(16).toString("hex");
  const googleUrl = buildGoogleAuthUrl(state);

  if (!googleUrl) {
    return NextResponse.redirect(
      new URL(
        "/login?error=Google+OAuth+requires+GOOGLE_CLIENT_ID+and+GOOGLE_CLIENT_SECRET+in+.env",
        process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"
      )
    );
  }

  const response = NextResponse.redirect(googleUrl);
  response.cookies.set("bbc_oauth_state", state, {
    httpOnly: true,
    sameSite: "lax",
    maxAge: 600,
    path: "/",
  });
  return response;
}
