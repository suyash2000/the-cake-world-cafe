"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  CheckCircle2,
  ChefHat,
  Clock,
  Printer,
  RotateCcw,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import { SEED_MENU_ITEMS } from "@/lib/menu-data";
import type { OrderDTO, OrderStatus } from "@/lib/types";

const TRACKING_STEPS: { status: OrderStatus; label: string }[] = [
  { status: "PENDING", label: "Pending" },
  { status: "CONFIRMED", label: "Confirmed" },
  { status: "PREPARING", label: "Preparing" },
  { status: "READY", label: "Ready" },
  { status: "COMPLETED", label: "Completed" },
];

export default function OrderTrackingPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { addToCart, notify } = useApp();
  const [order, setOrder] = useState<OrderDTO | null>(null);
  const [loading, setLoading] = useState(true);

  const loadOrder = useCallback(async () => {
    if (!params.id) return;
    try {
      const res = await fetch(`/api/orders/${params.id}`, { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setOrder(data.order);
      }
    } finally {
      setLoading(false);
    }
  }, [params.id]);

  useEffect(() => {
    loadOrder();
    const timer = setInterval(loadOrder, 6000);
    return () => clearInterval(timer);
  }, [loadOrder]);

  const handleReorder = () => {
    if (!order) return;
    for (const item of order.items) {
      const catalogItem = SEED_MENU_ITEMS.find((m) => m.id === item.menuItemId);
      if (catalogItem) {
        addToCart(catalogItem, item.quantity, item.customizations ?? []);
      }
    }
    notify("Added items from this order to your cart!");
    router.push("/checkout");
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center text-sm text-coffee-500">
        Loading order status &amp; digital invoice...
      </div>
    );
  }

  if (!order) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="font-serif text-3xl font-bold">Order Not Found</h1>
        <Link
          href="/menu"
          className="inline-block px-5 py-2.5 rounded-xl bg-coffee-700 text-cream text-sm font-semibold"
        >
          Back to Menu
        </Link>
      </div>
    );
  }

  const currentIdx = TRACKING_STEPS.findIndex((s) => s.status === order.status);
  const paidTxn = order.transactions?.find((t) => t.status === "PAID") ?? order.transactions?.[0];

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      {/* Live Status Header */}
      <div className="p-6 sm:p-8 rounded-3xl bg-white dark:bg-coffee-900 border border-coffee-200/70 dark:border-coffee-800 shadow-card space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-caramel-600 dark:text-caramel-300">
              Real-Time Order Tracker
            </span>
            <h1 className="font-serif text-3xl font-bold text-coffee-800 dark:text-cream mt-1">
              Order {order.orderCode}
            </h1>
            <p className="text-xs text-coffee-500 dark:text-cream-300/75 mt-1">
              Placed on {new Date(order.createdAt).toLocaleString("en-IN")} ·{" "}
              {order.orderType.replace("_", " ")}
            </p>
          </div>

          <div className="flex flex-wrap gap-2 no-print">
            <button
              type="button"
              onClick={() => window.print()}
              className="px-4 py-2.5 rounded-xl border border-coffee-300 dark:border-coffee-600 text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-coffee-50 dark:hover:bg-coffee-800 transition"
            >
              <Printer className="w-4 h-4" />
              Download / Print Invoice
            </button>
            <button
              type="button"
              onClick={handleReorder}
              className="px-4 py-2.5 rounded-xl bg-coffee-700 text-cream text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-coffee-800 transition"
            >
              <RotateCcw className="w-4 h-4" />
              Reorder
            </button>
          </div>
        </div>

        {/* Stepper */}
        {order.status === "CANCELLED" ? (
          <div className="p-4 rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-200 text-sm font-semibold">
            This order was cancelled.
          </div>
        ) : (
          <div className="grid grid-cols-5 gap-2">
            {TRACKING_STEPS.map((step, idx) => {
              const reached = currentIdx >= idx;
              return (
                <div key={step.status} className="text-center space-y-2">
                  <div
                    className={`h-2 rounded-full transition-colors ${
                      reached
                        ? "bg-sage-600"
                        : "bg-coffee-100 dark:bg-coffee-800"
                    }`}
                  />
                  <div className="flex flex-col items-center gap-1">
                    {reached ? (
                      <CheckCircle2 className="w-4 h-4 text-sage-600" />
                    ) : idx === currentIdx + 1 ? (
                      <ChefHat className="w-4 h-4 text-caramel-500 animate-pulse" />
                    ) : (
                      <Clock className="w-4 h-4 text-coffee-300" />
                    )}
                    <span
                      className={`text-[11px] font-semibold ${
                        reached
                          ? "text-coffee-800 dark:text-cream"
                          : "text-coffee-400"
                      }`}
                    >
                      {step.label}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Digital Invoice / Receipt */}
      <div className="p-6 sm:p-8 rounded-3xl bg-white dark:bg-coffee-900 border border-coffee-200/70 dark:border-coffee-800 shadow-card space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-coffee-200/70 dark:border-coffee-800 pb-5">
          <div>
            <h2 className="font-serif text-2xl font-bold text-coffee-800 dark:text-cream">
              Tax Invoice · The Cake World &amp; Cafe
            </h2>
            <p className="text-xs text-coffee-500">
              Gandhi Mandir Ward, Beside Vishal Mart, Sadar Bazaar, Bhatapara, Chhattisgarh 493118
            </p>
          </div>
          <div className="text-right text-xs space-y-1">
            <p className="font-semibold text-coffee-800 dark:text-cream">
              Billed To: {order.customerName}
            </p>
            <p className="text-coffee-500">{order.customerPhone}</p>
            <p className="text-coffee-500">{order.customerEmail}</p>
          </div>
        </div>

        {/* Items Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs uppercase text-coffee-500 border-b border-coffee-200 dark:border-coffee-800">
                <th className="pb-2">Item</th>
                <th className="pb-2 text-center">Qty</th>
                <th className="pb-2 text-right">Rate</th>
                <th className="pb-2 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-coffee-100 dark:divide-coffee-800">
              {order.items.map((item) => (
                <tr key={item.id}>
                  <td className="py-3 font-medium text-coffee-800 dark:text-cream">
                    {item.name}
                    {item.customizationExtra > 0 && (
                      <span className="block text-[11px] text-coffee-500">
                        +₹{item.customizationExtra} customizations
                      </span>
                    )}
                  </td>
                  <td className="py-3 text-center">{item.quantity}</td>
                  <td className="py-3 text-right">
                    ₹{item.unitPriceInr + item.customizationExtra}
                  </td>
                  <td className="py-3 text-right font-semibold">
                    ₹{item.lineTotalInr}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Totals & Payment Proof */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-4 border-t border-coffee-200/70 dark:border-coffee-800">
          <div className="p-4 rounded-2xl bg-coffee-50/70 dark:bg-coffee-800/60 space-y-1.5 text-xs">
            <div className="flex items-center gap-1.5 font-bold text-coffee-800 dark:text-cream">
              <ShieldCheck className="w-4 h-4 text-sage-600" />
              Payment Verification Status: {order.paymentStatus}
            </div>
            {paidTxn && (
              <>
                <p>Method: {paidTxn.method.replace("_", " ")}</p>
                <p className="font-mono">Gateway Order: {paidTxn.gatewayOrderId}</p>
                {paidTxn.gatewayPaymentId && (
                  <p className="font-mono">Payment Ref: {paidTxn.gatewayPaymentId}</p>
                )}
              </>
            )}
            {order.loyaltyPointsEarned > 0 && order.paymentStatus === "PAID" && (
              <p className="text-caramel-700 dark:text-caramel-300 font-semibold flex items-center gap-1 pt-1">
                <Sparkles className="w-3.5 h-3.5" />
                +{order.loyaltyPointsEarned} Loyalty Points Earned!
              </p>
            )}
          </div>

          <div className="space-y-1.5 text-sm">
            <div className="flex justify-between text-coffee-600 dark:text-cream-300">
              <span>Subtotal</span>
              <span>₹{order.subtotalInr}</span>
            </div>
            {order.discountInr > 0 && (
              <div className="flex justify-between text-sage-600">
                <span>Discount</span>
                <span>-₹{order.discountInr}</span>
              </div>
            )}
            <div className="flex justify-between text-coffee-600 dark:text-cream-300">
              <span>GST (5%)</span>
              <span>₹{order.taxInr}</span>
            </div>
            {order.deliveryFeeInr > 0 && (
              <div className="flex justify-between text-coffee-600 dark:text-cream-300">
                <span>Delivery</span>
                <span>₹{order.deliveryFeeInr}</span>
              </div>
            )}
            <div className="flex justify-between font-bold text-lg text-coffee-800 dark:text-cream pt-2 border-t border-coffee-200 dark:border-coffee-700">
              <span>Grand Total</span>
              <span>₹{order.totalAmountInr}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
