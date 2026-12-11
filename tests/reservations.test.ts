import { describe, expect, it } from "vitest";
import {
  getAvailableTablesForSlot,
  hasTimeOverlap,
  isTableBookedForSlot,
  pickBestTableForReservation,
} from "../src/lib/reservations";
import { SEED_TABLES } from "../src/lib/menu-data";
import type { ReservationDTO } from "../src/lib/types";

function makeReservation(overrides: Partial<ReservationDTO>): ReservationDTO {
  return {
    id: "res-1",
    bookingCode: "BBC-RES-111111",
    tableId: "tbl-1",
    customerName: "Test Guest",
    mobile: "+919876543210",
    email: "guest@example.com",
    bookingDate: "2026-12-20",
    bookingTime: "19:00",
    durationMins: 90,
    guestCount: 2,
    tablePreference: "WINDOW",
    status: "CONFIRMED",
    qrPayload: "{}",
    createdAt: "2026-12-11T10:00:00.000Z",
    updatedAt: "2026-12-11T10:00:00.000Z",
    ...overrides,
  };
}

describe("Table Reservation & Double-Booking Prevention", () => {
  it("detects overlapping 90-minute reservation windows", () => {
    expect(hasTimeOverlap("19:00", 90, "19:30", 90)).toBe(true);
    expect(hasTimeOverlap("19:00", 90, "20:00", 90)).toBe(true);
    // Back-to-back non-overlapping slots (19:00..20:30 and 20:30..22:00)
    expect(hasTimeOverlap("19:00", 90, "20:30", 90)).toBe(false);
  });

  it("blocks double booking for an active confirmed reservation on same table", () => {
    const reservations = [makeReservation({ tableId: "tbl-1", bookingTime: "19:00" })];
    expect(isTableBookedForSlot("tbl-1", "2026-12-20", "19:30", reservations)).toBe(true);
    expect(isTableBookedForSlot("tbl-2", "2026-12-20", "19:30", reservations)).toBe(false);
  });

  it("does not block a table if previous reservation was CANCELLED or REJECTED", () => {
    const reservations = [
      makeReservation({ tableId: "tbl-1", bookingTime: "19:00", status: "CANCELLED" }),
      makeReservation({ id: "res-2", tableId: "tbl-2", bookingTime: "19:00", status: "REJECTED" }),
    ];
    expect(isTableBookedForSlot("tbl-1", "2026-12-20", "19:00", reservations)).toBe(false);
    expect(isTableBookedForSlot("tbl-2", "2026-12-20", "19:00", reservations)).toBe(false);
  });

  it("rejects explicit preferredTableId if already booked or too small for guests", () => {
    const reservations = [makeReservation({ tableId: "tbl-1", bookingTime: "19:00" })];
    const bookedTable = pickBestTableForReservation({
      tables: SEED_TABLES,
      reservations,
      bookingDate: "2026-12-20",
      bookingTime: "19:00",
      guestCount: 2,
      tablePreference: "WINDOW",
      preferredTableId: "tbl-1",
    });
    expect(bookedTable).toBeNull();

    // tbl-1 has capacity 2, so 5 guests must not be placed there
    const tooSmall = pickBestTableForReservation({
      tables: SEED_TABLES,
      reservations: [],
      bookingDate: "2026-12-20",
      bookingTime: "19:00",
      guestCount: 5,
      tablePreference: "WINDOW",
      preferredTableId: "tbl-1",
    });
    expect(tooSmall).toBeNull();
  });

  it("allows rescheduling own reservation into same table at non-conflicting or own slot", () => {
    const reservations = [makeReservation({ id: "res-self", tableId: "tbl-1", bookingTime: "19:00" })];
    const table = pickBestTableForReservation({
      tables: SEED_TABLES,
      reservations,
      bookingDate: "2026-12-20",
      bookingTime: "19:30",
      guestCount: 2,
      tablePreference: "WINDOW",
      preferredTableId: "tbl-1",
      ignoreReservationId: "res-self",
    });
    expect(table?.id).toBe("tbl-1");
  });

  it("marks floor-plan tables unavailable when capacity is below guest count", () => {
    const available = getAvailableTablesForSlot({
      tables: SEED_TABLES,
      reservations: [],
      bookingDate: "2026-12-21",
      bookingTime: "19:00",
      guestCount: 6,
    });
    const smallTable = available.find((t) => t.capacity === 2);
    const largeTable = available.find((t) => t.capacity >= 6);
    expect(smallTable?.isAvailableForSlot).toBe(false);
    expect(largeTable?.isAvailableForSlot).toBe(true);
  });
});
