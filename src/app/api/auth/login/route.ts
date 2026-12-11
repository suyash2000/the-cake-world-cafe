import { NextResponse } from "next/server";
import { z } from "zod";
import { setSessionCookie, verifyPassword } from "@/lib/auth";
import { readDb, sanitizeUser } from "@/lib/store";

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Please provide a valid email and password." }, { status: 400 });
    }

    const db = readDb();
    const emailLower = parsed.data.email.trim().toLowerCase();
    const user = db.users.find((u) => u.email.toLowerCase() === emailLower);

    if (!user || !user.passwordHash) {
      return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
    }

    const valid = await verifyPassword(parsed.data.password, user.passwordHash);
    if (!valid) {
      return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
    }

    await setSessionCookie({
      userId: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
    });

    const addresses = db.addresses.filter((a) => a.userId === user.id);
    return NextResponse.json({
      user: sanitizeUser(user, addresses),
      favoriteItemIds: user.favoriteItemIds ?? [],
    });
  } catch {
    return NextResponse.json({ error: "Login failed." }, { status: 500 });
  }
}
