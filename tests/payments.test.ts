import { beforeEach, describe, expect, it } from "vitest";
import crypto from "crypto";
import {
  computeRazorpayPaymentSignature,
  createUpiPaymentOrder,
  isValidUpiVpa,
  markPaymentVerifiedPaid,
  processGatewayRefund,
  validateUpiVpaWithProvider,
  verifyAndCaptureWithGateway,
  verifyRazorpayPaymentSignature,
  verifyWebhookSignature,
} from "../src/lib/payments/upi-gateway";
import { readDb, resetDbForTests, writeDb } from "../src/lib/store";
import type { OrderDTO } from "../src/lib/types";

function seedPendingOrder(): OrderDTO {
  const db = readDb();
  const now = new Date().toISOString();
  const order: OrderDTO = {
    id: "ord-test-1",
    orderCode: "BBC-ORD-TEST01",
    userId: "user-customer-1",
    customerName: "Aarav Sharma",
    customerPhone: "+919876543210",
    customerEmail: "aarav@brewandbliss.in",
    orderType: "TAKEAWAY",
    loyaltyPointsUsed: 0,
    loyaltyPointsEarned: 20,
    subtotalInr: 488,
    discountInr: 0,
    taxInr: 24,
    deliveryFeeInr: 0,
    totalAmountInr: 512,
    status: "PENDING",
    paymentStatus: "CREATED",
    items: [
      {
        id: "oi-test-1",
        menuItemId: "item-cappuccino",
        name: "Cappuccino",
        unitPriceInr: 199,
        quantity: 1,
        customizationExtra: 0,
        lineTotalInr: 199,
      },
      {
        id: "oi-test-2",
        menuItemId: "item-cheesecake",
        name: "Cheesecake",
        unitPriceInr: 289,
        quantity: 1,
        customizationExtra: 0,
        lineTotalInr: 289,
      },
    ],
    createdAt: now,
    updatedAt: now,
  };
  db.orders.unshift(order);
  writeDb(db);
  return order;
}

