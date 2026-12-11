"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Check,
  Gift,
  MapPin,
  Minus,
  Plus,
  ShieldCheck,
  Sparkles,
  Tag,
  Trash2,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import { UpiPaymentModal } from "@/components/UpiPaymentModal";
import {
  BASE_DELIVERY_FEE_INR,
  FREE_DELIVERY_THRESHOLD_INR,
  GST_RATE,
} from "@/lib/pricing";
import type { OrderDTO } from "@/lib/types";

export default function CheckoutPage() {
  const router = useRouter();
  const {
    user,
    cart,
    cartSubtotalInr,
    orderType,
    setOrderType,
    dineInTableNumber,
    setDineInTableNumber,
    updateCartQty,
    removeFromCart,
    clearCart,
    notify,
  } = useApp();

  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [pickupTime, setPickupTime] = useState("ASAP (15 mins)");
  const [cookingInstructions, setCookingInstructions] = useState("");

  const [address, setAddress] = useState({
    line1: "",
    line2: "",
    landmark: "",
    city: "Bhatapara",
    pincode: "493118",
  });

  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string;
    discountInr: number;
  } | null>(null);
  const [useLoyaltyPoints, setUseLoyaltyPoints] = useState(false);

  const [placingOrder, setPlacingOrder] = useState(false);
  const [createdOrder, setCreatedOrder] = useState<OrderDTO | null>(null);

  useEffect(() => {
    if (user) {
      setCustomerName((prev) => prev || user.name);
      setCustomerEmail((prev) => prev || user.email);
      setCustomerPhone((prev) => prev || user.phone || "");
      const defAddr = user.addresses?.find((a) => a.isDefault) || user.addresses?.[0];
      if (defAddr && !address.line1) {
        setAddress({
          line1: defAddr.line1,
          line2: defAddr.line2 || "",
          landmark: defAddr.landmark || "",
          city: defAddr.city,
          pincode: defAddr.pincode,
        });
      }
    }
  }, [user, address.line1]);

  const maxLoyaltyRedeemable = Math.min(
    user?.loyaltyPoints ?? 0,
    Math.floor(cartSubtotalInr * 0.2)
  );
  const loyaltyDiscount = useLoyaltyPoints ? maxLoyaltyRedeemable : 0;
  const couponDiscount = appliedCoupon?.discountInr ?? 0;
  const totalDiscount = Math.min(cartSubtotalInr, couponDiscount + loyaltyDiscount);
  const taxable = Math.max(0, cartSubtotalInr - totalDiscount);
  const taxInr = Math.round(taxable * GST_RATE);
  const deliveryFeeInr =
    orderType === "HOME_DELIVERY" &&
    cartSubtotalInr > 0 &&
    cartSubtotalInr < FREE_DELIVERY_THRESHOLD_INR
      ? BASE_DELIVERY_FEE_INR
      : 0;
  const finalTotalInr = taxable + taxInr + deliveryFeeInr;

  const handleApplyCoupon = async () => {
    if (!couponInput.trim()) return;
    const res = await fetch("/api/coupons/validate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        code: couponInput.trim(),
        subtotalInr: cartSubtotalInr,
      }),
    });
    const data = await res.json();
    if (!res.ok || !data.valid) {
      notify(data.error || "Coupon not applicable.", "error");
      return;
    }
    setAppliedCoupon({
      code: data.coupon.code,
      discountInr: data.discountInr,
    });
    notify(`Coupon ${data.coupon.code} applied! Saved ₹${data.discountInr}.`);
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cart.length) return;
    setPlacingOrder(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName,
          customerPhone,
          customerEmail,
          orderType,
          tableNumber: orderType === "DINE_IN" ? dineInTableNumber : null,
          pickupTime: orderType === "TAKEAWAY" ? pickupTime : null,
          deliveryAddress: orderType === "HOME_DELIVERY" ? address : null,
          cookingInstructions: cookingInstructions || null,
          couponCode: appliedCoupon?.code || null,
          requestedLoyaltyPoints: useLoyaltyPoints ? maxLoyaltyRedeemable : 0,
          items: cart.map((c) => ({
            menuItemId: c.menuItemId,
            quantity: c.quantity,
            customizations: c.customizations,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify(data.error || "Unable to create order.", "error");
        return;
      }
      setCreatedOrder(data.order);
    } finally {
      setPlacingOrder(false);
    }
  };

  if (cart.length === 0 && !createdOrder) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="font-serif text-3xl font-bold text-coffee-800 dark:text-cream">
          Your Cart is Empty
        </h1>
        <p className="text-sm text-coffee-600 dark:text-cream-200">
          Add coffee, pastries, or café plates from our menu before checking out.
        </p>
        <Link
          href="/menu"
          className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-coffee-700 text-cream font-semibold text-sm"
        >
          Browse Menu
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <Link
            href="/menu"
            className="text-xs font-semibold text-caramel-600 dark:text-caramel-300 inline-flex items-center gap-1 hover:underline"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Menu
          </Link>
          <h1 className="font-serif text-3xl sm:text-4xl font-bold text-coffee-800 dark:text-cream mt-1">
            Order Checkout &amp; UPI Payment
          </h1>
        </div>
      </div>

      <form
        onSubmit={handlePlaceOrder}
        className="grid grid-cols-1 lg:grid-cols-12 gap-8"
      >
        {/* Left: Ordering Option, Customer Details, Delivery/Dine-in */}
        <div className="lg:col-span-7 space-y-6">
          {/* Ordering Option */}
          <div className="p-6 rounded-3xl bg-white dark:bg-coffee-900 border border-coffee-200/70 dark:border-coffee-800 shadow-card space-y-4">
            <h2 className="font-serif text-xl font-bold text-coffee-800 dark:text-cream">
              1. Ordering Preference
            </h2>
            <div className="grid grid-cols-3 gap-3">
              {(
                [
                  { id: "DINE_IN", title: "Dine-In", sub: "Served at table" },
                  { id: "TAKEAWAY", title: "Takeaway", sub: "Skip the queue" },
                  { id: "HOME_DELIVERY", title: "Home Delivery", sub: "30-min doorstep" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setOrderType(opt.id)}
                  className={`p-3.5 rounded-2xl border text-left transition ${
                    orderType === opt.id
                      ? "border-coffee-700 bg-coffee-700/10 dark:border-caramel dark:bg-caramel/15"
                      : "border-coffee-200 dark:border-coffee-700"
                  }`}
                >
                  <p className="font-bold text-xs sm:text-sm text-coffee-800 dark:text-cream">
                    {opt.title}
                  </p>
                  <p className="text-[11px] text-coffee-500 dark:text-cream-300/75">
                    {opt.sub}
                  </p>
                </button>
              ))}
            </div>

            {orderType === "DINE_IN" && (
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Table Number (e.g., W1, I2, O1)
                </label>
                <input
                  type="text"
                  required
                  value={dineInTableNumber}
                  onChange={(e) => setDineInTableNumber(e.target.value)}
                  placeholder="Enter table code from your table tent or reservation"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-coffee-50 dark:bg-coffee-800 border border-coffee-200 dark:border-coffee-700 text-sm"
                />
              </div>
            )}

            {orderType === "TAKEAWAY" && (
              <div>
                <label className="block text-xs font-semibold mb-1">Pickup Time</label>
                <select
                  value={pickupTime}
                  onChange={(e) => setPickupTime(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-coffee-50 dark:bg-coffee-800 border border-coffee-200 dark:border-coffee-700 text-sm"
                >
                  <option>ASAP (15 mins)</option>
                  <option>In 30 mins</option>
                  <option>In 45 mins</option>
                  <option>In 1 hour</option>
                </select>
              </div>
            )}

            {orderType === "HOME_DELIVERY" && (
              <div className="space-y-3 pt-1">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-coffee-700 dark:text-caramel-300">
                  <MapPin className="w-4 h-4" /> Delivery Address
                </div>
                <input
                  type="text"
                  required
                  value={address.line1}
                  onChange={(e) =>
                    setAddress((a) => ({ ...a, line1: e.target.value }))
                  }
                  placeholder="House / Flat No., Building, Street"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-coffee-50 dark:bg-coffee-800 border border-coffee-200 dark:border-coffee-700 text-sm"
                />
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    type="text"
                    value={address.landmark}
                    onChange={(e) =>
                      setAddress((a) => ({ ...a, landmark: e.target.value }))
                    }
                    placeholder="Landmark (Optional)"
                    className="px-3.5 py-2.5 rounded-xl bg-coffee-50 dark:bg-coffee-800 border border-coffee-200 dark:border-coffee-700 text-sm"
                  />
                  <input
                    type="text"
                    required
                    value={address.city}
                    onChange={(e) =>
                      setAddress((a) => ({ ...a, city: e.target.value }))
                    }
                    placeholder="City"
                    className="px-3.5 py-2.5 rounded-xl bg-coffee-50 dark:bg-coffee-800 border border-coffee-200 dark:border-coffee-700 text-sm"
                  />
                  <input
                    type="text"
                    required
                    value={address.pincode}
                    onChange={(e) =>
                      setAddress((a) => ({ ...a, pincode: e.target.value }))
                    }
                    placeholder="Pincode"
                    className="px-3.5 py-2.5 rounded-xl bg-coffee-50 dark:bg-coffee-800 border border-coffee-200 dark:border-coffee-700 text-sm"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Customer Details */}
          <div className="p-6 rounded-3xl bg-white dark:bg-coffee-900 border border-coffee-200/70 dark:border-coffee-800 shadow-card space-y-4">
            <h2 className="font-serif text-xl font-bold text-coffee-800 dark:text-cream">
              2. Customer Details &amp; Kitchen Notes
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Aarav Sharma"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-coffee-50 dark:bg-coffee-800 border border-coffee-200 dark:border-coffee-700 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Mobile Number</label>
                <input
                  type="tel"
                  required
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-coffee-50 dark:bg-coffee-800 border border-coffee-200 dark:border-coffee-700 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Email</label>
                <input
                  type="email"
                  required
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder="aarav@example.com"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-coffee-50 dark:bg-coffee-800 border border-coffee-200 dark:border-coffee-700 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">
                Cooking Instructions (Optional)
              </label>
              <textarea
                rows={2}
                value={cookingInstructions}
                onChange={(e) => setCookingInstructions(e.target.value)}
                placeholder="Less ice in cold coffee, extra napkins, no cutlery..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-coffee-50 dark:bg-coffee-800 border border-coffee-200 dark:border-coffee-700 text-sm"
              />
            </div>
          </div>
        </div>

        {/* Right: Order Summary, Coupons, Loyalty, Pay Now */}
        <div className="lg:col-span-5 space-y-5">
          <div className="p-6 rounded-3xl bg-white dark:bg-coffee-900 border border-coffee-200/70 dark:border-coffee-800 shadow-soft space-y-5">
            <h2 className="font-serif text-xl font-bold text-coffee-800 dark:text-cream">
              Order Summary
            </h2>

            <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
              {cart.map((item) => {
                const unitPrice = item.unitPriceInr + item.customizationExtraInr;
                return (
                  <div
                    key={item.cartKey}
                    className="flex items-center justify-between gap-3 py-2 border-b border-coffee-100 dark:border-coffee-800"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-coffee-800 dark:text-cream truncate">
                        {item.name}
                      </p>
                      {item.customizations.length > 0 && (
                        <p className="text-[11px] text-coffee-500 truncate">
                          {item.customizations
                            .flatMap((g) => g.selectedOptions.map((o) => o.label))
                            .join(", ")}
                        </p>
                      )}
                      <p className="text-xs text-caramel-600 font-semibold">
                        ₹{unitPrice} × {item.quantity}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => updateCartQty(item.cartKey, -1)}
                        className="p-1 rounded-lg bg-coffee-100 dark:bg-coffee-800"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="text-xs font-bold w-5 text-center">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateCartQty(item.cartKey, 1)}
                        className="p-1 rounded-lg bg-coffee-100 dark:bg-coffee-800"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.cartKey)}
                        className="p-1 text-coffee-400 hover:text-red-500 ml-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Coupon Input */}
            <div className="space-y-2">
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Tag className="w-4 h-4 text-caramel-600 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                    placeholder="Coupon (BLISS20, FIRST50)"
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-coffee-50 dark:bg-coffee-800 border border-coffee-200 dark:border-coffee-700 text-xs font-mono uppercase"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleApplyCoupon}
                  className="px-4 py-2.5 rounded-xl bg-coffee-700 text-cream text-xs font-semibold hover:bg-coffee-800 transition"
                >
                  Apply
                </button>
              </div>
              {appliedCoupon && (
                <div className="flex items-center justify-between text-xs text-sage-700 dark:text-sage-300 bg-sage-50 dark:bg-sage-900/30 px-3 py-2 rounded-xl">
                  <span className="flex items-center gap-1.5 font-semibold">
                    <Check className="w-3.5 h-3.5" /> {appliedCoupon.code} applied (-₹
                    {appliedCoupon.discountInr})
                  </span>
                  <button
                    type="button"
                    onClick={() => setAppliedCoupon(null)}
                    className="underline"
                  >
                    Remove
                  </button>
                </div>
              )}
            </div>

            {/* Loyalty Points */}
            {user && maxLoyaltyRedeemable > 0 && (
              <label className="flex items-center justify-between p-3 rounded-2xl bg-caramel-50 dark:bg-coffee-800 border border-caramel-200 dark:border-coffee-700 cursor-pointer">
                <div className="flex items-center gap-2 text-xs">
                  <Gift className="w-4 h-4 text-caramel-600" />
                  <span>
                    Redeem <strong>{maxLoyaltyRedeemable}</strong> Loyalty Points (-₹
                    {maxLoyaltyRedeemable})
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={useLoyaltyPoints}
                  onChange={(e) => setUseLoyaltyPoints(e.target.checked)}
                  className="w-4 h-4 accent-coffee-700"
                />
              </label>
            )}

            {/* Price Breakdown */}
            <div className="space-y-2 text-sm pt-2 border-t border-coffee-200/70 dark:border-coffee-800">
              <div className="flex justify-between text-coffee-600 dark:text-cream-300">
                <span>Item Subtotal</span>
                <span>₹{cartSubtotalInr}</span>
              </div>
              {totalDiscount > 0 && (
                <div className="flex justify-between text-sage-600 dark:text-sage-300 font-medium">
                  <span>Discounts &amp; Loyalty</span>
                  <span>-₹{totalDiscount}</span>
                </div>
              )}
              <div className="flex justify-between text-coffee-600 dark:text-cream-300">
                <span>GST (2.5% CGST + 2.5% SGST)</span>
                <span>₹{taxInr}</span>
              </div>
              {orderType === "HOME_DELIVERY" && (
                <div className="flex justify-between text-coffee-600 dark:text-cream-300">
                  <span>Delivery Charges</span>
                  <span>{deliveryFeeInr === 0 ? "FREE" : `₹${deliveryFeeInr}`}</span>
                </div>
              )}
              <div className="flex justify-between font-bold text-lg text-coffee-800 dark:text-cream pt-2 border-t border-coffee-200 dark:border-coffee-700">
                <span>Total Payable</span>
                <span>₹{finalTotalInr}</span>
              </div>
            </div>

            <button
              type="submit"
              disabled={placingOrder}
              className="w-full py-4 rounded-2xl bg-coffee-700 hover:bg-coffee-800 text-cream font-bold text-sm shadow-soft flex items-center justify-center gap-2 transition disabled:opacity-60"
            >
              <Sparkles className="w-4 h-4 text-caramel-300" />
              {placingOrder ? "Creating Secure Order..." : `Pay Now · ₹${finalTotalInr} via UPI`}
            </button>

            <div className="flex items-center justify-center gap-2 text-[11px] text-coffee-500 dark:text-cream-300/70">
              <ShieldCheck className="w-3.5 h-3.5 text-sage-600" />
              <span>Supports GPay, PhonePe, Paytm, BHIM, UPI ID &amp; QR</span>
            </div>
          </div>
        </div>
      </form>

      {/* UPI Payment Modal */}
      {createdOrder && (
        <UpiPaymentModal
          order={createdOrder}
          onClose={() => setCreatedOrder(null)}
          onSuccess={(orderCode) => {
            clearCart();
            setCreatedOrder(null);
            router.push(`/orders/${orderCode}`);
          }}
        />
      )}
    </div>
  );
}
