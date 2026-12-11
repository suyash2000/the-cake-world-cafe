import { NextResponse } from "next/server";
import {
  TIME_SLOTS,
  getAvailableTablesForSlot,
} from "@/lib/reservations";
import { readDb } from "@/lib/store";
import type { TableZone } from "@/lib/types";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const date = searchParams.get("date") || new Date().toISOString().slice(0, 10);
  const time = searchParams.get("time") || "19:00";
  const guests = Math.max(1, Number(searchParams.get("guests") || 2));
  const preference = (searchParams.get("preference") || undefined) as
    | TableZone
    | undefined;

  const db = readDb();

  const tables = getAvailableTablesForSlot({
    tables: db.tables,
    reservations: db.reservations,
    bookingDate: date,
    bookingTime: time,
    guestCount: guests,
    tablePreference: preference,
  });

  const slots = TIME_SLOTS.map((slotTime) => {
    const slotTables = getAvailableTablesForSlot({
      tables: db.tables,
      reservations: db.reservations,
      bookingDate: date,
      bookingTime: slotTime,
      guestCount: guests,
      tablePreference: preference,
    });
    const availableCount = slotTables.filter((t) => t.isAvailableForSlot).length;
    return {
      time: slotTime,
      availableTables: availableCount,
      isAvailable: availableCount > 0,
    };
  });

  return NextResponse.json({
    date,
    time,
    guests,
    tables,
    slots,
  });
}
