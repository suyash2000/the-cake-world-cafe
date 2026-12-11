import crypto from "crypto";
import QRCode from "qrcode";
import Razorpay from "razorpay";
import { readDb, writeDb } from "../store";
import { sendCustomerNotification } from "../notifications";
import type { OrderDTO, PaymentMethodType, PaymentTransactionDTO } from "../types";

export const UPI_VPA_REGEX = /^[a-zA-Z0-9._-]{2,256}@[a-zA-Z]{2,64}$/;

export function isValidUpiVpa(vpa: string): boolean {
  return UPI_VPA_REGEX.test(vpa.trim());
}

export function getPaymentConfig() {
  const provider = (process.env.PAYMENT_PROVIDER || "razorpay").toLowerCase();
  const mode = (process.env.PAYMENT_MODE || "sandbox").toLowerCase();
  const keyId = process.env.RAZORPAY_KEY_ID || "";
  const keySecret = process.env.RAZORPAY_KEY_SECRET || "";
  const webhookSecret =
    process.env.RAZORPAY_WEBHOOK_SECRET || "sandbox_webhook_secret_brew_and_bliss";

  const hasLiveRazorpayKeys =
    Boolean(keyId) &&
    Boolean(keySecret) &&
    !keyId.includes("replace_me") &&
    !keySecret.includes("replace_with");

  return {
    provider,
    mode,
    isSandbox: mode !== "live" || !hasLiveRazorpayKeys,
    hasLiveRazorpayKeys,
    keyId: hasLiveRazorpayKeys ? keyId : "rzp_test_sandbox_brewandbliss",
    keySecret: hasLiveRazorpayKeys ? keySecret : "sandbox_razorpay_secret_key",
    webhookSecret,
    merchantVpa: process.env.MERCHANT_UPI_VPA || "brewandbliss@razorpay",
    merchantName: process.env.MERCHANT_UPI_NAME || "Brew & Bliss Cafe",
    enableUpiCollect: process.env.ENABLE_UPI_COLLECT !== "false",
  };
}

function getRazorpayClient(): Razorpay | null {
  const cfg = getPaymentConfig();
  if (!cfg.hasLiveRazorpayKeys) return null;
  return new Razorpay({
    key_id: cfg.keyId,
    key_secret: cfg.keySecret,
  });
}

export function computeRazorpayPaymentSignature(
  gatewayOrderId: string,
  gatewayPaymentId: string,
  secret?: string
): string {
  const keySecret = secret ?? getPaymentConfig().keySecret;
  return crypto
    .createHmac("sha256", keySecret)
    .update(`${gatewayOrderId}|${gatewayPaymentId}`)
    .digest("hex");
}

