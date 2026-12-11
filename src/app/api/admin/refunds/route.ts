import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentSession } from "@/lib/auth";
import { processGatewayRefund } from "@/lib/payments/upi-gateway";

const refundSchema = z.object({
  transactionId: z.string().min(1),
  amountInr: z.number().positive(),
  reason: z.string().min(3).max(200),
});

export async function POST(req: Request) {
  const session = await getCurrentSession();
  if (!session || session.role !== "ADMIN") {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  try {
    const body = await req.json();
    const parsed = refundSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid refund details." }, { status: 400 });
    }

    const transaction = await processGatewayRefund(parsed.data);
    return NextResponse.json({ transaction });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Refund failed.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
