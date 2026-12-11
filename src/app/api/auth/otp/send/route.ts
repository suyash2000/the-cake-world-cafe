import { NextResponse } from "next/server";
import crypto from "crypto";
import { z } from "zod";
import { generateNumericOtp, hashOtp } from "@/lib/auth";
import { readDb, writeDb } from "@/lib/store";
import { sendCustomerNotification } from "@/lib/notifications";

const sendSchema = z.object({
  phone: z.string().regex(/^\+?[0-9]{10,14}$/, "Enter a valid 10-digit Indian mobile number"),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = sendSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid mobile number" },
        { status: 400 }
      );
    }

    const normalizedPhone = parsed.data.phone.startsWith("+")
      ? parsed.data.phone
      : `+91${parsed.data.phone}`;

    const otp = generateNumericOtp();
    const codeHash = hashOtp(normalizedPhone, otp);
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000).toISOString();

    const db = readDb();
    db.otpCodes.unshift({
      id: `otp-${crypto.randomBytes(4).toString("hex")}`,
      phone: normalizedPhone,
      codeHash,
      expiresAt,
      verified: false,
      attempts: 0,
      createdAt: new Date().toISOString(),
    });
    db.otpCodes = db.otpCodes.slice(0, 100);
    writeDb(db);

    await sendCustomerNotification({
      phone: normalizedPhone,
      eventType: "ORDER_CONFIRMED",
      title: "Brew & Bliss Login OTP",
      message: `Your one-time verification code is ${otp}. Valid for 5 minutes.`,
      channels: ["SMS"],
    });

    const isSandbox = !process.env.TWILIO_ACCOUNT_SID;
    return NextResponse.json({
      ok: true,
      phone: normalizedPhone,
      expiresInSeconds: 300,
      // Exposed strictly in local dev sandbox when SMS provider is not configured
      devSandboxOtp: isSandbox ? otp : undefined,
    });
  } catch {
    return NextResponse.json({ error: "Failed to send OTP." }, { status: 500 });
  }
}
