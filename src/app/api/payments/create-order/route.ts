import { NextResponse } from "next/server";
import crypto from "crypto";
import { z } from "zod";
import { createUpiPaymentOrder, getPaymentConfig } from "@/lib/payments/upi-gateway";
import { readDb } from "@/lib/store";

const createPaymentSchema = z.object({
  orderId: z.string().min(1),
  method: z.enum(["UPI_INTENT", "UPI_COLLECT", "UPI_QR"]),
  upiApp: z.enum(["gpay", "phonepe", "paytm", "bhim", "other"]).optional(),
  upiVpa: z.string().optional(),
  idempotencyKey: z.string().min(6).optional(),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = createPaymentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid payment parameters." },
        { status: 400 }
      );
    }

    const db = readDb();
    const order = db.orders.find(
      (o) => o.id === parsed.data.orderId || o.orderCode === parsed.data.orderId
    );
    if (!order) {
      return NextResponse.json({ error: "Order not found." }, { status: 404 });
    }
    if (order.paymentStatus === "PAID") {
      return NextResponse.json(
        { error: "This order has already been paid." },
        { status: 409 }
      );
    }

    const idempotencyKey =
      parsed.data.idempotencyKey ||
      `idem_${order.id}_${parsed.data.method}_${crypto.randomBytes(4).toString("hex")}`;

    const result = await createUpiPaymentOrder({
      order,
      method: parsed.data.method,
      upiApp: parsed.data.upiApp,
      upiVpa: parsed.data.upiVpa,
      idempotencyKey,
    });

    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to initialize payment.";
    if (message.startsWith("UPI_COLLECT_UNAVAILABLE")) {
      const cfg = getPaymentConfig();
      return NextResponse.json(
        {
          error: message.replace("UPI_COLLECT_UNAVAILABLE: ", ""),
          collectSupported: false,
          fallbackMethods: ["UPI_INTENT", "UPI_QR"],
          merchantName: cfg.merchantName,
        },
        { status: 422 }
      );
    }
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
