import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth";
import { defaultMerchantUpiSettings, readDb, sanitizeUser } from "@/lib/store";

export async function GET() {
  const session = await getCurrentSession();
  if (!session || session.role !== "ADMIN") {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  const db = readDb();
  const today = new Date().toISOString().slice(0, 10);

  const paidOrders = db.orders.filter(
    (o) => o.paymentStatus === "PAID" || o.status === "COMPLETED"
  );
  const todaysRevenueInr = paidOrders
    .filter((o) => o.createdAt.startsWith(today))
    .reduce((sum, o) => sum + o.totalAmountInr, 0);
  const totalRevenueInr = paidOrders.reduce((sum, o) => sum + o.totalAmountInr, 0);

  const pendingOrders = db.orders.filter((o) =>
    ["PENDING", "CONFIRMED", "PREPARING", "READY"].includes(o.status)
  ).length;
  const completedOrders = db.orders.filter((o) => o.status === "COMPLETED").length;

  const busyTableIds = new Set(
    db.reservations
      .filter(
        (r) =>
          r.bookingDate === today &&
          ["CONFIRMED", "SEATED", "PENDING"].includes(r.status)
      )
      .map((r) => r.tableId)
  );
  const availableTablesCount = db.tables.filter(
    (t) => t.isActive && !busyTableIds.has(t.id)
  ).length;

  const itemCounts = new Map<string, { name: string; count: number; revenueInr: number }>();
  for (const order of db.orders) {
    if (order.status === "CANCELLED") continue;
    for (const item of order.items) {
      const prev = itemCounts.get(item.menuItemId) || {
        name: item.name,
        count: 0,
        revenueInr: 0,
      };
      prev.count += item.quantity;
      prev.revenueInr += item.lineTotalInr;
      itemCounts.set(item.menuItemId, prev);
    }
  }

  const popularMenuItems = Array.from(itemCounts.values())
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);

  return NextResponse.json({
    kpis: {
      totalOrders: db.orders.length,
      todaysRevenueInr,
      totalRevenueInr,
      totalReservations: db.reservations.length,
      pendingOrders,
      completedOrders,
      availableTables: availableTablesCount,
      totalTables: db.tables.length,
    },
    popularMenuItems,
    categories: db.categories,
    menuItems: db.menuItems,
    orders: db.orders.map((o) => ({
      ...o,
      transactions: db.transactions.filter((t) => t.orderId === o.id),
    })),
    reservations: db.reservations,
    transactions: db.transactions,
    coupons: db.coupons,
    customers: db.users
      .filter((u) => u.role === "CUSTOMER")
      .map((u) => sanitizeUser(u, db.addresses.filter((a) => a.userId === u.id))),
    notifications: db.notifications.slice(0, 30),
    merchantSettings: db.merchantSettings || defaultMerchantUpiSettings(),
  });
}
