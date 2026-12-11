import type { CafeTableDTO, ReservationDTO, TableZone } from "./types";

export const TIME_SLOTS = [
  "08:30",
  "10:00",
  "11:30",
  "13:00",
  "14:30",
  "16:00",
  "17:30",
  "19:00",
  "20:30",
  "21:30",
] as const;

export const DEFAULT_RESERVATION_DURATION_MINS = 90;

export function parseTimeToMinutes(hhmm: string): number {
  const [hStr, mStr] = hhmm.split(":");
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) {
    throw new Error(`Invalid time format: ${hhmm}`);
  }
  return h * 60 + m;
}

/**
 * Checks whether two reservations on the same date overlap in time.
 * Cancelled and rejected reservations never block a table.
 */
export function hasTimeOverlap(
  slotAStart: string,
  slotADurationMins: number,
  slotBStart: string,
  slotBDurationMins: number
): boolean {
  const startA = parseTimeToMinutes(slotAStart);
  const endA = startA + slotADurationMins;
  const startB = parseTimeToMinutes(slotBStart);
  const endB = startB + slotBDurationMins;

  return startA < endB && startB < endA;
}

export function isTableBookedForSlot(
  tableId: string,
  bookingDate: string,
  bookingTime: string,
  reservations: ReservationDTO[],
  ignoreReservationId?: string,
  durationMins: number = DEFAULT_RESERVATION_DURATION_MINS
): boolean {
  return reservations.some((res) => {
    if (ignoreReservationId && res.id === ignoreReservationId) return false;
    if (res.tableId !== tableId) return false;
    if (res.bookingDate !== bookingDate) return false;
    if (res.status === "CANCELLED" || res.status === "REJECTED") return false;
    return hasTimeOverlap(res.bookingTime, res.durationMins, bookingTime, durationMins);
  });
}

export function getAvailableTablesForSlot(params: {
  tables: CafeTableDTO[];
  reservations: ReservationDTO[];
  bookingDate: string;
  bookingTime: string;
  guestCount: number;
  tablePreference?: TableZone;
  ignoreReservationId?: string;
}): (CafeTableDTO & { isAvailableForSlot: boolean; matchesPreference: boolean })[] {
  return params.tables
    .filter((t) => t.isActive)
    .map((table) => {
      const booked = isTableBookedForSlot(
        table.id,
        params.bookingDate,
        params.bookingTime,
        params.reservations,
        params.ignoreReservationId
      );
      const fitsGuests = table.capacity >= params.guestCount;
      const matchesPreference =
        !params.tablePreference || table.zone === params.tablePreference;

      return {
        ...table,
        isAvailableForSlot: !booked && fitsGuests,
        matchesPreference,
      };
    });
}

export function pickBestTableForReservation(params: {
  tables: CafeTableDTO[];
  reservations: ReservationDTO[];
  bookingDate: string;
  bookingTime: string;
  guestCount: number;
  tablePreference: TableZone;
  preferredTableId?: string;
  ignoreReservationId?: string;
}): CafeTableDTO | null {
  const evaluated = getAvailableTablesForSlot(params);

  if (params.preferredTableId) {
    const exact = evaluated.find(
      (t) => t.id === params.preferredTableId && t.isAvailableForSlot
    );
    if (exact) return exact;
    return null; // Explicit table requested is unavailable or too small
  }

  // Prefer matching zone with smallest sufficient capacity first
  const matchingZone = evaluated
    .filter((t) => t.isAvailableForSlot && t.matchesPreference)
    .sort((a, b) => a.capacity - b.capacity);

  if (matchingZone.length > 0) return matchingZone[0];

  // Fallback to any available table that fits guest count
  const anyFitting = evaluated
    .filter((t) => t.isAvailableForSlot)
    .sort((a, b) => a.capacity - b.capacity);

  return anyFitting[0] ?? null;
}

export function buildBookingQrPayload(bookingCode: string, date: string, time: string, tableNumber: string): string {
  return JSON.stringify({
    venue: "The Cake World & Cafe, Bhatapara",
    bookingCode,
    date,
    time,
    tableNumber,
  });
}
