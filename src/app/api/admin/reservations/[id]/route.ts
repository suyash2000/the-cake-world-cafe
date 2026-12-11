import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentSession } from "@/lib/auth";
import { sendCustomerNotification } from "@/lib/notifications";
import { readDb, writeDb } from "@/lib/store";

const statusSchema = z.object({
  status: z.enum(["PENDING", "CONFIRMED", "SEATED", "COMPLETED", "CANCELLED", "REJECTED"]),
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
    return NextResponse.json({ error: "Invalid status." }, { status: 400 });
  }

  const db = readDb();
  const idx = db.reservations.findIndex((r) => r.id === id);
  if (idx < 0) {
    return NextResponse.json({ error: "Reservation not found." }, { status: 404 });
  }

  db.reservations[idx].status = parsed.data.status;
  db.reservations[idx].updatedAt = new Date().toISOString();
  writeDb(db);

  const res = db.reservations[idx];
  if (parsed.data.status === "CONFIRMED" || parsed.data.status === "REJECTED" || parsed.data.status === "CANCELLED") {
    await sendCustomerNotification({
      userId: res.userId,
      email: res.email,
      phone: res.mobile,
      eventType:
        parsed.data.status === "CONFIRMED" ? "BOOKING_CONFIRMED" : "BOOKING_CANCELLED",
      title: `Reservation ${res.bookingCode} — ${parsed.data.status}`,
      message: `Your table reservation for ${res.bookingDate} at ${res.bookingTime} is ${parsed.data.status.toLowerCase()}.`,
    });
  }

  return NextResponse.json({ reservation: res });
}
