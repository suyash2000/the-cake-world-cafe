import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentSession } from "@/lib/auth";
import { isValidUpiVpa } from "@/lib/payments/upi-gateway";
import { defaultMerchantUpiSettings, readDb, writeDb } from "@/lib/store";

const settingsSchema = z.object({
  merchantName: z.string().min(2).max(60),
  merchantUpiVpa: z.string().min(4).max(120),
  accountHolderName: z.string().min(2).max(100),
  bankName: z.string().min(2).max(80),
  ifscCode: z.string().max(20).optional(),
});

export async function GET() {
  const db = readDb();
  return NextResponse.json({
    merchantSettings: db.merchantSettings || defaultMerchantUpiSettings(),
  });
}

export async function PATCH(req: Request) {
  const session = await getCurrentSession();
  if (!session || session.role !== "ADMIN") {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  try {
    const body = await req.json();
    const parsed = settingsSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid UPI account details." },
        { status: 400 }
      );
    }

    const vpa = parsed.data.merchantUpiVpa.trim().toLowerCase();
    if (!isValidUpiVpa(vpa)) {
      return NextResponse.json(
        { error: "Please enter a valid Merchant UPI ID (e.g., store@okicici)." },
        { status: 400 }
      );
    }

    const db = readDb();
    db.merchantSettings = {
      merchantName: parsed.data.merchantName.trim(),
      merchantUpiVpa: vpa,
      accountHolderName: parsed.data.accountHolderName.trim(),
      bankName: parsed.data.bankName.trim(),
      ifscCode: parsed.data.ifscCode?.trim().toUpperCase() || "",
    };
    writeDb(db);

    return NextResponse.json({ merchantSettings: db.merchantSettings });
  } catch {
    return NextResponse.json({ error: "Failed to save UPI settings." }, { status: 500 });
  }
}