export function verifyRazorpayPaymentSignature(params: {
  gatewayOrderId: string;
  gatewayPaymentId: string;
  signature: string;
  secret?: string;
}): boolean {
  const expected = computeRazorpayPaymentSignature(
    params.gatewayOrderId,
    params.gatewayPaymentId,
    params.secret
  );
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(params.signature.trim(), "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function verifyWebhookSignature(
  rawBody: string,
  signatureHeader: string,
  secret?: string
): boolean {
  if (!signatureHeader) return false;
  const webhookSecret = secret ?? getPaymentConfig().webhookSecret;
  const expected = crypto
    .createHmac("sha256", webhookSecret)
    .update(rawBody)
    .digest("hex");
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(signatureHeader.trim(), "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function buildUpiDeepLink(params: {
  merchantVpa: string;
  merchantName: string;
  transactionRef: string;
  amountInr: number;
  note: string;
  upiApp?: string;
}): string {
  const baseParams = new URLSearchParams({
    pa: params.merchantVpa,
    pn: params.merchantName,
    tr: params.transactionRef,
    tn: params.note,
    am: params.amountInr.toFixed(2),
    cu: "INR",
  });
  const query = baseParams.toString();

  switch (params.upiApp) {
    case "gpay":
      return `tez://upi/pay?${query}`;
    case "phonepe":
      return `phonepe://pay?${query}`;
    case "paytm":
      return `paytmmp://pay?${query}`;
    case "bhim":
      return `bhim://upi/pay?${query}`;
    default:
      return `upi://pay?${query}`;
  }
}

export async function validateUpiVpaWithProvider(vpa: string): Promise<{
  validFormat: boolean;
  verified: boolean;
  customerName?: string;
  collectSupported: boolean;
  reason?: string;
}> {
  const trimmed = vpa.trim().toLowerCase();
  if (!isValidUpiVpa(trimmed)) {
    return {
      validFormat: false,
      verified: false,
      collectSupported: false,
      reason: "Invalid UPI ID format. Use format like username@bank (e.g., rohan@okaxis).",
    };
  }

  const cfg = getPaymentConfig();

  // If real Razorpay keys are configured, call Razorpay VPA validation API
  if (cfg.hasLiveRazorpayKeys) {
    try {
      const auth = Buffer.from(`${cfg.keyId}:${cfg.keySecret}`).toString("base64");
      const res = await fetch("https://api.razorpay.com/v1/payments/validate/vpa", {
        method: "POST",
        headers: {
          Authorization: `Basic ${auth}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ vpa: trimmed }),
      });

      if (res.ok) {
        const data = (await res.json()) as {
          vpa?: string;
          success?: boolean;
          customer_name?: string;
        };
        return {
          validFormat: true,
          verified: Boolean(data.success),
          customerName: data.customer_name,
          collectSupported: cfg.enableUpiCollect,
          reason: data.success ? undefined : "UPI ID could not be verified by provider.",
        };
      }
    } catch {
      // Fall through to capability response below
    }
  }

  // Sandbox validation: reject obvious invalid test VPAs like invalid@test
  if (trimmed.startsWith("invalid@") || trimmed.endsWith("@invalid")) {
    return {
      validFormat: true,
      verified: false,
      collectSupported: cfg.enableUpiCollect,
      reason: "UPI ID does not exist at PSP.",
    };
  }

  return {
    validFormat: true,
    verified: true,
    customerName: "Verified UPI Account",
    collectSupported: cfg.enableUpiCollect,
  };
}

export async function createUpiPaymentOrder(params: {
  order: OrderDTO;
  method: PaymentMethodType;
  upiApp?: string;
  upiVpa?: string;
  idempotencyKey: string;
}): Promise<{
  transaction: PaymentTransactionDTO;
  checkoutConfig: {
    keyId: string;
    isSandbox: boolean;
    merchantName: string;
    merchantVpa: string;
    accountHolderName: string;
    bankName: string;
    collectSupported: boolean;
    fallbackMethods?: PaymentMethodType[];
    notice?: string;
  };
}> {
  const db = readDb();
  const cfg = getPaymentConfig();
  const merchantSettings = db.merchantSettings;
  const activeMerchantVpa = merchantSettings?.merchantUpiVpa || cfg.merchantVpa;
  const activeMerchantName = merchantSettings?.merchantName || cfg.merchantName;
  const activeHolderName =
    merchantSettings?.accountHolderName || "Brew & Bliss Cafe Hospitality Pvt. Ltd.";
  const activeBankName = merchantSettings?.bankName || "HDFC Bank (Merchant Settlement)";

  // Idempotency check: return existing transaction if already created for this key
  const existing = db.transactions.find(
    (t) => t.idempotencyKey === params.idempotencyKey
  );
  if (existing) {
    return {
      transaction: existing,
      checkoutConfig: {
        keyId: cfg.keyId,
        isSandbox: cfg.isSandbox,
        merchantName: activeMerchantName,
        merchantVpa: activeMerchantVpa,
        accountHolderName: activeHolderName,
        bankName: activeBankName,
        collectSupported: cfg.enableUpiCollect,
      },
    };
  }

  // If UPI Collect requested but disabled/restricted by merchant/provider, enforce graceful fallback
  if (params.method === "UPI_COLLECT" && !cfg.enableUpiCollect) {
    throw new Error(
      "UPI_COLLECT_UNAVAILABLE: UPI collect requests are currently restricted for this merchant. Please use UPI Intent or QR Code payment."
    );
  }

  if (params.method === "UPI_COLLECT") {
    if (!params.upiVpa || !isValidUpiVpa(params.upiVpa)) {
      throw new Error("Please enter a valid UPI ID (e.g., username@bank).");
    }
  }

  const amountPaise = Math.round(params.order.totalAmountInr * 100);
  let gatewayOrderId = `order_bbc_${crypto.randomBytes(6).toString("hex")}`;
  let gatewayQrId: string | null = null;
  let qrImageUrl: string | null = null;
  let upiIntentUrl: string | null = null;

  const rzp = getRazorpayClient();
  let gatewayPaymentId: string | null = null;

  if (rzp) {
    const rzpOrder = await rzp.orders.create({
      amount: amountPaise,
      currency: "INR",
      receipt: params.order.orderCode,
      notes: {
        orderId: params.order.id,
        orderCode: params.order.orderCode,
        method: params.method,
      },
    });
    gatewayOrderId = rzpOrder.id;

    // Initiate real UPI Collect push via Razorpay S2S Payments API when live/test keys are active
    if (params.method === "UPI_COLLECT" && params.upiVpa) {
      const auth = Buffer.from(`${cfg.keyId}:${cfg.keySecret}`).toString("base64");
      const collectRes = await fetch("https://api.razorpay.com/v1/payments/create/upi", {
        method: "POST",
        headers: {
          Authorization: `Basic ${auth}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          amount: amountPaise,
          currency: "INR",
          order_id: gatewayOrderId,
          email: params.order.customerEmail,
          contact: params.order.customerPhone,
          method: "upi",
          upi: {
            flow: "collect",
            vpa: params.upiVpa.trim().toLowerCase(),
            expiry_time: 5,
          },
          description: `Brew & Bliss Order ${params.order.orderCode}`,
        }),
      });

      const collectData = (await collectRes.json()) as {
        razorpay_payment_id?: string;
        id?: string;
        error?: { code?: string; description?: string };
      };

      if (!collectRes.ok) {
        const desc = collectData.error?.description || "UPI Collect is unavailable for this merchant.";
        throw new Error(`UPI_COLLECT_UNAVAILABLE: ${desc}`);
      }

      gatewayPaymentId = collectData.razorpay_payment_id || collectData.id || null;
    }

    if (params.method === "UPI_QR") {
      try {
        const auth = Buffer.from(`${cfg.keyId}:${cfg.keySecret}`).toString("base64");
        const qrRes = await fetch("https://api.razorpay.com/v1/payments/qr_codes", {
          method: "POST",
          headers: {
            Authorization: `Basic ${auth}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            type: "upi_qr",
            name: `${cfg.merchantName} - ${params.order.orderCode}`,
            usage: "single_use",
            fixed_amount: true,
            payment_amount: amountPaise,
            description: `Order ${params.order.orderCode}`,
            close_by: Math.floor(Date.now() / 1000) + 900,
            notes: {
              orderId: params.order.id,
              orderCode: params.order.orderCode,
            },
          }),
        });
        if (qrRes.ok) {
          const qrData = (await qrRes.json()) as { id: string; image_url: string };
          gatewayQrId = qrData.id;
          qrImageUrl = qrData.image_url;
        }
      } catch {
        // Fallback to standard signed UPI QR payload below
      }
    }
  }

  if (params.method === "UPI_INTENT" || params.method === "UPI_QR") {
    upiIntentUrl = buildUpiDeepLink({
      merchantVpa: activeMerchantVpa,
      merchantName: activeMerchantName,
      transactionRef: gatewayOrderId,
      amountInr: params.order.totalAmountInr,
      note: `Brew & Bliss Order ${params.order.orderCode}`,
      upiApp: params.upiApp,
    });
  }

  if (params.method === "UPI_QR" && !qrImageUrl && upiIntentUrl) {
    qrImageUrl = await QRCode.toDataURL(upiIntentUrl, {
      width: 300,
      margin: 2,
      color: {
        dark: "#4B2E2B",
        light: "#FFF8F0",
      },
    });
  }

  const now = new Date().toISOString();
  const transaction: PaymentTransactionDTO = {
    id: `txn-${crypto.randomBytes(5).toString("hex")}`,
    orderId: params.order.id,
    userId: params.order.userId ?? null,
    provider: cfg.provider,
    method: params.method,
    upiApp: params.upiApp ?? null,
    upiVpa: params.upiVpa ? params.upiVpa.trim().toLowerCase() : null,
    gatewayOrderId,
    gatewayPaymentId,
    gatewayQrId,
    qrImageUrl,
    upiIntentUrl,
    amountInr: params.order.totalAmountInr,
    amountPaise,
    currency: "INR",
    status: "PENDING",
    idempotencyKey: params.idempotencyKey,
    failureReason: null,
    verifiedAt: null,
    refunds: [],
    createdAt: now,
    updatedAt: now,
  };

  db.transactions.unshift(transaction);

  const orderIndex = db.orders.findIndex((o) => o.id === params.order.id);
  if (orderIndex >= 0) {
    db.orders[orderIndex].paymentStatus = "PENDING";
    db.orders[orderIndex].updatedAt = now;
  }

  writeDb(db);

  return {
    transaction,
    checkoutConfig: {
      keyId: cfg.keyId,
      isSandbox: cfg.isSandbox,
      merchantName: activeMerchantName,
      merchantVpa: activeMerchantVpa,
      accountHolderName: activeHolderName,
      bankName: activeBankName,
      collectSupported: cfg.enableUpiCollect,
      notice: cfg.isSandbox
        ? "Sandbox mode active: complete verification via Razorpay test signature or sandbox webhook."
        : undefined,
    },
  };
}

/**
 * Idempotently transitions a payment transaction and its parent order to PAID.
 * Safe against duplicate verify calls and duplicate webhook events.
 */
export async function markPaymentVerifiedPaid(params: {
  gatewayOrderId: string;
  gatewayPaymentId: string;
  source: "VERIFY_API" | "WEBHOOK" | "RECONCILIATION";
}): Promise<{
  alreadyPaid: boolean;
  transaction: PaymentTransactionDTO;
  order: OrderDTO;
}> {
  const db = readDb();
  const txnIndex = db.transactions.findIndex(
    (t) => t.gatewayOrderId === params.gatewayOrderId
  );
  if (txnIndex < 0) {
    throw new Error(`Payment transaction not found for gateway order ${params.gatewayOrderId}`);
  }

  const txn = db.transactions[txnIndex];
  const orderIndex = db.orders.findIndex((o) => o.id === txn.orderId);
  if (orderIndex < 0) {
    throw new Error(`Parent order not found for transaction ${txn.id}`);
  }

  const order = db.orders[orderIndex];

  if (txn.status === "PAID" && order.paymentStatus === "PAID") {
    return { alreadyPaid: true, transaction: txn, order };
  }

  const now = new Date().toISOString();
  txn.status = "PAID";
  txn.gatewayPaymentId = params.gatewayPaymentId;
  txn.verifiedAt = now;
  txn.updatedAt = now;

  order.paymentStatus = "PAID";
  if (order.status === "PENDING") {
    order.status = "CONFIRMED";
  }
  order.updatedAt = now;

  // Award & deduct loyalty points idempotently on first confirmation
  if (order.userId) {
    const userIndex = db.users.findIndex((u) => u.id === order.userId);
    if (userIndex >= 0) {
      db.users[userIndex].loyaltyPoints = Math.max(
        0,
        db.users[userIndex].loyaltyPoints -
          order.loyaltyPointsUsed +
          order.loyaltyPointsEarned
      );
    }
  }

  writeDb(db);

  await sendCustomerNotification({
    userId: order.userId,
    email: order.customerEmail,
    phone: order.customerPhone,
    eventType: "PAYMENT_SUCCESS",
    title: `Payment Received (${order.orderCode})`,
    message: `₹${order.totalAmountInr} paid via ${txn.method.replace("_", " ")} (Ref: ${params.gatewayPaymentId}). Your order is confirmed!`,
  });

  await sendCustomerNotification({
    userId: order.userId,
    email: order.customerEmail,
    phone: order.customerPhone,
    eventType: "ORDER_CONFIRMED",
    title: `Order Confirmed — ${order.orderCode}`,
    message: `Thank you ${order.customerName}! Brew & Bliss Café has received your order and our kitchen is on it.`,
  });

  return { alreadyPaid: false, transaction: txn, order };
}

export async function markPaymentFailed(params: {
  gatewayOrderId: string;
  reason: string;
}): Promise<{ transaction: PaymentTransactionDTO; order: OrderDTO }> {
  const db = readDb();
  const txnIndex = db.transactions.findIndex(
    (t) => t.gatewayOrderId === params.gatewayOrderId
  );
  if (txnIndex < 0) {
    throw new Error(`Payment transaction not found for gateway order ${params.gatewayOrderId}`);
  }

  const txn = db.transactions[txnIndex];
  const orderIndex = db.orders.findIndex((o) => o.id === txn.orderId);
  if (orderIndex < 0) {
    throw new Error(`Parent order not found for transaction ${txn.id}`);
  }

  const now = new Date().toISOString();
  // Never downgrade an already verified PAID order
  if (txn.status !== "PAID") {
    txn.status = "FAILED";
    txn.failureReason = params.reason;
    txn.updatedAt = now;
    db.orders[orderIndex].paymentStatus = "FAILED";
    db.orders[orderIndex].updatedAt = now;
    writeDb(db);

    await sendCustomerNotification({
      userId: db.orders[orderIndex].userId,
      email: db.orders[orderIndex].customerEmail,
      phone: db.orders[orderIndex].customerPhone,
      eventType: "PAYMENT_FAILED",
      title: `Payment Failed — ${db.orders[orderIndex].orderCode}`,
      message: `Your payment of ₹${db.orders[orderIndex].totalAmountInr} could not be completed (${params.reason}). You can retry with UPI Intent or QR.`,
    });
  }

  return { transaction: txn, order: db.orders[orderIndex] };
}

export async function verifyAndCaptureWithGateway(params: {
  gatewayOrderId: string;
  gatewayPaymentId: string;
  signature: string;
}): Promise<{
  verified: boolean;
  alreadyPaid: boolean;
  transaction: PaymentTransactionDTO;
  order: OrderDTO;
}> {
  const signatureOk = verifyRazorpayPaymentSignature({
    gatewayOrderId: params.gatewayOrderId,
    gatewayPaymentId: params.gatewayPaymentId,
    signature: params.signature,
  });

  if (!signatureOk) {
    throw new Error("Payment signature verification failed. Order cannot be marked paid.");
  }

  const rzp = getRazorpayClient();
  if (rzp) {
    // Double-check payment capture status directly with Razorpay server API
    const rzpPayment = await rzp.payments.fetch(params.gatewayPaymentId);
    if (rzpPayment.status !== "captured" && rzpPayment.status !== "authorized") {
      throw new Error(`Gateway payment status is '${rzpPayment.status}', not captured.`);
    }
  }

  const result = await markPaymentVerifiedPaid({
    gatewayOrderId: params.gatewayOrderId,
    gatewayPaymentId: params.gatewayPaymentId,
    source: "VERIFY_API",
  });

  return { verified: true, ...result };
}

export async function reconcileGatewayPayment(
  gatewayOrderId: string
): Promise<{ status: string; reconciled: boolean }> {
  const db = readDb();
  const txn = db.transactions.find((t) => t.gatewayOrderId === gatewayOrderId);
  if (!txn) {
    throw new Error("Transaction not found.");
  }

  if (txn.status === "PAID") {
    return { status: "PAID", reconciled: false };
  }

  const rzp = getRazorpayClient();
  if (!rzp) {
    return { status: txn.status, reconciled: false };
  }

  const orderPayments = await rzp.orders.fetchPayments(gatewayOrderId);
  const captured = orderPayments.items.find(
    (p) => p.status === "captured" || p.status === "authorized"
  );

  if (captured) {
    await markPaymentVerifiedPaid({
      gatewayOrderId,
      gatewayPaymentId: captured.id,
      source: "RECONCILIATION",
    });
    return { status: "PAID", reconciled: true };
  }

  const failed = orderPayments.items.find((p) => p.status === "failed");
  if (failed) {
    await markPaymentFailed({
      gatewayOrderId,
      reason: failed.error_description || "Payment declined at UPI PSP",
    });
    return { status: "FAILED", reconciled: true };
  }

  return { status: txn.status, reconciled: false };
}

export async function processGatewayRefund(params: {
  transactionId: string;
  amountInr: number;
  reason: string;
}): Promise<PaymentTransactionDTO> {
  const db = readDb();
  const txnIndex = db.transactions.findIndex((t) => t.id === params.transactionId);
  if (txnIndex < 0) throw new Error("Transaction not found.");

  const txn = db.transactions[txnIndex];
  if (txn.status !== "PAID" && txn.status !== "PARTIALLY_REFUNDED") {
    throw new Error("Only paid transactions can be refunded.");
  }

  const alreadyRefunded = (txn.refunds ?? []).reduce((acc, r) => acc + r.amountInr, 0);
  const remainingRefundable = txn.amountInr - alreadyRefunded;
  if (params.amountInr <= 0 || params.amountInr > remainingRefundable) {
    throw new Error(`Refund amount must be between ₹1 and ₹${remainingRefundable}.`);
  }

  let gatewayRefundId = `rfnd_${crypto.randomBytes(6).toString("hex")}`;
  const rzp = getRazorpayClient();
  if (rzp && txn.gatewayPaymentId) {
    const rzpRefund = await rzp.payments.refund(txn.gatewayPaymentId, {
      amount: Math.round(params.amountInr * 100),
      notes: { reason: params.reason },
    });
    gatewayRefundId = rzpRefund.id;
  }

  const now = new Date().toISOString();
  txn.refunds = txn.refunds ?? [];
  txn.refunds.push({
    id: `ref-${crypto.randomBytes(4).toString("hex")}`,
    gatewayRefundId,
    amountInr: params.amountInr,
    reason: params.reason,
    status: "PROCESSED",
    createdAt: now,
  });

  const totalRefundedAfter = alreadyRefunded + params.amountInr;
  txn.status = totalRefundedAfter >= txn.amountInr ? "REFUNDED" : "PARTIALLY_REFUNDED";
  txn.updatedAt = now;

  const orderIndex = db.orders.findIndex((o) => o.id === txn.orderId);
  if (orderIndex >= 0) {
    db.orders[orderIndex].paymentStatus = txn.status;
    db.orders[orderIndex].updatedAt = now;
  }

  writeDb(db);

  if (orderIndex >= 0) {
    const order = db.orders[orderIndex];
    await sendCustomerNotification({
      userId: order.userId,
      email: order.customerEmail,
      phone: order.customerPhone,
      eventType: "REFUND_PROCESSED",
      title: `Refund Initiated — ${order.orderCode}`,
      message: `A refund of ₹${params.amountInr} has been initiated to your original UPI account (Ref: ${gatewayRefundId}).`,
    });
  }

  return txn;
}
