"use client";

import { useCallback, useEffect, useState } from "react";
import {
  CalendarDays,
  CheckCircle2,
  Clock,
  MapPin,
  RefreshCw,
  Search,
  Sparkles,
  Users,
  XCircle,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import type { CafeTableDTO, ReservationDTO, TableZone } from "@/lib/types";

const ZONES: { id: TableZone; label: string; desc: string }[] = [
  { id: "WINDOW", label: "Window Seating", desc: "Sunlit street & palm views" },
  { id: "INDOOR", label: "Indoor Seating", desc: "Cozy espresso bar lounge" },
  { id: "OUTDOOR", label: "Outdoor Seating", desc: "Sage garden fairy-lit patio" },
  { id: "COUPLE", label: "Couple Table", desc: "Intimate 2-seater velvet nook" },
  { id: "FAMILY", label: "Family Table", desc: "Spacious 6–8 guest dining" },
];

export default function ReservationsPage() {
  const { user, notify } = useApp();

  const today = new Date().toISOString().slice(0, 10);
  const [bookingDate, setBookingDate] = useState(today);
  const [bookingTime, setBookingTime] = useState("19:00");
  const [guestCount, setGuestCount] = useState(2);
  const [tablePreference, setTablePreference] = useState<TableZone>("WINDOW");
  const [selectedTableId, setSelectedTableId] = useState<string>("");

  const [customerName, setCustomerName] = useState("");
  const [mobile, setMobile] = useState("");
  const [email, setEmail] = useState("");
  const [specialRequests, setSpecialRequests] = useState("");

  const [tables, setTables] = useState<(CafeTableDTO & { isAvailableForSlot: boolean })[]>([]);
  const [slots, setSlots] = useState<
    { time: string; availableTables: number; isAvailable: boolean }[]
  >([]);
  const [loadingAvail, setLoadingAvail] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [confirmedBooking, setConfirmedBooking] = useState<{
    reservation: ReservationDTO;
    qrDataUrl: string;
  } | null>(null);

  const [history, setHistory] = useState<ReservationDTO[]>([]);
  const [lookupQuery, setLookupQuery] = useState("");
  const [rescheduleTarget, setRescheduleTarget] = useState<ReservationDTO | null>(null);
  const [rescheduleDate, setRescheduleDate] = useState(today);
  const [rescheduleTime, setRescheduleTime] = useState("20:30");

  useEffect(() => {
    if (user) {
      setCustomerName((prev) => prev || user.name);
      setEmail((prev) => prev || user.email);
      setMobile((prev) => prev || user.phone || "");
    }
  }, [user]);

  const fetchAvailability = useCallback(async () => {
    setLoadingAvail(true);
    try {
      const qs = new URLSearchParams({
        date: bookingDate,
        time: bookingTime,
        guests: String(guestCount),
        preference: tablePreference,
      });
      const res = await fetch(`/api/reservations/availability?${qs.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setTables(data.tables || []);
        setSlots(data.slots || []);
      }
    } finally {
      setLoadingAvail(false);
    }
  }, [bookingDate, bookingTime, guestCount, tablePreference]);

  const fetchHistory = useCallback(async (query?: string) => {
    const url = query
      ? `/api/reservations?query=${encodeURIComponent(query)}`
      : "/api/reservations";
    const res = await fetch(url);
    if (res.ok) {
      const data = await res.json();
      setHistory(data.reservations || []);
    }
  }, []);

  useEffect(() => {
    fetchAvailability();
  }, [fetchAvailability]);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory, user]);

  const handleBookSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/reservations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName,
          mobile,
          email,
          bookingDate,
          bookingTime,
          guestCount,
          tablePreference,
          preferredTableId: selectedTableId || undefined,
          specialRequests: specialRequests || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify(data.error || "Booking failed.", "error");
        return;
      }

      setConfirmedBooking({
        reservation: data.reservation,
        qrDataUrl: data.qrDataUrl,
      });
      setSelectedTableId("");
      notify(`Table ${data.reservation.tableNumber} reserved!`);
      fetchAvailability();
      fetchHistory(data.reservation.email);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancel = async (id: string) => {
    const res = await fetch(`/api/reservations/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "CANCEL" }),
    });
    if (res.ok) {
      notify("Reservation cancelled.", "info");
      fetchAvailability();
      fetchHistory(lookupQuery || email);
    }
  };

  const handleRescheduleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rescheduleTarget) return;
    const res = await fetch(`/api/reservations/${rescheduleTarget.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "RESCHEDULE",
        bookingDate: rescheduleDate,
        bookingTime: rescheduleTime,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      notify(data.error || "Could not reschedule.", "error");
      return;
    }
    notify("Reservation rescheduled!");
    setRescheduleTarget(null);
    fetchAvailability();
    fetchHistory(lookupQuery || email);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-12">
      {/* Page Title */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-[0.2em] text-caramel-600 dark:text-caramel-300">
            Zero Double-Bookings · Instant QR Pass
          </span>
          <h1 className="font-serif text-3xl sm:text-5xl font-bold text-coffee-800 dark:text-cream mt-1">
            Reserve Your Table
          </h1>
          <p className="text-sm text-coffee-600 dark:text-cream-200/80 mt-2 max-w-2xl">
            Pick your date, slot, and preferred seating zone—or tap any available table directly on our interactive café floor plan.
          </p>
        </div>
      </div>

      {/* Confirmation Banner */}
      {confirmedBooking && (
        <div className="p-6 sm:p-8 rounded-3xl bg-gradient-to-br from-sage-50 to-cream dark:from-coffee-900 dark:to-coffee-800 border-2 border-sage-400/70 shadow-soft grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
          <div className="md:col-span-2 space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-sage-600 text-white text-xs font-bold">
              <CheckCircle2 className="w-4 h-4" />
              Confirmed · {confirmedBooking.reservation.bookingCode}
            </div>
            <h2 className="font-serif text-2xl sm:text-3xl font-bold text-coffee-800 dark:text-cream">
              Your Table {confirmedBooking.reservation.tableNumber} is Ready!
            </h2>
            <p className="text-sm text-coffee-700 dark:text-cream-200">
              <strong>{confirmedBooking.reservation.tableLabel}</strong> for{" "}
              <strong>{confirmedBooking.reservation.guestCount} guests</strong> on{" "}
              <strong>{confirmedBooking.reservation.bookingDate}</strong> at{" "}
              <strong>{confirmedBooking.reservation.bookingTime}</strong>.
            </p>
            <p className="text-xs text-coffee-500 dark:text-cream-300/80">
              Confirmation sent to {confirmedBooking.reservation.email} &amp;{" "}
              {confirmedBooking.reservation.mobile}. Present this QR code at the host desk.
            </p>
          </div>
          <div className="flex flex-col items-center gap-2 bg-white p-4 rounded-2xl border border-coffee-200 justify-self-center md:justify-self-end">
            <img
              src={confirmedBooking.qrDataUrl}
              alt="Booking Confirmation QR Code"
              className="w-36 h-36"
            />
            <span className="font-mono text-xs font-bold text-coffee-800">
              {confirmedBooking.reservation.bookingCode}
            </span>
          </div>
        </div>
      )}

      {/* Main Booking Grid: Interactive Floor Plan + Reservation Form */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left: Slots & Interactive Floor Plan */}
        <div className="lg:col-span-7 space-y-6">
          {/* Date, Guests, Slots */}
          <div className="p-6 rounded-3xl bg-white dark:bg-coffee-900 border border-coffee-200/70 dark:border-coffee-800 shadow-card space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold mb-1.5 flex items-center gap-1.5">
                  <CalendarDays className="w-3.5 h-3.5 text-caramel-600" />
                  Booking Date
                </label>
                <input
                  type="date"
                  min={today}
                  value={bookingDate}
                  onChange={(e) => {
                    setBookingDate(e.target.value);
                    setSelectedTableId("");
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-coffee-50 dark:bg-coffee-800 border border-coffee-200 dark:border-coffee-700 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1.5 flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-caramel-600" />
                  Number of Guests
                </label>
                <select
                  value={guestCount}
                  onChange={(e) => {
                    setGuestCount(Number(e.target.value));
                    setSelectedTableId("");
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-coffee-50 dark:bg-coffee-800 border border-coffee-200 dark:border-coffee-700 text-sm"
                >
                  {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                    <option key={n} value={n}>
                      {n} {n === 1 ? "Guest" : "Guests"}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Available Time Slots */}
            <div>
              <label className="block text-xs font-semibold mb-2 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-caramel-600" />
                Available Time Slots (90-min seating)
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                {slots.map((slot) => (
                  <button
                    key={slot.time}
                    type="button"
                    disabled={!slot.isAvailable}
                    onClick={() => {
                      setBookingTime(slot.time);
                      setSelectedTableId("");
                    }}
                    className={`p-2.5 rounded-xl border text-center transition ${
                      bookingTime === slot.time
                        ? "bg-coffee-700 text-cream border-coffee-700 shadow-sm"
                        : slot.isAvailable
                        ? "bg-coffee-50 dark:bg-coffee-800 border-coffee-200 dark:border-coffee-700 hover:border-caramel"
                        : "opacity-40 cursor-not-allowed bg-coffee-100 dark:bg-coffee-950"
                    }`}
                  >
                    <span className="block text-xs font-bold">{slot.time}</span>
                    <span className="block text-[10px] opacity-80">
                      {slot.availableTables} free
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Interactive Café Floor Plan */}
          <div className="p-6 rounded-3xl bg-white dark:bg-coffee-900 border border-coffee-200/70 dark:border-coffee-800 shadow-card space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-serif text-xl font-bold text-coffee-800 dark:text-cream flex items-center gap-2">
                  <MapPin className="w-5 h-5 text-caramel-600" />
                  Interactive Café Floor Plan
                </h2>
                <p className="text-xs text-coffee-500 dark:text-cream-300/75">
                  Click any green available table to reserve it specifically, or leave auto-assigned.
                </p>
              </div>
              <div className="flex items-center gap-3 text-[11px] font-medium">
                <span className="flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-full bg-sage-500" /> Available
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-full bg-caramel-500" /> Selected
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-full bg-coffee-300 dark:bg-coffee-700" /> Reserved / Small
                </span>
              </div>
            </div>

            <div className="relative h-96 rounded-2xl bg-gradient-to-br from-cream-100 via-coffee-50 to-sage-50/60 dark:from-coffee-950 dark:via-coffee-900 dark:to-coffee-800 border-2 border-dashed border-coffee-200 dark:border-coffee-700 overflow-hidden">
              {/* Architectural Zone Labels */}
              <div className="absolute top-2 left-3 text-[10px] font-bold uppercase tracking-widest text-coffee-400">
                Sunlit Window Facade
              </div>
              <div className="absolute top-2 right-3 text-[10px] font-bold uppercase tracking-widest text-caramel-600">
                Velvet Couple Nooks
              </div>
              <div className="absolute bottom-2 left-3 text-[10px] font-bold uppercase tracking-widest text-coffee-500">
                Family Heritage Wing
              </div>
              <div className="absolute bottom-2 right-3 text-[10px] font-bold uppercase tracking-widest text-sage-600">
                Sage Garden Patio
              </div>

              {/* Espresso Bar Island */}
              <div className="absolute left-4 top-[42%] px-3 py-6 rounded-xl bg-coffee-800/15 dark:bg-coffee-700/40 border border-coffee-300/40 text-[10px] font-bold uppercase tracking-wider text-coffee-700 dark:text-cream-200">
                Espresso Bar
              </div>

              {loadingAvail ? (
                <div className="absolute inset-0 flex items-center justify-center text-xs text-coffee-500">
                  Checking real-time table availability...
                </div>
              ) : (
                tables.map((tbl) => {
                  const isSelected = selectedTableId === tbl.id;
                  return (
                    <button
                      key={tbl.id}
                      type="button"
                      disabled={!tbl.isAvailableForSlot}
                      onClick={() => {
                        setSelectedTableId(isSelected ? "" : tbl.id);
                        setTablePreference(tbl.zone);
                      }}
                      title={`${tbl.label} (${tbl.zone}, up to ${tbl.capacity} guests)`}
                      style={{
                        left: `${tbl.posX}%`,
                        top: `${tbl.posY}%`,
                        transform: "translate(-50%, -50%)",
                      }}
                      className={`absolute px-2.5 py-2 rounded-2xl border text-center transition shadow-sm ${
                        isSelected
                          ? "bg-caramel text-coffee-950 border-coffee-900 scale-110 z-20 ring-4 ring-caramel/30"
                          : tbl.isAvailableForSlot
                          ? "bg-sage-600 hover:bg-sage-700 text-white border-sage-400 hover:scale-105 z-10"
                          : "bg-coffee-200/80 dark:bg-coffee-800/80 text-coffee-500 dark:text-coffee-400 border-coffee-300/50 cursor-not-allowed opacity-65"
                      }`}
                    >
                      <span className="block text-xs font-extrabold leading-none">
                        {tbl.tableNumber}
                      </span>
                      <span className="block text-[9px] opacity-90 mt-0.5">
                        {tbl.capacity}p
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Right: Reservation Form */}
        <form
          onSubmit={handleBookSubmit}
          className="lg:col-span-5 p-6 sm:p-8 rounded-3xl bg-white dark:bg-coffee-900 border border-coffee-200/70 dark:border-coffee-800 shadow-soft space-y-4 self-start"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-2xl font-bold text-coffee-800 dark:text-cream">
              Guest Details
            </h2>
            {selectedTableId && (
              <span className="px-3 py-1 rounded-full bg-caramel-100 text-coffee-800 text-xs font-bold">
                Table {tables.find((t) => t.id === selectedTableId)?.tableNumber} Selected
              </span>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1.5">Table Preference</label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {ZONES.map((z) => (
                <button
                  key={z.id}
                  type="button"
                  onClick={() => {
                    setTablePreference(z.id);
                    setSelectedTableId("");
                  }}
                  className={`p-2.5 rounded-xl border text-left transition ${
                    tablePreference === z.id
                      ? "border-coffee-700 bg-coffee-700/10 dark:border-caramel dark:bg-caramel/15"
                      : "border-coffee-200 dark:border-coffee-700"
                  }`}
                >
                  <span className="block text-xs font-bold text-coffee-800 dark:text-cream">
                    {z.label}
                  </span>
                  <span className="block text-[10px] text-coffee-500 dark:text-cream-300/75">
                    {z.desc}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">Customer Name</label>
            <input
              type="text"
              required
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="Aarav Sharma"
              className="w-full px-3.5 py-2.5 rounded-xl bg-coffee-50 dark:bg-coffee-800 border border-coffee-200 dark:border-coffee-700 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Mobile Number</label>
              <input
                type="tel"
                required
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
                placeholder="+91 98765 43210"
                className="w-full px-3.5 py-2.5 rounded-xl bg-coffee-50 dark:bg-coffee-800 border border-coffee-200 dark:border-coffee-700 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Email Address</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="aarav@example.com"
                className="w-full px-3.5 py-2.5 rounded-xl bg-coffee-50 dark:bg-coffee-800 border border-coffee-200 dark:border-coffee-700 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">Special Requests</label>
            <textarea
              rows={2}
              value={specialRequests}
              onChange={(e) => setSpecialRequests(e.target.value)}
              placeholder="Birthday candle, baby high-chair, quiet corner..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-coffee-50 dark:bg-coffee-800 border border-coffee-200 dark:border-coffee-700 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3.5 rounded-2xl bg-coffee-700 hover:bg-coffee-800 text-cream font-bold text-sm shadow-soft flex items-center justify-center gap-2 transition disabled:opacity-60"
          >
            <Sparkles className="w-4 h-4 text-caramel-300" />
            {submitting ? "Confirming Table..." : "Confirm Table Reservation"}
          </button>
        </form>
      </div>

      {/* Booking Lookup & History (Cancel / Reschedule) */}
      <section className="p-6 sm:p-8 rounded-3xl bg-white dark:bg-coffee-900 border border-coffee-200/70 dark:border-coffee-800 shadow-card space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-serif text-2xl font-bold text-coffee-800 dark:text-cream">
              Manage Reservations &amp; Booking History
            </h2>
            <p className="text-xs text-coffee-500 dark:text-cream-300/75">
              Search by Booking ID (e.g., BBC-RES-8472A1), email, or mobile number to reschedule or cancel.
            </p>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              fetchHistory(lookupQuery);
            }}
            className="flex gap-2"
          >
            <div className="relative">
              <Search className="w-4 h-4 text-coffee-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={lookupQuery}
                onChange={(e) => setLookupQuery(e.target.value)}
                placeholder="Booking ID or Email"
                className="pl-9 pr-3 py-2 rounded-xl bg-coffee-50 dark:bg-coffee-800 border border-coffee-200 dark:border-coffee-700 text-xs sm:text-sm"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-coffee-700 text-cream text-xs font-semibold"
            >
              Find
            </button>
          </form>
        </div>

        {history.length === 0 ? (
          <p className="text-sm text-coffee-500 py-4">
            No bookings loaded yet. Sign in or enter your Booking ID / email above.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {history.map((res) => (
              <div
                key={res.id}
                className="p-4 rounded-2xl bg-coffee-50/70 dark:bg-coffee-800/60 border border-coffee-200/70 dark:border-coffee-700 flex flex-col justify-between gap-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="font-mono text-xs font-bold text-caramel-700 dark:text-caramel-300">
                      {res.bookingCode}
                    </span>
                    <h3 className="font-serif text-lg font-bold text-coffee-800 dark:text-cream">
                      Table {res.tableNumber} · {res.tableLabel}
                    </h3>
                    <p className="text-xs text-coffee-600 dark:text-cream-200">
                      {res.bookingDate} at {res.bookingTime} · {res.guestCount} Guests ({res.tablePreference})
                    </p>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                      res.status === "CONFIRMED"
                        ? "bg-sage-100 text-sage-800"
                        : res.status === "CANCELLED" || res.status === "REJECTED"
                        ? "bg-red-100 text-red-700"
                        : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    {res.status}
                  </span>
                </div>

                {res.status !== "CANCELLED" && res.status !== "COMPLETED" && (
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setRescheduleTarget(res);
                        setRescheduleDate(res.bookingDate);
                        setRescheduleTime(res.bookingTime);
                      }}
                      className="px-3 py-1.5 rounded-xl border border-coffee-300 dark:border-coffee-600 text-xs font-semibold inline-flex items-center gap-1 hover:bg-white dark:hover:bg-coffee-700 transition"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      Reschedule
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCancel(res.id)}
                      className="px-3 py-1.5 rounded-xl bg-red-600/10 text-red-700 dark:text-red-300 text-xs font-semibold inline-flex items-center gap-1 hover:bg-red-600/20 transition"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      Cancel
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Reschedule Modal */}
      {rescheduleTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-coffee-950/60 backdrop-blur-sm">
          <form
            onSubmit={handleRescheduleSubmit}
            className="w-full max-w-md p-6 rounded-3xl bg-cream dark:bg-coffee-900 border border-coffee-200 dark:border-coffee-700 space-y-4 shadow-2xl"
          >
            <h3 className="font-serif text-xl font-bold text-coffee-800 dark:text-cream">
              Reschedule {rescheduleTarget.bookingCode}
            </h3>
            <div>
              <label className="block text-xs font-semibold mb-1">New Date</label>
              <input
                type="date"
                min={today}
                value={rescheduleDate}
                onChange={(e) => setRescheduleDate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-coffee-800 border border-coffee-200 dark:border-coffee-700 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">New Time Slot</label>
              <select
                value={rescheduleTime}
                onChange={(e) => setRescheduleTime(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-coffee-800 border border-coffee-200 dark:border-coffee-700 text-sm"
              >
                {["08:30", "10:00", "11:30", "13:00", "14:30", "16:00", "17:30", "19:00", "20:30", "21:30"].map(
                  (t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  )
                )}
              </select>
            </div>
            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setRescheduleTarget(null)}
                className="flex-1 py-2.5 rounded-xl border border-coffee-300 text-xs font-semibold"
              >
                Close
              </button>
              <button
                type="submit"
                className="flex-1 py-2.5 rounded-xl bg-coffee-700 text-cream text-xs font-semibold"
              >
                Confirm New Time
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
