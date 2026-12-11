import { describe, expect, it } from "vitest";
import {
  BASE_DELIVERY_FEE_INR,
  calculateCouponDiscount,
  calculateOrderTotals,
} from "../src/lib/pricing";
import { SEED_COUPONS, SEED_MENU_ITEMS } from "../src/lib/menu-data";

describe("Server-Side Order Pricing, Coupons, GST & Delivery Rules", () => {
  const cappuccino = SEED_MENU_ITEMS.find((i) => i.id === "item-cappuccino")!;
  const cheesecake = SEED_MENU_ITEMS.find((i) => i.id === "item-cheesecake")!;

  it("computes subtotal including verified menu customization deltas", () => {
    const result = calculateOrderTotals({
      orderType: "DINE_IN",
      items: [
        {
          menuItem: cappuccino, // ₹199
          quantity: 2,
          customizations: [
            {
              groupName: "Cup Size",
              selectedOptions: [{ label: "Large (350ml)", priceDeltaInr: 45 }],
            },
            {
              groupName: "Milk Preference",
              selectedOptions: [{ label: "Oat Milk", priceDeltaInr: 50 }],
            },
          ],
        },
      ],
    });

    // (199 + 45 + 50) * 2 = 588
    expect(result.subtotalInr).toBe(588);
    expect(result.taxInr).toBe(Math.round(588 * 0.05));
    expect(result.deliveryFeeInr).toBe(0);
    expect(result.totalAmountInr).toBe(588 + result.taxInr);
  });

  it("charges ₹40 delivery fee below ₹499 and waives it at ₹499+", () => {
    const underThreshold = calculateOrderTotals({
      orderType: "HOME_DELIVERY",
      items: [{ menuItem: cappuccino, quantity: 1 }], // ₹199
    });
    expect(underThreshold.deliveryFeeInr).toBe(BASE_DELIVERY_FEE_INR);

    const overThreshold = calculateOrderTotals({
      orderType: "HOME_DELIVERY",
      items: [
        { menuItem: cappuccino, quantity: 2 },
        { menuItem: cheesecake, quantity: 1 },
      ], // 199*2 + 289 = 687
    });
    expect(overThreshold.deliveryFeeInr).toBe(0);
  });

  it("enforces coupon minimum order and max discount caps", () => {
    const bliss20 = SEED_COUPONS.find((c) => c.code === "BLISS20")!;
    const lowSubtotal = calculateCouponDiscount(bliss20, 250);
    expect(lowSubtotal.valid).toBe(false);

    const highSubtotal = calculateCouponDiscount(bliss20, 1200);
    expect(highSubtotal.valid).toBe(true);
    expect(highSubtotal.discountInr).toBe(150); // capped at maxDiscountInr=150
  });

  it("caps loyalty points redemption at 20% of subtotal", () => {
    const result = calculateOrderTotals({
      orderType: "TAKEAWAY",
      items: [{ menuItem: cappuccino, quantity: 1 }], // ₹199 -> max 20% = 39
      requestedLoyaltyPoints: 200,
      availableLoyaltyPoints: 500,
    });
    expect(result.loyaltyDiscountInr).toBe(39);
  });
});
