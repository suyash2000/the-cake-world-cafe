import { NextResponse } from "next/server";
import crypto from "crypto";
import { z } from "zod";
import { getCurrentSession } from "@/lib/auth";
import { calculateOrderTotals, generateCode } from "@/lib/pricing";
import { readDb, writeDb } from "@/lib/store";
import type { OrderDTO } from "@/lib/types";

const createOrderSchema = z.object({
  customerName: z.string().min(2).max(80),
  customerPhone: z.string().min(10).max(16),
  customerEmail: z.string().email(),
  orderType: z.enum(["DINE_IN", "TAKEAWAY", "HOME_DELIVERY"]),
  tableNumber: z.string().max(20).optional().nullable(),
  pickupTime: z.string().max(20).optional().nullable(),
  deliveryAddress: z
    .object({
      line1: z.string().min(3),
      line2: z.string().optional(),
      landmark: z.string().optional(),
      city: z.string().default("Bengaluru"),
      pincode: z.string().min(5).max(10),
    })
    .optional()
    .nullable(),
  cookingInstructions: z.string().max(400).optional().nullable(),
  couponCode: z.string().max(40).optional().nullable(),
  requestedLoyaltyPoints: z.number().int().min(0).max(5000).optional(),
  items: z
    .array(
      z.object({
        menuItemId: z.string().min(1),
        quantity: z.number().int().min(1).max(50),
        customizations: z
          .array(
            z.object({
              groupName: z.string(),
              selectedOptions: z.array(
                z.object({
                  label: z.string(),
                  priceDeltaInr: z.number(),
                })
              ),
            })
          )
          .optional(),
      })
    )
    .min(1),
});

export async function GET() {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ orders: [] });
  }
  const db = readDb();
  const orders = db.orders
    .filter(
      (o) =>
        o.userId === session.userId ||
        o.customerEmail.toLowerCase() === session.email.toLowerCase()
    )
    .map((o) => ({
      ...o,
      transactions: db.transactions.filter((t) => t.orderId === o.id),
    }));
  return NextResponse.json({ orders });
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = createOrderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid order request." },
        { status: 400 }
      );
    }

    if (
      parsed.data.orderType === "HOME_DELIVERY" &&
      !parsed.data.deliveryAddress?.line1
    ) {
      return NextResponse.json(
        { error: "Delivery address is required for Home Delivery orders." },
        { status: 400 }
      );
    }

    if (parsed.data.orderType === "DINE_IN" && !parsed.data.tableNumber) {
      return NextResponse.json(
        { error: "Please enter your table number for Dine-In orders." },
        { status: 400 }
      );
    }

    const db = readDb();
    const session = await getCurrentSession();
    const user = session ? db.users.find((u) => u.id === session.userId) : null;

    const itemInputs = parsed.data.items.map((entry) => {
      const menuItem = db.menuItems.find((m) => m.id === entry.menuItemId);
      if (!menuItem || !menuItem.isAvailable) {
        throw new Error(`Item '${entry.menuItemId}' is currently unavailable.`);
      }
      return {
        menuItem,
        quantity: entry.quantity,
        customizations: entry.customizations,
      };
    });

    const couponCodeUpper = parsed.data.couponCode?.trim().toUpperCase();
    const coupon = couponCodeUpper
      ? db.coupons.find((c) => c.code.toUpperCase() === couponCodeUpper)
      : null;

    const pricing = calculateOrderTotals({
      items: itemInputs,
      orderType: parsed.data.orderType,
      coupon,
      userBirthday: user?.birthday,
      requestedLoyaltyPoints: parsed.data.requestedLoyaltyPoints ?? 0,
      availableLoyaltyPoints: user?.loyaltyPoints ?? 0,
    });

    const now = new Date().toISOString();
    const orderCode = generateCode("BBC-ORD");

    const order: OrderDTO = {
      id: `ord-${crypto.randomBytes(5).toString("hex")}`,
      orderCode,
      userId: user?.id ?? null,
      customerName: parsed.data.customerName.trim(),
      customerPhone: parsed.data.customerPhone.trim(),
      customerEmail: parsed.data.customerEmail.trim().toLowerCase(),
      orderType: parsed.data.orderType,
      tableNumber: parsed.data.tableNumber ?? null,
      deliveryAddress: parsed.data.deliveryAddress ?? null,
      pickupTime: parsed.data.pickupTime ?? null,
      cookingInstructions: parsed.data.cookingInstructions?.trim() || null,
      couponCode: coupon && pricing.discountInr > pricing.loyaltyDiscountInr ? coupon.code : null,
      loyaltyPointsUsed: pricing.loyaltyDiscountInr,
      loyaltyPointsEarned: pricing.loyaltyPointsEarned,
      subtotalInr: pricing.subtotalInr,
      discountInr: pricing.discountInr,
      taxInr: pricing.taxInr,
      deliveryFeeInr: pricing.deliveryFeeInr,
      totalAmountInr: pricing.totalAmountInr,
      status: "PENDING",
      paymentStatus: "CREATED",
      items: pricing.itemLines.map((line) => ({
        id: `oi-${crypto.randomBytes(4).toString("hex")}`,
        ...line,
      })),
      createdAt: now,
      updatedAt: now,
    };

    db.orders.unshift(order);
    writeDb(db);

    return NextResponse.json({ order }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unable to create order.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
