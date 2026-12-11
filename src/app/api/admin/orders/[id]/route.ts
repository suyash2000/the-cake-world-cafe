import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentSession } from "@/lib/auth";
import { sendCustomerNotification, type NotificationEventType } from "@/lib/notifications";
import { readDb, writeDb } from "@/lib/store";

const statusSchema = z.object({
  status: z.enum([
    "PENDING",
    "CONFIRMED",
    "PREPARING",
    "READY",
    "COMPLETED",
    "CANCELLED",
  ]),
});

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getCurrentSession();
  if (!session || session.role !== "ADMIN") {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  const { id } = await context.params;
  const body = await req.json();
  const parsed = statusSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid order status." }, { status: 400 });
  }

  const db = readDb();
  const idx = db.orders.findIndex((o) => o.id === id);
  if (idx < 0) {
    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }

  db.orders[idx].status = parsed.data.status;
  db.orders[idx].updatedAt = new Date().toISOString();
  writeDb(db);

  const order = db.orders[idx];
  const eventMap: Partial<Record<string, NotificationEventType>> = {
    CONFIRMED: "ORDER_CONFIRMED",
    PREPARING: "ORDER_PREPARING",
    READY: "ORDER_READY",
    COMPLETED: "DELIVERY_UPDATE",
  };

  const eventType = eventMap[parsed.data.status];
  if (eventType) {
    await sendCustomerNotification({
      userId: order.userId,
      email: order.customerEmail,
      phone: order.customerPhone,
      eventType,
      title: `Order ${order.orderCode} is ${parsed.data.status}`,
      message: `Hi ${order.customerName}, your Brew & Bliss Café order (${order.orderCode}) is now ${parsed.data.status.toLowerCase()}.`,
    });
  }

  return NextResponse.json({ order });
}
