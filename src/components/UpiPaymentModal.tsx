"use client";

import { useEffect, useState } from "react";
import {
  AlertCircle,
  Building2,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Loader2,
  QrCode,
  ShieldCheck,
  Smartphone,
  Wallet,
  X,
} from "lucide-react";
import type { OrderDTO, PaymentMethodType, PaymentTransactionDTO } from "@/lib/types";

interface UpiPaymentModalProps {
  order: OrderDTO;
  onSuccess: (orderCode: string) => void;
  onClose: () => void;
}

const UPI_APPS = [
  { id: "gpay", name: "Google Pay", badge: "GPay", color: "bg-blue-600" },
  { id: "phonepe", name: "PhonePe", badge: "Pe", color: "bg-purple-600" },
  { id: "paytm", name: "Paytm", badge: "Paytm", color: "bg-sky-500" },
  { id: "bhim", name: "BHIM UPI", badge: "BHIM", color: "bg-orange-600" },
  { id: "other", name: "Other UPI Apps", badge: "UPI", color: "bg-coffee-700" },
] as const;

export function UpiPaymentModal({ order, onSuccess, onClose }: UpiPaymentModalProps) {
  const [activeTab, setActiveTab] = useState<PaymentMethodType>("UPI_INTENT");
  const [selectedUpiApp, setSelectedUpiApp] =
    useState<(typeof UPI_APPS)[number]["id"]>("gpay");

  // Option B: UPI ID Collect states
  const [upiId, setUpiId] = useState("");
  const [vpaStatus, setVpaStatus] = useState<{
    checked: boolean;
    verified: boolean;
    customerName?: string;
    collectSupported: boolean;
    message?: string;
  } | null>(null);
  const [validatingVpa, setValidatingVpa] = useState(false);

  // Payment creation & verification states
  const [creating, setCreating] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [transaction, setTransaction] = useState<PaymentTransactionDTO | null>(null);
  const [checkoutConfig, setCheckoutConfig] = useState<{
    keyId: string;
    isSandbox: boolean;
    merchantName: string;
    merchantVpa?: string;
    accountHolderName?: string;
    bankName?: string;
    collectSupported: boolean;
    notice?: string;
  } | null>(null);
  const [copiedVpa, setCopiedVpa] = useState(false);
  const [paymentStatus, setPaymentStatus] = useState<"IDLE" | "PENDING" | "PAID" | "FAILED">(
    "IDLE"
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [qrCountdown, setQrCountdown] = useState(900);

  // Poll backend verification status when a UPI transaction is PENDING
  useEffect(() => {
    if (!transaction || paymentStatus !== "PENDING") return;

    const poll = setInterval(async () => {
      try {
        const res = await fetch(
          `/api/payments/status?gatewayOrderId=${encodeURIComponent(
            transaction.gatewayOrderId
          )}`
        );
        if (!res.ok) return;
        const data = (await res.json()) as {
          status: string;
          orderCode?: string;
        };
        if (data.status === "PAID") {
          setPaymentStatus("PAID");
          clearInterval(poll);
          setTimeout(() => onSuccess(order.orderCode), 1100);
        } else if (data.status === "FAILED") {
          setPaymentStatus("FAILED");
          setErrorMsg("Payment failed or declined at UPI app.");
          clearInterval(poll);
        }
      } catch {
        // ignore transient poll error
      }
    }, 3500);

    return () => clearInterval(poll);
  }, [transaction, paymentStatus, order.orderCode, onSuccess]);

  // QR countdown timer
  useEffect(() => {
    if (activeTab !== "UPI_QR" || paymentStatus !== "PENDING") return;
    const timer = setInterval(() => {
      setQrCountdown((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [activeTab, paymentStatus]);

  const handleValidateVpa = async () => {
    setErrorMsg(null);
    setValidatingVpa(true);
    try {
      const res = await fetch("/api/payments/validate-vpa", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ vpa: upiId }),
      });
      const data = (await res.json()) as {
        validFormat: boolean;
        verified: boolean;
        customerName?: string;
        collectSupported: boolean;
        reason?: string;
      };
      setVpaStatus({
        checked: true,
        verified: data.verified,
        customerName: data.customerName,
        collectSupported: data.collectSupported,
        message:
          data.reason ||
          (data.verified
            ? `Verified: ${data.customerName || upiId}`
            : "Could not verify UPI ID."),
      });
    } catch {
      setErrorMsg("Unable to validate UPI ID right now.");
    } finally {
      setValidatingVpa(false);
    }
  };

  const initiatePayment = async (method: PaymentMethodType) => {
    setErrorMsg(null);
    setCreating(true);
    try {
      const res = await fetch("/api/payments/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId: order.id,
          method,
          upiApp: method === "UPI_INTENT" ? selectedUpiApp : undefined,
          upiVpa: method === "UPI_COLLECT" ? upiId : undefined,
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        if (data.collectSupported === false) {
          setErrorMsg(
            `${data.error} Switching you to UPI App Intent / QR Code options.`
          );
          setActiveTab("UPI_QR");
        } else {
          setErrorMsg(data.error || "Failed to initialize UPI payment.");
        }
        return;
      }

      setTransaction(data.transaction);
      setCheckoutConfig(data.checkoutConfig);
      setPaymentStatus("PENDING");
      setQrCountdown(900);
    } catch {
      setErrorMsg("Network error while creating payment order.");
    } finally {
      setCreating(false);
    }
  };

  const handleSandboxVerify = async (outcome: "SUCCESS" | "FAILED") => {
    if (!transaction) return;
    setVerifying(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/payments/sandbox-complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          gatewayOrderId: transaction.gatewayOrderId,
          outcome,
        }),
      });
      const data = await res.json();
      if (outcome === "SUCCESS" && data.verified) {
        setPaymentStatus("PAID");
        setTimeout(() => onSuccess(order.orderCode), 1100);
      } else {
        setPaymentStatus("FAILED");
        setErrorMsg(data.error || "UPI transaction declined.");
      }
    } catch {
      setErrorMsg("Verification request failed.");
    } finally {
      setVerifying(false);
    }
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-coffee-950/70 backdrop-blur-sm">
      <div className="w-full max-w-xl rounded-t-3xl sm:rounded-3xl bg-cream dark:bg-coffee-900 border border-coffee-200 dark:border-coffee-700 shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 bg-coffee-800 text-cream flex items-center justify-between">
          <div>
            <p className="text-[11px] uppercase tracking-widest text-caramel-300 font-semibold">
              {checkoutConfig?.merchantName || "Brew & Bliss Café"} · Secure UPI
            </p>
            <h3 className="font-serif text-xl font-bold flex items-center gap-2">
              Pay ₹{order.totalAmountInr}
              <span className="text-xs font-sans font-normal bg-coffee-700 px-2.5 py-0.5 rounded-full">
                {order.orderCode}
              </span>
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close payment modal"
            className="p-2 rounded-xl hover:bg-coffee-700"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Payment Method Tabs */}
        <div className="px-6 pt-4">
          <div className="grid grid-cols-3 gap-2 p-1 rounded-2xl bg-coffee-100 dark:bg-coffee-800">
            <button
              type="button"
              onClick={() => {
                setActiveTab("UPI_INTENT");
                setTransaction(null);
                setPaymentStatus("IDLE");
                setErrorMsg(null);
              }}
              className={`py-2.5 px-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition ${
                activeTab === "UPI_INTENT"
                  ? "bg-coffee-700 text-cream shadow-sm"
                  : "text-coffee-700 dark:text-cream-200"
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              UPI Apps
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab("UPI_COLLECT");
                setTransaction(null);
                setPaymentStatus("IDLE");
                setErrorMsg(null);
              }}
              className={`py-2.5 px-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition ${
                activeTab === "UPI_COLLECT"
                  ? "bg-coffee-700 text-cream shadow-sm"
                  : "text-coffee-700 dark:text-cream-200"
              }`}
            >
              <Wallet className="w-3.5 h-3.5" />
              UPI ID
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab("UPI_QR");
                setTransaction(null);
                setPaymentStatus("IDLE");
                setErrorMsg(null);
              }}
              className={`py-2.5 px-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition ${
                activeTab === "UPI_QR"
                  ? "bg-coffee-700 text-cream shadow-sm"
                  : "text-coffee-700 dark:text-cream-200"
              }`}
            >
              <QrCode className="w-3.5 h-3.5" />
              QR Code
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-5">
          {errorMsg && (
            <div className="p-3.5 rounded-2xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-200 text-xs flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {paymentStatus === "PAID" ? (
            <div className="py-8 text-center space-y-3">
              <div className="w-16 h-16 rounded-full bg-sage-500/20 text-sage-600 dark:text-sage-300 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-10 h-10" />
              </div>
              <h4 className="font-serif text-2xl font-bold text-coffee-800 dark:text-cream">
                Payment Verified &amp; Confirmed!
              </h4>
              <p className="text-sm text-coffee-600 dark:text-cream-200">
                Redirecting to your live order tracking &amp; digital invoice...
              </p>
            </div>
          ) : (
            <>
              {/* OPTION A: Installed UPI Apps */}
              {activeTab === "UPI_INTENT" && (
                <div className="space-y-4">
                  <div>
                    <h4 className="font-serif text-lg font-bold text-coffee-800 dark:text-cream">
                      Pay Using Installed UPI App
                    </h4>
                    <p className="text-xs text-coffee-600 dark:text-cream-300/80 mt-0.5">
                      Select your preferred app. Order is confirmed only after backend gateway verification.
                    </p>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                    {UPI_APPS.map((app) => {
                      const active = selectedUpiApp === app.id;
                      return (
                        <button
                          key={app.id}
                          type="button"
                          onClick={() => setSelectedUpiApp(app.id)}
                          className={`p-3 rounded-2xl border text-left flex items-center gap-2.5 transition ${
                            active
                              ? "border-coffee-700 bg-coffee-700/10 dark:border-caramel dark:bg-caramel/15"
                              : "border-coffee-200 dark:border-coffee-700 hover:border-caramel"
                          }`}
                        >
                          <span
                            className={`w-8 h-8 rounded-xl ${app.color} text-white text-[10px] font-bold flex items-center justify-center shrink-0`}
                          >
                            {app.badge}
                          </span>
                          <span className="text-xs font-semibold text-coffee-800 dark:text-cream">
                            {app.name}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {!transaction ? (
                    <button
                      type="button"
                      disabled={creating}
                      onClick={() => initiatePayment("UPI_INTENT")}
                      className="w-full py-3.5 rounded-2xl bg-coffee-700 hover:bg-coffee-800 text-cream font-semibold text-sm flex items-center justify-center gap-2 shadow-soft transition disabled:opacity-60"
                    >
                      {creating ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Smartphone className="w-4 h-4" />
                      )}
                      Pay ₹{order.totalAmountInr} via{" "}
                      {UPI_APPS.find((a) => a.id === selectedUpiApp)?.name}
                    </button>
                  ) : (
                    <div className="p-4 rounded-2xl bg-white dark:bg-coffee-800/70 border border-coffee-200 dark:border-coffee-700 space-y-3">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-coffee-500 dark:text-cream-300">
                          Gateway Order: <strong className="font-mono">{transaction.gatewayOrderId}</strong>
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 font-semibold">
                          Awaiting UPI Approval
                        </span>
                      </div>
                      {transaction.upiIntentUrl && (
                        <a
                          href={transaction.upiIntentUrl}
                          className="w-full py-3 px-4 rounded-xl bg-sage-600 hover:bg-sage-700 text-white text-xs font-semibold flex items-center justify-center gap-2 transition"
                        >
                          <ExternalLink className="w-4 h-4" />
                          Open {UPI_APPS.find((a) => a.id === selectedUpiApp)?.name} App
                        </a>
                      )}
                      <p className="text-[11px] text-coffee-500 dark:text-cream-300/75 text-center">
                        Waiting for cryptographic gateway confirmation. Do not refresh.
                      </p>
                    </div>
                  )}
                </div>
              )}

              {/* OPTION B: Pay Using UPI ID (Collect Flow + Graceful Fallback) */}
              {activeTab === "UPI_COLLECT" && (
                <div className="space-y-4">
                  <div>
                    <h4 className="font-serif text-lg font-bold text-coffee-800 dark:text-cream">
                      Pay Using UPI ID
                    </h4>
                    <p className="text-xs text-coffee-600 dark:text-cream-300/80 mt-0.5">
                      Receive a secure payment request in your UPI app. Never share your UPI PIN on any website.
                    </p>
                  </div>

                  <div className="space-y-2">
                    <label
                      htmlFor="upi-vpa-input"
                      className="block text-xs font-semibold text-coffee-700 dark:text-cream-200"
                    >
                      Enter Your UPI ID
                    </label>
                    <div className="flex gap-2">
                      <input
                        id="upi-vpa-input"
                        type="text"
                        value={upiId}
                        onChange={(e) => {
                          setUpiId(e.target.value);
                          setVpaStatus(null);
                        }}
                        placeholder="username@bank"
                        className="flex-1 px-4 py-3 rounded-xl bg-white dark:bg-coffee-800 border border-coffee-200 dark:border-coffee-700 text-sm focus:outline-none focus:ring-2 focus:ring-caramel"
                      />
                      <button
                        type="button"
                        disabled={validatingVpa || !upiId.trim()}
                        onClick={handleValidateVpa}
                        className="px-4 py-3 rounded-xl border border-coffee-700 dark:border-caramel text-coffee-800 dark:text-caramel-300 text-xs font-semibold hover:bg-coffee-700 hover:text-cream transition disabled:opacity-50"
                      >
                        {validatingVpa ? "Checking..." : "Verify UPI ID"}
                      </button>
                    </div>

                    {vpaStatus?.checked && (
                      <div
                        className={`text-xs px-3 py-2 rounded-xl flex items-center justify-between gap-2 ${
                          vpaStatus.verified
                            ? "bg-sage-50 dark:bg-sage-900/30 text-sage-700 dark:text-sage-300"
                            : "bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-300"
                        }`}
                      >
                        <span>{vpaStatus.message}</span>
                        {vpaStatus.verified && !vpaStatus.collectSupported && (
                          <button
                            type="button"
                            onClick={() => setActiveTab("UPI_QR")}
                            className="underline font-semibold shrink-0"
                          >
                            Use QR Instead
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  {!transaction ? (
                    <button
                      type="button"
                      disabled={creating || !upiId.trim()}
                      onClick={() => initiatePayment("UPI_COLLECT")}
                      className="w-full py-3.5 rounded-2xl bg-coffee-700 hover:bg-coffee-800 text-cream font-semibold text-sm flex items-center justify-center gap-2 shadow-soft transition disabled:opacity-50"
                    >
                      {creating && <Loader2 className="w-4 h-4 animate-spin" />}
                      Pay ₹{order.totalAmountInr}
                    </button>
                  ) : (
                    <div className="p-4 rounded-2xl bg-white dark:bg-coffee-800/70 border border-coffee-200 dark:border-coffee-700 space-y-2 text-center">
                      <Loader2 className="w-6 h-6 animate-spin text-caramel-600 mx-auto" />
                      {checkoutConfig?.isSandbox ? (
                        <>
                          <p className="text-sm font-semibold text-coffee-800 dark:text-cream">
                            Sandbox Order Created for {transaction.upiVpa}
                          </p>
                          <p className="text-xs text-coffee-500 dark:text-cream-300/80">
                            No real UPI push notification is sent in local Sandbox mode (live Razorpay Merchant keys in <code className="font-mono">.env</code> are required to dispatch requests to NPCI/GPay/PhonePe). Use the Sandbox Verification buttons below to test confirmation.
                          </p>
                        </>
                      ) : (
                        <>
                          <p className="text-sm font-semibold text-coffee-800 dark:text-cream">
                            Payment request sent to {transaction.upiVpa}
                          </p>
                          <p className="text-xs text-coffee-500 dark:text-cream-300/80">
                            Open your UPI app and authorize ₹{order.totalAmountInr} using your UPI PIN inside the app.
                          </p>
                        </>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* OPTION C: Dynamic UPI QR Code */}
              {activeTab === "UPI_QR" && (
                <div className="space-y-4 text-center">
                  <div>
                    <h4 className="font-serif text-lg font-bold text-coffee-800 dark:text-cream">
                      Scan &amp; Pay with Any UPI App
                    </h4>
                    <p className="text-xs text-coffee-600 dark:text-cream-300/80 mt-0.5">
                      Transaction-specific dynamic QR code for exact amount ₹{order.totalAmountInr}
                    </p>
                  </div>

                  {!transaction ? (
                    <button
                      type="button"
                      disabled={creating}
                      onClick={() => initiatePayment("UPI_QR")}
                      className="w-full py-3.5 rounded-2xl bg-coffee-700 hover:bg-coffee-800 text-cream font-semibold text-sm flex items-center justify-center gap-2 shadow-soft transition disabled:opacity-60"
                    >
                      {creating ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <QrCode className="w-4 h-4" />
                      )}
                      Generate Dynamic UPI QR (₹{order.totalAmountInr})
                    </button>
                  ) : (
                    <div className="space-y-4">
                      <div className="p-5 rounded-3xl bg-white dark:bg-coffee-800/80 border border-coffee-200 dark:border-coffee-700 inline-flex flex-col items-center gap-3 mx-auto">
                        {transaction.qrImageUrl && (
                          <img
                            src={transaction.qrImageUrl}
                            alt="Dynamic UPI Payment QR Code"
                            className="w-52 h-52 rounded-2xl border border-coffee-100"
                          />
                        )}
                        <div className="flex items-center gap-2 text-xs">
                          <span
                            className={`px-2.5 py-1 rounded-full font-semibold ${
                              paymentStatus === "FAILED"
                                ? "bg-red-100 text-red-700"
                                : "bg-amber-100 text-amber-800"
                            }`}
                          >
                            Status: {paymentStatus === "PENDING" ? "Pending Scan" : paymentStatus}
                          </span>
                          <span className="text-coffee-500 dark:text-cream-300 font-mono">
                            Expires {formatTimer(qrCountdown)}
                          </span>
                        </div>
                      </div>

                      {/* Merchant Receiving Account Details for UPI Scan */}
                      <div className="p-4 rounded-2xl bg-white dark:bg-coffee-800/70 border border-coffee-200 dark:border-coffee-700 text-left space-y-2.5 text-xs">
                        <div className="flex items-center justify-between border-b border-coffee-100 dark:border-coffee-700 pb-2">
                          <span className="font-bold text-coffee-800 dark:text-cream flex items-center gap-1.5">
                            <Building2 className="w-4 h-4 text-caramel-600" />
                            Receiving UPI Account Details
                          </span>
                          <span className="font-bold text-caramel-700 dark:text-caramel-300">
                            ₹{order.totalAmountInr}
                          </span>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <div>
                            <span className="text-[11px] text-coffee-500 dark:text-cream-300/70 block">
                              Beneficiary / Café Name
                            </span>
                            <span className="font-semibold text-coffee-800 dark:text-cream">
                              {checkoutConfig?.accountHolderName || checkoutConfig?.merchantName || "Brew & Bliss Café"}
                            </span>
                          </div>
                          <div>
                            <span className="text-[11px] text-coffee-500 dark:text-cream-300/70 block">
                              Settlement Bank
                            </span>
                            <span className="font-semibold text-coffee-800 dark:text-cream">
                              {checkoutConfig?.bankName || "HDFC Bank (Merchant Settlement)"}
                            </span>
                          </div>
                        </div>
                        <div className="flex items-center justify-between gap-2 pt-1 bg-coffee-50 dark:bg-coffee-900/70 px-3 py-2 rounded-xl border border-coffee-200/70 dark:border-coffee-700">
                          <div className="min-w-0">
                            <span className="text-[10px] uppercase tracking-wider text-coffee-500 block">
                              Merchant UPI ID (VPA)
                            </span>
                            <span className="font-mono font-bold text-coffee-800 dark:text-caramel-300 truncate block">
                              {checkoutConfig?.merchantVpa || "brewandbliss@razorpay"}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              const vpa = checkoutConfig?.merchantVpa || "brewandbliss@razorpay";
                              navigator.clipboard?.writeText(vpa);
                              setCopiedVpa(true);
                              setTimeout(() => setCopiedVpa(false), 2000);
                            }}
                            className="px-2.5 py-1.5 rounded-lg bg-coffee-700 text-cream text-[11px] font-semibold inline-flex items-center gap-1 shrink-0"
                          >
                            {copiedVpa ? (
                              <>
                                <Check className="w-3.5 h-3.5" /> Copied
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5" /> Copy UPI ID
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Sandbox Verification Helper (Strictly hidden in live production) */}
              {transaction && checkoutConfig?.isSandbox && paymentStatus === "PENDING" && (
                <div className="p-4 rounded-2xl bg-caramel-50 dark:bg-coffee-800 border border-caramel-300/60 dark:border-caramel/40 space-y-2.5">
                  <div className="flex items-center gap-2 text-xs font-bold text-coffee-800 dark:text-caramel-300">
                    <ShieldCheck className="w-4 h-4" />
                    Sandbox Testing Mode (Cryptographic Signature Verification)
                  </div>
                  <p className="text-[11px] text-coffee-600 dark:text-cream-200/80">
                    Simulates Razorpay test callback with real HMAC-SHA256 signature verification on the server.
                  </p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={verifying}
                      onClick={() => handleSandboxVerify("SUCCESS")}
                      className="flex-1 py-2.5 px-3 rounded-xl bg-sage-600 hover:bg-sage-700 text-white text-xs font-semibold transition disabled:opacity-50"
                    >
                      {verifying ? "Verifying..." : "Verify Test Payment (Success)"}
                    </button>
                    <button
                      type="button"
                      disabled={verifying}
                      onClick={() => handleSandboxVerify("FAILED")}
                      className="py-2.5 px-3 rounded-xl bg-red-600/10 hover:bg-red-600/20 text-red-700 dark:text-red-300 text-xs font-semibold transition"
                    >
                      Simulate Failure
                    </button>
                  </div>
                </div>
              )}
            </>
          )}

          <div className="pt-2 flex items-center justify-center gap-2 text-[11px] text-coffee-500 dark:text-cream-300/70">
            <ShieldCheck className="w-3.5 h-3.5 text-sage-600" />
            <span>256-bit TLS · Server-verified signatures · Zero PIN storage</span>
          </div>
        </div>
      </div>
    </div>
  );
}
