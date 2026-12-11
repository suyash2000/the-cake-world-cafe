import { NextResponse } from "next/server";
import crypto from "crypto";
import {
  markPaymentFailed,
  markPaymentVerifiedPaid,
  verifyWebhookSignature,
} from "@/lib/payments/upi-gateway";
import { readDb, writeDb } from "@/lib/store";

export async function POST(req: Request) {
  const rawBody = await req.text();
  const signature =
    req.headers.get("x-razorpay-signature") ||
    req.headers.get("x-webhook-signature") ||
    "";

  const signatureValid = verifyWebhookSignature(rawBody, signature);
  if (!signatureValid) {
    return NextResponse.json({ error: "Invalid webhook signature." }, { status: 401 });
  }

  let parsedPayload: {
    id?: string;
    event?: string;
    payload?: {
      payment?: {
        entity?: {
          id?: string;
          order_id?: string;
          error_description?: string;
        };
      };
      qr_code?: {
        entity?: {
          id?: string;
          notes?: { orderId?: string };
        };
      };
    };
  };

  try {
    parsedPayload = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Malformed JSON webhook body." }, { status: 400 });
  }

  const eventId =
    req.headers.get("x-razorpay-event-id") ||
    parsedPayload.id ||
    crypto.createHash("sha256").update(rawBody).digest("hex");

  const db = readDb();
  const existingEvent = db.webhookEvents.find(
    (e) => e.gatewayEventId === eventId
  );

  // Idempotent webhook handling: ignore already-processed event IDs
  if (existingEvent?.processed) {
    return NextResponse.json({ received: true, duplicate: true });
  }

  const eventType = parsedPayload.event || "unknown";
  const paymentEntity = parsedPayload.payload?.payment?.entity;

  if (!existingEvent) {
    db.webhookEvents.unshift({
      id: `wh-${crypto.randomBytes(4).toString("hex")}`,
      provider: "razorpay",
      gatewayEventId: eventId,
      eventType,
      payload: parsedPayload,
      signatureValid: true,
      processed: false,
      createdAt: new Date().toISOString(),
    });
    writeDb(db);
  }

  try {
    if (
      (eventType === "payment.captured" ||
        eventType === "order.paid" ||
        eventType === "qr_code.credited") &&
      paymentEntity?.order_id &&
      paymentEntity?.id
    ) {
      await markPaymentVerifiedPaid({
        gatewayOrderId: paymentEntity.order_id,
        gatewayPaymentId: paymentEntity.id,
        source: "WEBHOOK",
      });
    } else if (eventType === "payment.failed" && paymentEntity?.order_id) {
      await markPaymentFailed({
        gatewayOrderId: paymentEntity.order_id,
        reason: paymentEntity.error_description || "Payment failed at UPI provider",
      });
    }

    const updatedDb = readDb();
    const whIdx = updatedDb.webhookEvents.findIndex(
      (e) => e.gatewayEventId === eventId
    );
    if (whIdx >= 0) {
      updatedDb.webhookEvents[whIdx].processed = true;
      writeDb(updatedDb);
    }

    return NextResponse.json({ received: true, processed: true });
  } catch {
    return NextResponse.json({ error: "Webhook processing failed." }, { status: 500 });
  }
}
