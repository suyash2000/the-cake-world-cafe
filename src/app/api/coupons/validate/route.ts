import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth";
import { calculateCouponDiscount } from "@/lib/pricing";
import { readDb } from "@/lib/store";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { code?: string; subtotalInr?: number };
    const code = (body.code || "").trim().toUpperCase();
    const subtotalInr = Number(body.subtotalInr || 0);

    const db = readDb();
    const coupon = db.coupons.find((c) => c.code.toUpperCase() === code);
    const session = await getCurrentSession();
    const user = session ? db.users.find((u) => u.id === session.userId) : null;

    const result = calculateCouponDiscount(coupon, subtotalInr, user?.birthday);
    if (!result.valid) {
      return NextResponse.json({ valid: false, error: result.reason }, { status: 400 });
    }

    return NextResponse.json({
      valid: true,
      coupon,
      discountInr: result.discountInr,
    });
  } catch {
    return NextResponse.json({ error: "Unable to validate coupon." }, { status: 500 });
  }
}

export async function GET() {
  const db = readDb();
  return NextResponse.json({
    coupons: db.coupons.filter((c) => c.isActive),
  });
}
