import { NextResponse } from "next/server";
import { reconcileGatewayPayment } from "@/lib/payments/upi-gateway";
import { readDb } from "@/lib/store";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const gatewayOrderId = searchParams.get("gatewayOrderId");
  const orderId = searchParams.get("orderId");

  const db = readDb();
  const txn = gatewayOrderId
    ? db.transactions.find((t) => t.gatewayOrderId === gatewayOrderId)
    : db.transactions.find((t) => t.orderId === orderId);

  if (!txn) {
    return NextResponse.json({ error: "Payment transaction not found." }, { status: 404 });
  }

  if (txn.status === "PENDING") {
    try {
      await reconcileGatewayPayment(txn.gatewayOrderId);
    } catch {
      // Non-fatal; return current DB state
    }
  }

  const freshDb = readDb();
  const freshTxn = freshDb.transactions.find((t) => t.id === txn.id) ?? txn;
  const order = freshDb.orders.find((o) => o.id === freshTxn.orderId);

  return NextResponse.json({
    status: freshTxn.status,
    transaction: freshTxn,
    orderStatus: order?.status ?? null,
    orderCode: order?.orderCode ?? null,
  });
}
