import { NextResponse } from "next/server";
import { z } from "zod";
import {
  buildBookingQrPayload,
  pickBestTableForReservation,
} from "@/lib/reservations";
import { sendCustomerNotification } from "@/lib/notifications";
import { readDb, writeDb } from "@/lib/store";

const patchSchema = z.object({
  action: z.enum(["CANCEL", "RESCHEDULE"]),
  bookingDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  bookingTime: z.string().regex(/^\d{2}:\d{2}$/).optional(),
  guestCount: z.number().int().min(1).max(12).optional(),
  preferredTableId: z.string().optional(),
});

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await req.json();
    const parsed = patchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid update payload." }, { status: 400 });
    }

    const db = readDb();
    const idx = db.reservations.findIndex((r) => r.id === id || r.bookingCode === id);
    if (idx < 0) {
      return NextResponse.json({ error: "Reservation not found." }, { status: 404 });
    }

    const res = db.reservations[idx];
    const now = new Date().toISOString();

    if (parsed.data.action === "CANCEL") {
      if (res.status === "CANCELLED") {
        return NextResponse.json({ reservation: res });
      }
      res.status = "CANCELLED";
      res.updatedAt = now;
      writeDb(db);

      await sendCustomerNotification({
        userId: res.userId,
        email: res.email,
        phone: res.mobile,
        eventType: "BOOKING_CANCELLED",
        title: `Reservation Cancelled — ${res.bookingCode}`,
        message: `Your table reservation for ${res.bookingDate} at ${res.bookingTime} has been cancelled.`,
      });

      return NextResponse.json({ reservation: res });
    }

    // RESCHEDULE
    const newDate = parsed.data.bookingDate || res.bookingDate;
    const newTime = parsed.data.bookingTime || res.bookingTime;
    const newGuests = parsed.data.guestCount || res.guestCount;

    const assignedTable = pickBestTableForReservation({
      tables: db.tables,
      reservations: db.reservations,
      bookingDate: newDate,
      bookingTime: newTime,
      guestCount: newGuests,
      tablePreference: res.tablePreference,
      preferredTableId: parsed.data.preferredTableId,
      ignoreReservationId: res.id,
    });

    if (!assignedTable) {
      return NextResponse.json(
        { error: "No available table matches the requested new slot." },
        { status: 409 }
      );
    }

    res.bookingDate = newDate;
    res.bookingTime = newTime;
    res.guestCount = newGuests;
    res.tableId = assignedTable.id;
    res.tableNumber = assignedTable.tableNumber;
    res.tableLabel = assignedTable.label;
    res.status = "CONFIRMED";
    res.qrPayload = buildBookingQrPayload(
      res.bookingCode,
      newDate,
      newTime,
      assignedTable.tableNumber
    );
    res.updatedAt = now;

    writeDb(db);

    await sendCustomerNotification({
      userId: res.userId,
      email: res.email,
      phone: res.mobile,
      eventType: "BOOKING_RESCHEDULED",
      title: `Reservation Rescheduled — ${res.bookingCode}`,
      message: `Your reservation is updated to ${newDate} at ${newTime} at table ${assignedTable.tableNumber} (${assignedTable.label}).`,
    });

    return NextResponse.json({ reservation: res });
  } catch {
    return NextResponse.json({ error: "Unable to update reservation." }, { status: 500 });
  }
}
