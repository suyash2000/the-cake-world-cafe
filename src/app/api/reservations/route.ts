import { NextResponse } from "next/server";
import crypto from "crypto";
import QRCode from "qrcode";
import { z } from "zod";
import { getCurrentSession } from "@/lib/auth";
import { generateCode } from "@/lib/pricing";
import {
  DEFAULT_RESERVATION_DURATION_MINS,
  buildBookingQrPayload,
  pickBestTableForReservation,
} from "@/lib/reservations";
import { sendCustomerNotification } from "@/lib/notifications";
import { readDb, writeDb } from "@/lib/store";

const createReservationSchema = z.object({
  customerName: z.string().min(2).max(80),
  mobile: z.string().min(10).max(16),
  email: z.string().email(),
  bookingDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid date format (YYYY-MM-DD)"),
  bookingTime: z.string().regex(/^\d{2}:\d{2}$/, "Invalid time slot"),
  guestCount: z.number().int().min(1).max(12),
  tablePreference: z.enum(["INDOOR", "OUTDOOR", "WINDOW", "COUPLE", "FAMILY"]),
  preferredTableId: z.string().optional(),
  specialRequests: z.string().max(400).optional(),
});

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const query = (searchParams.get("query") || "").trim().toLowerCase();
  const session = await getCurrentSession();
  const db = readDb();

  if (query) {
    const matches = db.reservations.filter(
      (r) =>
        r.bookingCode.toLowerCase() === query ||
        r.email.toLowerCase() === query ||
        r.mobile.replace(/\D/g, "").endsWith(query.replace(/\D/g, ""))
    );
    return NextResponse.json({ reservations: matches });
  }

  if (session) {
    const userRes = db.reservations.filter(
      (r) =>
        r.userId === session.userId ||
        r.email.toLowerCase() === session.email.toLowerCase()
    );
    return NextResponse.json({ reservations: userRes });
  }

  return NextResponse.json({ reservations: [] });
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = createReservationSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid reservation details." },
        { status: 400 }
      );
    }

    const db = readDb();
    const session = await getCurrentSession();

    const selectedTable = pickBestTableForReservation({
      tables: db.tables,
      reservations: db.reservations,
      bookingDate: parsed.data.bookingDate,
      bookingTime: parsed.data.bookingTime,
      guestCount: parsed.data.guestCount,
      tablePreference: parsed.data.tablePreference,
      preferredTableId: parsed.data.preferredTableId,
    });

    if (!selectedTable) {
      return NextResponse.json(
        {
          error:
            "The selected table or time slot is fully booked for your party size. Please pick another available table or slot.",
        },
        { status: 409 }
      );
    }

    const bookingCode = generateCode("BBC-RES");
    const qrPayload = buildBookingQrPayload(
      bookingCode,
      parsed.data.bookingDate,
      parsed.data.bookingTime,
      selectedTable.tableNumber
    );
    const qrDataUrl = await QRCode.toDataURL(qrPayload, {
      width: 240,
      margin: 2,
      color: { dark: "#4B2E2B", light: "#FFF8F0" },
    });

    const now = new Date().toISOString();
    const reservation = {
      id: `res-${crypto.randomBytes(5).toString("hex")}`,
      bookingCode,
      userId: session?.userId ?? null,
      tableId: selectedTable.id,
      tableNumber: selectedTable.tableNumber,
      tableLabel: selectedTable.label,
      customerName: parsed.data.customerName.trim(),
      mobile: parsed.data.mobile.trim(),
      email: parsed.data.email.trim().toLowerCase(),
      bookingDate: parsed.data.bookingDate,
      bookingTime: parsed.data.bookingTime,
      durationMins: DEFAULT_RESERVATION_DURATION_MINS,
      guestCount: parsed.data.guestCount,
      tablePreference: parsed.data.tablePreference,
      specialRequests: parsed.data.specialRequests?.trim() || null,
      status: "CONFIRMED" as const,
      qrPayload,
      createdAt: now,
      updatedAt: now,
    };

    db.reservations.unshift(reservation);
    writeDb(db);

    await sendCustomerNotification({
      userId: session?.userId,
      email: reservation.email,
      phone: reservation.mobile,
      eventType: "BOOKING_CONFIRMED",
      title: `Table ${selectedTable.tableNumber} Reserved — ${bookingCode}`,
      message: `Hi ${reservation.customerName}, your ${selectedTable.label} (${reservation.guestCount} guests) on ${reservation.bookingDate} at ${reservation.bookingTime} is confirmed.`,
    });

    return NextResponse.json({ reservation, qrDataUrl }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Unable to create reservation." }, { status: 500 });
  }
}
