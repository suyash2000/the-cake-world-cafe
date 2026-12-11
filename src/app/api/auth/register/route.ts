import { NextResponse } from "next/server";
import { z } from "zod";
import crypto from "crypto";
import { hashPassword, setSessionCookie } from "@/lib/auth";
import { readDb, sanitizeUser, writeDb } from "@/lib/store";

const registerSchema = z.object({
  name: z.string().min(2).max(80),
  email: z.string().email(),
  password: z.string().min(6).max(100),
  phone: z.string().min(10).max(16).optional(),
  birthday: z.string().optional(),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid registration details." },
        { status: 400 }
      );
    }

    const db = readDb();
    const emailLower = parsed.data.email.trim().toLowerCase();
    if (db.users.some((u) => u.email.toLowerCase() === emailLower)) {
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(parsed.data.password);
    const now = new Date().toISOString();
    const newUser = {
      id: `user-${crypto.randomBytes(5).toString("hex")}`,
      name: parsed.data.name.trim(),
      email: emailLower,
      phone: parsed.data.phone?.trim() || null,
      passwordHash,
      role: "CUSTOMER" as const,
      loyaltyPoints: 100, // Welcome bonus
      birthday: parsed.data.birthday || null,
      favoriteItemIds: [],
      createdAt: now,
    };

    db.users.push(newUser);
    writeDb(db);

    await setSessionCookie({
      userId: newUser.id,
      email: newUser.email,
      name: newUser.name,
      role: newUser.role,
    });

    return NextResponse.json(
      { user: sanitizeUser(newUser, []) },
      { status: 201 }
    );
  } catch {
    return NextResponse.json({ error: "Unable to register account." }, { status: 500 });
  }
}
