import { NextResponse } from "next/server";
import crypto from "crypto";
import { z } from "zod";
import { hashOtp, setSessionCookie } from "@/lib/auth";
import { readDb, sanitizeUser, writeDb } from "@/lib/store";

const verifySchema = z.object({
  phone: z.string().min(10),
  otp: z.string().length(6),
  name: z.string().min(2).optional(),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = verifySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid OTP format." }, { status: 400 });
    }

    const normalizedPhone = parsed.data.phone.startsWith("+")
      ? parsed.data.phone
      : `+91${parsed.data.phone}`;

    const db = readDb();
    const otpRecord = db.otpCodes.find(
      (r) => r.phone === normalizedPhone && !r.verified
    );

    if (!otpRecord) {
      return NextResponse.json({ error: "No active OTP found. Please request a new code." }, { status: 404 });
    }
    if (new Date(otpRecord.expiresAt) < new Date()) {
      return NextResponse.json({ error: "OTP has expired. Please request a new code." }, { status: 400 });
    }
    if (otpRecord.attempts >= 5) {
      return NextResponse.json({ error: "Too many failed attempts. Request a new OTP." }, { status: 429 });
    }

    const submittedHash = hashOtp(normalizedPhone, parsed.data.otp);
    if (submittedHash !== otpRecord.codeHash) {
      otpRecord.attempts += 1;
      writeDb(db);
      return NextResponse.json({ error: "Incorrect OTP code." }, { status: 401 });
    }

    otpRecord.verified = true;

    let user = db.users.find((u) => u.phone === normalizedPhone);
    if (!user) {
      const now = new Date().toISOString();
      user = {
        id: `user-${crypto.randomBytes(5).toString("hex")}`,
        name: parsed.data.name?.trim() || `Guest ${normalizedPhone.slice(-4)}`,
        email: `mobile_${normalizedPhone.replace("+", "")}@brewandbliss.in`,
        phone: normalizedPhone,
        role: "CUSTOMER",
        loyaltyPoints: 100,
        favoriteItemIds: [],
        createdAt: now,
      };
      db.users.push(user);
    }

    writeDb(db);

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
    return NextResponse.json({ error: "OTP verification failed." }, { status: 500 });
  }
}
