import { NextResponse } from "next/server";
import crypto from "crypto";
import { z } from "zod";
import { getCurrentSession } from "@/lib/auth";
import { readDb, writeDb } from "@/lib/store";

const couponSchema = z.object({
  code: z.string().min(3).max(24),
  title: z.string().min(3).max(80),
  description: z.string().min(3).max(200),
  discountType: z.enum(["PERCENTAGE", "FLAT"]),
  discountValue: z.number().int().min(1).max(5000),
  minOrderInr: z.number().int().min(0).default(0),
  maxDiscountInr: z.number().int().min(1).optional().nullable(),
  isBirthdayOnly: z.boolean().default(false),
});

export async function POST(req: Request) {
  const session = await getCurrentSession();
  if (!session || session.role !== "ADMIN") {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  const body = await req.json();
  const parsed = couponSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid coupon data." }, { status: 400 });
  }

  const db = readDb();
  const codeUpper = parsed.data.code.trim().toUpperCase();
  if (db.coupons.some((c) => c.code.toUpperCase() === codeUpper)) {
    return NextResponse.json({ error: "Coupon code already exists." }, { status: 409 });
  }

  const coupon = {
    id: `coup-${crypto.randomBytes(4).toString("hex")}`,
    code: codeUpper,
    title: parsed.data.title.trim(),
    description: parsed.data.description.trim(),
    discountType: parsed.data.discountType,
    discountValue: parsed.data.discountValue,
    minOrderInr: parsed.data.minOrderInr,
    maxDiscountInr: parsed.data.maxDiscountInr ?? null,
    isBirthdayOnly: parsed.data.isBirthdayOnly,
    isActive: true,
    validUntil: null,
  };

  db.coupons.unshift(coupon);
  writeDb(db);
  return NextResponse.json({ coupon }, { status: 201 });
}

export async function PATCH(req: Request) {
  const session = await getCurrentSession();
  if (!session || session.role !== "ADMIN") {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  const body = (await req.json()) as { id?: string; isActive?: boolean };
  const db = readDb();
  const idx = db.coupons.findIndex((c) => c.id === body.id);
  if (idx < 0) {
    return NextResponse.json({ error: "Coupon not found." }, { status: 404 });
  }
  db.coupons[idx].isActive = Boolean(body.isActive);
  writeDb(db);
  return NextResponse.json({ coupon: db.coupons[idx] });
}
