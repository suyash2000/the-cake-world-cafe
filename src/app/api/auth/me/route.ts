import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth";
import { readDb, sanitizeUser, writeDb } from "@/lib/store";

export async function GET() {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ user: null }, { status: 200 });
  }

  const db = readDb();
  const user = db.users.find((u) => u.id === session.userId);
  if (!user) {
    return NextResponse.json({ user: null }, { status: 200 });
  }

  const addresses = db.addresses.filter((a) => a.userId === user.id);
  const reservations = db.reservations.filter(
    (r) => r.userId === user.id || r.email.toLowerCase() === user.email.toLowerCase()
  );
  const orders = db.orders
    .filter((o) => o.userId === user.id || o.customerEmail.toLowerCase() === user.email.toLowerCase())
    .map((o) => ({
      ...o,
      transactions: db.transactions.filter((t) => t.orderId === o.id),
    }));
  const payments = db.transactions.filter((t) => t.userId === user.id);
  const notifications = db.notifications.filter((n) => n.userId === user.id).slice(0, 20);

  return NextResponse.json({
    user: sanitizeUser(user, addresses),
    favoriteItemIds: user.favoriteItemIds ?? [],
    reservations,
    orders,
    payments,
    notifications,
  });
}

export async function PATCH(req: Request) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await req.json()) as {
    name?: string;
    phone?: string;
    birthday?: string;
  };

  const db = readDb();
  const idx = db.users.findIndex((u) => u.id === session.userId);
  if (idx < 0) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  if (body.name && body.name.trim().length >= 2) {
    db.users[idx].name = body.name.trim();
  }
  if (typeof body.phone === "string") {
    db.users[idx].phone = body.phone.trim() || null;
  }
  if (typeof body.birthday === "string") {
    db.users[idx].birthday = body.birthday.trim() || null;
  }

  writeDb(db);
  const addresses = db.addresses.filter((a) => a.userId === session.userId);
  return NextResponse.json({ user: sanitizeUser(db.users[idx], addresses) });
}
