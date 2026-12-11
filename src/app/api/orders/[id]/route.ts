import { NextResponse } from "next/server";
import { readDb } from "@/lib/store";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const db = readDb();
  const order = db.orders.find(
    (o) => o.id === id || o.orderCode.toLowerCase() === id.toLowerCase()
  );

  if (!order) {
    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }

  const transactions = db.transactions.filter((t) => t.orderId === order.id);
  return NextResponse.json({
    order: {
      ...order,
      transactions,
    },
  });
}
