import crypto from "crypto";
import type { CouponDTO, MenuItemDTO, OrderType, SelectedCustomization } from "./types";

export const GST_RATE = 0.05; // 5% GST (2.5% CGST + 2.5% SGST)
export const BASE_DELIVERY_FEE_INR = 40;
export const FREE_DELIVERY_THRESHOLD_INR = 499;
export const LOYALTY_POINT_VALUE_INR = 1; // 1 point = ₹1 discount (max 20% of subtotal)

export interface OrderCalculationItemInput {
  menuItem: MenuItemDTO;
  quantity: number;
  customizations?: SelectedCustomization[];
}

export interface OrderPricingBreakdown {
  subtotalInr: number;
  discountInr: number;
  loyaltyDiscountInr: number;
  taxInr: number;
  deliveryFeeInr: number;
  totalAmountInr: number;
  loyaltyPointsEarned: number;
  itemLines: {
    menuItemId: string;
    name: string;
    unitPriceInr: number;
    quantity: number;
    customizations: SelectedCustomization[];
    customizationExtra: number;
    lineTotalInr: number;
  }[];
}

export function computeCustomizationExtra(
  menuItem: MenuItemDTO,
  selected: SelectedCustomization[] = []
): number {
  let extra = 0;
  for (const groupSelection of selected) {
    const groupDef = menuItem.customizations.find(
      (g) => g.name.toLowerCase() === groupSelection.groupName.toLowerCase()
    );
    if (!groupDef) continue;
    for (const opt of groupSelection.selectedOptions) {
      const defOpt = groupDef.options.find(
        (o) => o.label.toLowerCase() === opt.label.toLowerCase()
      );
      if (defOpt) {
        extra += defOpt.priceDeltaInr;
      }
    }
  }
  return extra;
}

export function calculateCouponDiscount(
  coupon: CouponDTO | null | undefined,
  subtotalInr: number,
  userBirthday?: string | null
): { valid: boolean; discountInr: number; reason?: string } {
  if (!coupon) {
    return { valid: false, discountInr: 0, reason: "Invalid coupon code." };
  }
  if (!coupon.isActive) {
    return { valid: false, discountInr: 0, reason: "This coupon is no longer active." };
  }
  if (coupon.validUntil && new Date(coupon.validUntil) < new Date()) {
    return { valid: false, discountInr: 0, reason: "This coupon has expired." };
  }
  if (subtotalInr < coupon.minOrderInr) {
    return {
      valid: false,
      discountInr: 0,
      reason: `Minimum order of ₹${coupon.minOrderInr} required for ${coupon.code}.`,
    };
  }
  if (coupon.isBirthdayOnly) {
    if (!userBirthday) {
      return {
        valid: false,
        discountInr: 0,
        reason: "Add your birthday in your account profile to unlock birthday rewards.",
      };
    }
    const birthMonth = new Date(userBirthday).getMonth();
    const currentMonth = new Date().getMonth();
    if (birthMonth !== currentMonth) {
      return {
        valid: false,
        discountInr: 0,
        reason: "Birthday coupon is valid during your birthday month.",
      };
    }
  }

  let discount =
    coupon.discountType === "PERCENTAGE"
      ? Math.round((subtotalInr * coupon.discountValue) / 100)
      : coupon.discountValue;

  if (coupon.maxDiscountInr && discount > coupon.maxDiscountInr) {
    discount = coupon.maxDiscountInr;
  }

  discount = Math.min(discount, subtotalInr);
  return { valid: true, discountInr: discount };
}

/**
 * Authoritative server-side pricing computation.
 * Never trust client-submitted prices, tax, or totals.
 */
export function calculateOrderTotals(params: {
  items: OrderCalculationItemInput[];
  orderType: OrderType;
  coupon?: CouponDTO | null;
  userBirthday?: string | null;
  requestedLoyaltyPoints?: number;
  availableLoyaltyPoints?: number;
}): OrderPricingBreakdown {
  if (!params.items.length) {
    throw new Error("Order must contain at least one item.");
  }

  let subtotalInr = 0;
  const itemLines = params.items.map((entry) => {
    const qty = Math.max(1, Math.min(50, Math.floor(entry.quantity)));
    const customizations = entry.customizations ?? [];
    const extra = computeCustomizationExtra(entry.menuItem, customizations);
    const unitWithExtra = entry.menuItem.priceInr + extra;
    const lineTotalInr = unitWithExtra * qty;
    subtotalInr += lineTotalInr;

    return {
      menuItemId: entry.menuItem.id,
      name: entry.menuItem.name,
      unitPriceInr: entry.menuItem.priceInr,
      quantity: qty,
      customizations,
      customizationExtra: extra,
      lineTotalInr,
    };
  });

  let discountInr = 0;
  if (params.coupon) {
    const couponCheck = calculateCouponDiscount(
      params.coupon,
      subtotalInr,
      params.userBirthday
    );
    if (couponCheck.valid) {
      discountInr = couponCheck.discountInr;
    }
  }

  const maxLoyaltyAllowed = Math.floor(subtotalInr * 0.2);
  const usablePoints = Math.min(
    Math.max(0, Math.floor(params.requestedLoyaltyPoints ?? 0)),
    Math.max(0, params.availableLoyaltyPoints ?? 0),
    maxLoyaltyAllowed,
    Math.max(0, subtotalInr - discountInr)
  );
  const loyaltyDiscountInr = usablePoints * LOYALTY_POINT_VALUE_INR;

  const totalDiscount = discountInr + loyaltyDiscountInr;
  const taxableAmount = Math.max(0, subtotalInr - totalDiscount);
  const taxInr = Math.round(taxableAmount * GST_RATE);

  const deliveryFeeInr =
    params.orderType === "HOME_DELIVERY" && subtotalInr < FREE_DELIVERY_THRESHOLD_INR
      ? BASE_DELIVERY_FEE_INR
      : 0;

  const totalAmountInr = Math.max(0, taxableAmount + taxInr + deliveryFeeInr);
  const loyaltyPointsEarned = Math.floor(totalAmountInr / 25); // 1 pt per ₹25 spent

  return {
    subtotalInr,
    discountInr: totalDiscount,
    loyaltyDiscountInr,
    taxInr,
    deliveryFeeInr,
    totalAmountInr,
    loyaltyPointsEarned,
    itemLines,
  };
}

export function generateCode(prefix: string): string {
  const random = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `${prefix}-${random}`;
}

export function formatInr(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}
