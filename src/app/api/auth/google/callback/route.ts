import { NextResponse } from "next/server";
import crypto from "crypto";
import { cookies } from "next/headers";
import { setSessionCookie } from "@/lib/auth";
import { readDb, writeDb } from "@/lib/store";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

  const cookieStore = await cookies();
  const savedState = cookieStore.get("bbc_oauth_state")?.value;

  if (!code || !state || !savedState || state !== savedState) {
    return NextResponse.redirect(new URL("/login?error=Invalid+Google+OAuth+state", appUrl));
  }

  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    return NextResponse.redirect(new URL("/login?error=Google+OAuth+not+configured", appUrl));
  }

  try {
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: `${appUrl}/api/auth/google/callback`,
        grant_type: "authorization_code",
      }),
    });

    if (!tokenRes.ok) {
      return NextResponse.redirect(new URL("/login?error=Google+token+exchange+failed", appUrl));
    }

    const tokenJson = (await tokenRes.json()) as { access_token?: string };
    const profileRes = await fetch("https://www.googleapis.com/oauth2/v2/userinfo", {
      headers: { Authorization: `Bearer ${tokenJson.access_token}` },
    });

    if (!profileRes.ok) {
      return NextResponse.redirect(new URL("/login?error=Failed+to+fetch+Google+profile", appUrl));
    }

    const profile = (await profileRes.json()) as {
      id: string;
      email: string;
      name: string;
      picture?: string;
    };

    const db = readDb();
    let user = db.users.find(
      (u) => u.googleId === profile.id || u.email.toLowerCase() === profile.email.toLowerCase()
    );

    if (!user) {
      user = {
        id: `user-${crypto.randomBytes(5).toString("hex")}`,
        name: profile.name || "Café Guest",
        email: profile.email.toLowerCase(),
        googleId: profile.id,
        avatarUrl: profile.picture || null,
        role: "CUSTOMER",
        loyaltyPoints: 100,
        favoriteItemIds: [],
        createdAt: new Date().toISOString(),
      };
      db.users.push(user);
    } else {
      user.googleId = profile.id;
      if (profile.picture) user.avatarUrl = profile.picture;
    }

    writeDb(db);
    await setSessionCookie({
      userId: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
    });

    return NextResponse.redirect(new URL("/account", appUrl));
  } catch {
    return NextResponse.redirect(new URL("/login?error=Google+authentication+error", appUrl));
  }
}