describe("Advanced UPI Payment Integration & Security Verification", () => {
  beforeEach(() => {
    resetDbForTests();
    process.env.PAYMENT_MODE = "sandbox";
    process.env.ENABLE_UPI_COLLECT = "true";
  });

  it("validates UPI VPA formats strictly and rejects malformed VPAs", async () => {
    expect(isValidUpiVpa("rohan.sharma@okaxis")).toBe(true);
    expect(isValidUpiVpa("9876543210@ybl")).toBe(true);
    expect(isValidUpiVpa("invalid-upi-id")).toBe(false);
    expect(isValidUpiVpa("user@123")).toBe(false);

    const bad = await validateUpiVpaWithProvider("invalid@test");
    expect(bad.verified).toBe(false);

    const good = await validateUpiVpaWithProvider("aarav@okicici");
    expect(good.validFormat).toBe(true);
    expect(good.verified).toBe(true);
  });

  it("creates UPI Intent & Dynamic QR orders idempotently", async () => {
    const order = seedPendingOrder();
    const res1 = await createUpiPaymentOrder({
      order,
      method: "UPI_QR",
      idempotencyKey: "idem_qr_1",
    });
    const res2 = await createUpiPaymentOrder({
      order,
      method: "UPI_QR",
      idempotencyKey: "idem_qr_1",
    });

    expect(res1.transaction.id).toBe(res2.transaction.id);
    expect(res1.transaction.qrImageUrl).toMatch(/^data:image\/png;base64,/);
    expect(res1.transaction.amountPaise).toBe(51200);
    expect(res1.transaction.status).toBe("PENDING");
  });

  it("rejects UPI Collect cleanly when merchant collect is disabled so UI can fallback", async () => {
    process.env.ENABLE_UPI_COLLECT = "false";
    const order = seedPendingOrder();
    await expect(
      createUpiPaymentOrder({
        order,
        method: "UPI_COLLECT",
        upiVpa: "aarav@okhdfcbank",
        idempotencyKey: "idem_collect_disabled",
      })
    ).rejects.toThrow(/UPI_COLLECT_UNAVAILABLE/);
  });

  it("never marks order paid without valid HMAC-SHA256 gateway signature", async () => {
    const order = seedPendingOrder();
    const { transaction } = await createUpiPaymentOrder({
      order,
      method: "UPI_INTENT",
      upiApp: "gpay",
      idempotencyKey: "idem_sig_check",
    });

    await expect(
      verifyAndCaptureWithGateway({
        gatewayOrderId: transaction.gatewayOrderId,
        gatewayPaymentId: "pay_tampered_123",
        signature: "0".repeat(64),
      })
    ).rejects.toThrow(/signature verification failed/i);

    // Order must remain unpaid
    const dbAfterTamper = readDb();
    const freshOrder = dbAfterTamper.orders.find((o) => o.id === order.id);
    expect(freshOrder?.paymentStatus).toBe("PENDING");
  });

  it("verifies valid Razorpay signature and handles duplicate confirmations idempotently", async () => {
    const order = seedPendingOrder();
    const initialPoints = readDb().users.find((u) => u.id === order.userId)!.loyaltyPoints;

    const { transaction } = await createUpiPaymentOrder({
      order,
      method: "UPI_INTENT",
      upiApp: "phonepe",
      idempotencyKey: "idem_valid_sig",
    });

    const gatewayPaymentId = "pay_verified_9988";
    const validSignature = computeRazorpayPaymentSignature(
      transaction.gatewayOrderId,
      gatewayPaymentId
    );

    expect(
      verifyRazorpayPaymentSignature({
        gatewayOrderId: transaction.gatewayOrderId,
        gatewayPaymentId,
        signature: validSignature,
      })
    ).toBe(true);

    const first = await verifyAndCaptureWithGateway({
      gatewayOrderId: transaction.gatewayOrderId,
      gatewayPaymentId,
      signature: validSignature,
    });
    expect(first.verified).toBe(true);
    expect(first.alreadyPaid).toBe(false);
    expect(first.order.paymentStatus).toBe("PAID");
    expect(first.order.status).toBe("CONFIRMED");

    // Duplicate webhook / verify call must be idempotent and NOT double-award loyalty points
    const second = await markPaymentVerifiedPaid({
      gatewayOrderId: transaction.gatewayOrderId,
      gatewayPaymentId,
      source: "WEBHOOK",
    });
    expect(second.alreadyPaid).toBe(true);

    const finalPoints = readDb().users.find((u) => u.id === order.userId)!.loyaltyPoints;
    expect(finalPoints).toBe(initialPoints + order.loyaltyPointsEarned);
  });

  it("verifies webhook HMAC signatures using timing-safe comparison", () => {
    const secret = "test_webhook_secret";
    const body = JSON.stringify({ event: "payment.captured", id: "evt_123" });
    const sig = crypto.createHmac("sha256", secret).update(body).digest("hex");

    expect(verifyWebhookSignature(body, sig, secret)).toBe(true);
    expect(verifyWebhookSignature(body, "bad_sig", secret)).toBe(false);
  });

  it("validates refund amounts and transitions payment status cleanly", async () => {
    const order = seedPendingOrder();
    const { transaction } = await createUpiPaymentOrder({
      order,
      method: "UPI_QR",
      idempotencyKey: "idem_refund_test",
    });
    const sig = computeRazorpayPaymentSignature(
      transaction.gatewayOrderId,
      "pay_refund_1"
    );
    await verifyAndCaptureWithGateway({
      gatewayOrderId: transaction.gatewayOrderId,
      gatewayPaymentId: "pay_refund_1",
      signature: sig,
    });

    // Over-refund must be rejected
    await expect(
      processGatewayRefund({
        transactionId: transaction.id,
        amountInr: 9999,
        reason: "Invalid over-refund",
      })
    ).rejects.toThrow(/between ₹1/);

    const refundedTxn = await processGatewayRefund({
      transactionId: transaction.id,
      amountInr: 512,
      reason: "Customer cancelled",
    });
    expect(refundedTxn.status).toBe("REFUNDED");
    expect(refundedTxn.refunds?.length).toBe(1);
  });
});
