import { NextResponse } from "next/server";
import crypto from "crypto";
import { z } from "zod";
import {
  computeRazorpayPaymentSignature,
  getPaymentConfig,
  markPaymentFailed,
  verifyAndCaptureWithGateway,
} from "@/lib/payments/upi-gateway";

const sandboxSchema = z.object({
  gatewayOrderId: z.string().min(1),
  outcome: z.enum(["SUCCESS", "FAILED"]),
});

/**
 * Sandbox-only test harness endpoint (blocked in live production mode).
 * Computes a genuine HMAC-SHA256 signature and runs through full server verification.
 */
export async function POST(req: Request) {
  const cfg = getPaymentConfig();
  if (!cfg.isSandbox) {
    return NextResponse.json(
      { error: "Sandbox payment completion is disabled in live production mode." },
      { status: 403 }
    );
  }

  try {
    const body = await req.json();
    const parsed = sandboxSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid sandbox payload." }, { status: 400 });
    }

    if (parsed.data.outcome === "FAILED") {
      const result = await markPaymentFailed({
        gatewayOrderId: parsed.data.gatewayOrderId,
        reason: "Customer declined UPI approval in sandbox test.",
      });
      return NextResponse.json({ verified: false, status: "FAILED", ...result });
    }

    const gatewayPaymentId = `pay_test_${crypto.randomBytes(6).toString("hex")}`;
    const signature = computeRazorpayPaymentSignature(
      parsed.data.gatewayOrderId,
      gatewayPaymentId,
      cfg.keySecret
    );

    const result = await verifyAndCaptureWithGateway({
      gatewayOrderId: parsed.data.gatewayOrderId,
      gatewayPaymentId,
      signature,
    });

    return NextResponse.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Sandbox verification failed.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
