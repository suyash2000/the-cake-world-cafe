"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  Minus,
  Plus,
  ShoppingBag,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import {
  BASE_DELIVERY_FEE_INR,
  FREE_DELIVERY_THRESHOLD_INR,
  GST_RATE,
} from "@/lib/pricing";

export function CartDrawer() {
  const {
    cart,
    cartCount,
    cartSubtotalInr,
    orderType,
    setOrderType,
    isCartOpen,
    setIsCartOpen,
    updateCartQty,
    removeFromCart,
  } = useApp();

  const estimatedTax = Math.round(cartSubtotalInr * GST_RATE);
  const deliveryFee =
    orderType === "HOME_DELIVERY" &&
    cartSubtotalInr > 0 &&
    cartSubtotalInr < FREE_DELIVERY_THRESHOLD_INR
      ? BASE_DELIVERY_FEE_INR
      : 0;
  const estimatedTotal = cartSubtotalInr + estimatedTax + deliveryFee;

  return (
    <AnimatePresence>
      {isCartOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsCartOpen(false)}
            className="fixed inset-0 z-50 bg-coffee-950/55 backdrop-blur-sm"
          />

          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", damping: 28, stiffness: 280 }}
            className="fixed top-0 right-0 bottom-0 z-50 w-full max-w-md bg-cream dark:bg-coffee-950 border-l border-coffee-200 dark:border-coffee-800 flex flex-col shadow-2xl"
          >
            {/* Header */}
            <div className="px-6 py-5 border-b border-coffee-200/70 dark:border-coffee-800 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <ShoppingBag className="w-5 h-5 text-caramel-600 dark:text-caramel-300" />
                <h2 className="font-serif text-xl font-bold text-coffee-800 dark:text-cream">
                  Your Order ({cartCount})
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setIsCartOpen(false)}
                aria-label="Close cart"
                className="p-2 rounded-xl hover:bg-coffee-100 dark:hover:bg-coffee-800 text-coffee-700 dark:text-cream"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Order Type Switch */}
            <div className="px-6 py-3 bg-coffee-50/70 dark:bg-coffee-900/50 border-b border-coffee-200/50 dark:border-coffee-800">
              <div className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-coffee-100/80 dark:bg-coffee-800/80">
                {(
                  [
                    { id: "DINE_IN", label: "Dine-In" },
                    { id: "TAKEAWAY", label: "Takeaway" },
                    { id: "HOME_DELIVERY", label: "Delivery" },
                  ] as const
                ).map((mode) => (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => setOrderType(mode.id)}
                    className={`py-2 rounded-xl text-xs font-semibold transition ${
                      orderType === mode.id
                        ? "bg-coffee-700 text-cream shadow-sm"
                        : "text-coffee-700 dark:text-cream-200 hover:bg-white/60 dark:hover:bg-coffee-700/60"
                    }`}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Cart Items */}
            <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
              {cart.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center py-12 space-y-4">
                  <div className="w-16 h-16 rounded-3xl bg-coffee-100 dark:bg-coffee-800 flex items-center justify-center">
                    <ShoppingBag className="w-8 h-8 text-caramel-600 dark:text-caramel-300" />
                  </div>
                  <div>
                    <p className="font-serif text-lg font-semibold text-coffee-800 dark:text-cream">
                      Your café bag is empty
                    </p>
                    <p className="text-sm text-coffee-500 dark:text-cream-300/70 mt-1">
                      Explore fresh Chikmagalur espresso, pastries, and gourmet plates.
                    </p>
                  </div>
                  <Link
                    href="/menu"
                    onClick={() => setIsCartOpen(false)}
                    className="px-5 py-2.5 rounded-xl bg-coffee-700 text-cream text-sm font-semibold hover:bg-coffee-800 transition"
                  >
                    Explore Menu
                  </Link>
                </div>
              ) : (
                cart.map((item) => {
                  const unitTotal = item.unitPriceInr + item.customizationExtraInr;
                  return (
                    <div
                      key={item.cartKey}
                      className="p-3.5 rounded-2xl bg-white dark:bg-coffee-900 border border-coffee-200/60 dark:border-coffee-800 flex gap-3.5 shadow-sm"
                    >
                      <img
                        src={item.imageUrl}
                        alt={item.name}
                        className="w-16 h-16 rounded-xl object-cover shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="font-semibold text-sm text-coffee-800 dark:text-cream truncate">
                            {item.name}
                          </h3>
                          <button
                            type="button"
                            onClick={() => removeFromCart(item.cartKey)}
                            aria-label={`Remove ${item.name}`}
                            className="text-coffee-400 hover:text-red-500 transition"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                        {item.customizations.length > 0 && (
                          <p className="text-[11px] text-coffee-500 dark:text-cream-300/70 mt-0.5 line-clamp-2">
                            {item.customizations
                              .flatMap((g) => g.selectedOptions.map((o) => o.label))
                              .join(" · ")}
                          </p>
                        )}
                        <div className="mt-2.5 flex items-center justify-between">
                          <span className="font-semibold text-sm text-coffee-800 dark:text-caramel-300">
                            ₹{unitTotal * item.quantity}
                          </span>
                          <div className="flex items-center gap-2 bg-coffee-50 dark:bg-coffee-800 rounded-xl px-2 py-1 border border-coffee-200/70 dark:border-coffee-700">
                            <button
                              type="button"
                              onClick={() => updateCartQty(item.cartKey, -1)}
                              className="p-0.5 text-coffee-700 dark:text-cream hover:text-caramel-600"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="text-xs font-bold min-w-[16px] text-center">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateCartQty(item.cartKey, 1)}
                              className="p-0.5 text-coffee-700 dark:text-cream hover:text-caramel-600"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Footer Totals */}
            {cart.length > 0 && (
              <div className="p-6 border-t border-coffee-200/70 dark:border-coffee-800 bg-white/80 dark:bg-coffee-900/90 space-y-3">
                {orderType === "HOME_DELIVERY" &&
                  cartSubtotalInr < FREE_DELIVERY_THRESHOLD_INR && (
                    <div className="flex items-center gap-2 text-xs text-sage-700 dark:text-sage-300 bg-sage-50 dark:bg-sage-900/30 px-3 py-2 rounded-xl">
                      <Sparkles className="w-3.5 h-3.5 shrink-0" />
                      Add ₹{FREE_DELIVERY_THRESHOLD_INR - cartSubtotalInr} more for FREE delivery!
                    </div>
                  )}

                <div className="space-y-1.5 text-sm">
                  <div className="flex justify-between text-coffee-600 dark:text-cream-300">
                    <span>Subtotal</span>
                    <span>₹{cartSubtotalInr}</span>
                  </div>
                  <div className="flex justify-between text-coffee-600 dark:text-cream-300">
                    <span>GST (5%)</span>
                    <span>₹{estimatedTax}</span>
                  </div>
                  {orderType === "HOME_DELIVERY" && (
                    <div className="flex justify-between text-coffee-600 dark:text-cream-300">
                      <span>Delivery Fee</span>
                      <span>{deliveryFee === 0 ? "FREE" : `₹${deliveryFee}`}</span>
                    </div>
                  )}
                  <div className="flex justify-between font-bold text-base text-coffee-800 dark:text-cream pt-1.5 border-t border-coffee-200/60 dark:border-coffee-700">
                    <span>Estimated Total</span>
                    <span>₹{estimatedTotal}</span>
                  </div>
                </div>

                <Link
                  href="/checkout"
                  onClick={() => setIsCartOpen(false)}
                  className="w-full py-3.5 px-5 rounded-2xl bg-coffee-700 hover:bg-coffee-800 text-cream font-semibold flex items-center justify-center gap-2 shadow-soft transition"
                >
                  Proceed to Checkout &amp; UPI
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
