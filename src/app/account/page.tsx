"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bell,
  CalendarDays,
  CreditCard,
  Gift,
  Heart,
  LogOut,
  MapPin,
  Plus,
  Receipt,
  RotateCcw,
  Trash2,
  User,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import { SEED_MENU_ITEMS } from "@/lib/menu-data";
import type {
  AddressDTO,
  NotificationLogDTO,
  OrderDTO,
  PaymentTransactionDTO,
  ReservationDTO,
} from "@/lib/types";

export default function AccountPage() {
  const router = useRouter();
  const { user, authLoading, favoriteItemIds, addToCart, logout, refreshUser, notify } =
    useApp();

  const [orders, setOrders] = useState<OrderDTO[]>([]);
  const [reservations, setReservations] = useState<ReservationDTO[]>([]);
  const [payments, setPayments] = useState<PaymentTransactionDTO[]>([]);
  const [notifications, setNotifications] = useState<NotificationLogDTO[]>([]);
  const [activeTab, setActiveTab] = useState<
    "orders" | "bookings" | "favorites" | "addresses" | "payments" | "profile"
  >("orders");

  // Profile & Address forms
  const [birthdayInput, setBirthdayInput] = useState("");
  const [newAddress, setNewAddress] = useState({
    label: "Home",
    line1: "",
    landmark: "",
    city: "Bhatapara",
    pincode: "493118",
  });

  const loadAccountData = useCallback(async () => {
    const res = await fetch("/api/auth/me", { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setOrders(data.orders || []);
      setReservations(data.reservations || []);
      setPayments(data.payments || []);
      setNotifications(data.notifications || []);
      if (data.user?.birthday) setBirthdayInput(data.user.birthday.slice(0, 10));
    }
  }, []);

  useEffect(() => {
    if (!authLoading && !user) {
      router.push("/login");
    } else if (user) {
      loadAccountData();
    }
  }, [authLoading, user, router, loadAccountData]);

  const handleSaveBirthday = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/auth/me", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ birthday: birthdayInput }),
    });
    if (res.ok) {
      await refreshUser();
      notify("Profile updated! Birthday treats unlocked for your birth month.");
    }
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/account/addresses", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newAddress),
    });
    const data = await res.json();
    if (!res.ok) {
      notify(data.error || "Invalid address.", "error");
      return;
    }
    setNewAddress({ label: "Home", line1: "", landmark: "", city: "Bengaluru", pincode: "" });
    await refreshUser();
    notify("Address saved!");
  };

  const handleDeleteAddress = async (id: string) => {
    await fetch(`/api/account/addresses?id=${id}`, { method: "DELETE" });
    await refreshUser();
    notify("Address deleted.", "info");
  };

  const handleReorder = (order: OrderDTO) => {
    for (const item of order.items) {
      const found = SEED_MENU_ITEMS.find((m) => m.id === item.menuItemId);
      if (found) {
        addToCart(found, item.quantity, item.customizations ?? []);
      }
    }
    router.push("/checkout");
  };

  if (authLoading || !user) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-16 text-center text-sm text-coffee-500">
        Loading your café account...
      </div>
    );
  }

  const favoriteItems = SEED_MENU_ITEMS.filter((i) => favoriteItemIds.includes(i.id));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Top Profile Banner */}
      <div className="p-6 sm:p-8 rounded-3xl bg-gradient-to-r from-coffee-800 to-coffee-900 text-cream flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-soft">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-caramel text-coffee-950 flex items-center justify-center font-serif text-2xl font-bold">
            {user.name[0]}
          </div>
          <div>
            <h1 className="font-serif text-2xl sm:text-3xl font-bold">{user.name}</h1>
            <p className="text-xs sm:text-sm text-cream-200/80">
              {user.email} {user.phone ? `· ${user.phone}` : ""}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="px-4 py-2.5 rounded-2xl bg-coffee-700/80 border border-caramel/40 flex items-center gap-2">
            <Gift className="w-5 h-5 text-caramel-300" />
            <div>
              <p className="text-[10px] uppercase tracking-wider text-caramel-200">
                Loyalty Balance
              </p>
              <p className="font-bold text-sm">{user.loyaltyPoints} Points (₹{user.loyaltyPoints})</p>
            </div>
          </div>

          {user.role === "ADMIN" && (
            <Link
              href="/admin"
              className="px-4 py-3 rounded-2xl bg-sage-600 hover:bg-sage-700 text-white text-xs font-bold transition"
            >
              Open Admin Dashboard
            </Link>
          )}

          <button
            type="button"
            onClick={async () => {
              await logout();
              router.push("/");
            }}
            className="px-4 py-3 rounded-2xl bg-white/10 hover:bg-white/20 text-cream text-xs font-semibold inline-flex items-center gap-1.5 transition"
          >
            <LogOut className="w-4 h-4" /> Logout
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {[
          { id: "orders", label: `Orders (${orders.length})`, icon: Receipt },
          { id: "bookings", label: `Bookings (${reservations.length})`, icon: CalendarDays },
          { id: "favorites", label: `Favorites (${favoriteItems.length})`, icon: Heart },
          { id: "addresses", label: `Addresses (${user.addresses?.length ?? 0})`, icon: MapPin },
          { id: "payments", label: `Payments (${payments.length})`, icon: CreditCard },
          { id: "profile", label: "Profile & Alerts", icon: User },
        ].map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as typeof activeTab)}
              className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap inline-flex items-center gap-2 transition ${
                activeTab === tab.id
                  ? "bg-coffee-700 text-cream shadow-sm"
                  : "bg-white dark:bg-coffee-900 border border-coffee-200/70 dark:border-coffee-800 text-coffee-700 dark:text-cream"
              }`}
            >
              <Icon className="w-4 h-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      {activeTab === "orders" && (
        <div className="space-y-4">
          {orders.length === 0 ? (
            <div className="p-10 rounded-3xl bg-white dark:bg-coffee-900 text-center space-y-3">
              <p className="text-sm text-coffee-500">You haven&apos;t placed an order yet.</p>
              <Link
                href="/menu"
                className="inline-block px-5 py-2.5 rounded-xl bg-coffee-700 text-cream text-xs font-semibold"
              >
                Order Coffee &amp; Food
              </Link>
            </div>
          ) : (
            orders.map((ord) => (
              <div
                key={ord.id}
                className="p-5 rounded-3xl bg-white dark:bg-coffee-900 border border-coffee-200/70 dark:border-coffee-800 shadow-card flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-caramel-700 dark:text-caramel-300">
                      {ord.orderCode}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-coffee-100 dark:bg-coffee-800">
                      {ord.status}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-sage-100 text-sage-800">
                      {ord.paymentStatus}
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-coffee-800 dark:text-cream">
                    {ord.items.map((i) => `${i.name} ×${i.quantity}`).join(", ")}
                  </p>
                  <p className="text-xs text-coffee-500">
                    ₹{ord.totalAmountInr} · {new Date(ord.createdAt).toLocaleString("en-IN")}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <Link
                    href={`/orders/${ord.orderCode}`}
                    className="px-3.5 py-2 rounded-xl border border-coffee-300 dark:border-coffee-600 text-xs font-semibold hover:bg-coffee-50 dark:hover:bg-coffee-800"
                  >
                    Track / Invoice
                  </Link>
                  <button
                    type="button"
                    onClick={() => handleReorder(ord)}
                    className="px-3.5 py-2 rounded-xl bg-coffee-700 text-cream text-xs font-semibold inline-flex items-center gap-1"
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> Reorder
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {activeTab === "bookings" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {reservations.map((r) => (
            <div
              key={r.id}
              className="p-5 rounded-3xl bg-white dark:bg-coffee-900 border border-coffee-200/70 dark:border-coffee-800 shadow-card space-y-2"
            >
              <div className="flex justify-between items-center">
                <span className="font-mono text-xs font-bold text-caramel-700">
                  {r.bookingCode}
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-sage-100 text-sage-800">
                  {r.status}
                </span>
              </div>
              <h3 className="font-serif text-lg font-bold">
                Table {r.tableNumber} · {r.tableLabel}
              </h3>
              <p className="text-xs text-coffee-600 dark:text-cream-200">
                {r.bookingDate} at {r.bookingTime} · {r.guestCount} Guests ({r.tablePreference})
              </p>
              <Link
                href="/reservations"
                className="inline-block text-xs font-semibold text-caramel-600 underline pt-1"
              >
                Manage / Reschedule
              </Link>
            </div>
          ))}
        </div>
      )}

      {activeTab === "favorites" && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {favoriteItems.map((item) => (
            <div
              key={item.id}
              className="p-4 rounded-2xl bg-white dark:bg-coffee-900 border border-coffee-200/70 dark:border-coffee-800 flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3">
                <img
                  src={item.imageUrl}
                  alt={item.name}
                  className="w-14 h-14 rounded-xl object-cover"
                />
                <div>
                  <p className="font-semibold text-sm">{item.name}</p>
                  <p className="text-xs text-caramel-600 font-bold">₹{item.priceInr}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => addToCart(item, 1)}
                className="px-3 py-2 rounded-xl bg-coffee-700 text-cream text-xs font-semibold"
              >
                Add
              </button>
            </div>
          ))}
        </div>
      )}

      {activeTab === "addresses" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="space-y-3">
            {(user.addresses ?? []).map((addr: AddressDTO) => (
              <div
                key={addr.id}
                className="p-4 rounded-2xl bg-white dark:bg-coffee-900 border border-coffee-200 dark:border-coffee-800 flex items-start justify-between gap-3"
              >
                <div className="text-sm">
                  <span className="px-2 py-0.5 rounded-full bg-caramel-100 text-coffee-800 text-[10px] font-bold uppercase">
                    {addr.label}
                  </span>
                  <p className="font-semibold mt-1">{addr.line1}</p>
                  <p className="text-xs text-coffee-500">
                    {addr.landmark ? `${addr.landmark}, ` : ""}
                    {addr.city} - {addr.pincode}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteAddress(addr.id)}
                  className="text-coffee-400 hover:text-red-500"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>

          <form
            onSubmit={handleAddAddress}
            className="p-6 rounded-3xl bg-white dark:bg-coffee-900 border border-coffee-200 dark:border-coffee-800 space-y-3"
          >
            <h3 className="font-serif text-lg font-bold flex items-center gap-2">
              <Plus className="w-4 h-4 text-caramel-600" /> Add Delivery Address
            </h3>
            <input
              type="text"
              required
              value={newAddress.label}
              onChange={(e) => setNewAddress((a) => ({ ...a, label: e.target.value }))}
              placeholder="Label (Home / Office)"
              className="w-full px-3.5 py-2.5 rounded-xl bg-coffee-50 dark:bg-coffee-800 border border-coffee-200 dark:border-coffee-700 text-sm"
            />
            <input
              type="text"
              required
              value={newAddress.line1}
              onChange={(e) => setNewAddress((a) => ({ ...a, line1: e.target.value }))}
              placeholder="House / Street Address"
              className="w-full px-3.5 py-2.5 rounded-xl bg-coffee-50 dark:bg-coffee-800 border border-coffee-200 dark:border-coffee-700 text-sm"
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                required
                value={newAddress.city}
                onChange={(e) => setNewAddress((a) => ({ ...a, city: e.target.value }))}
                placeholder="City"
                className="px-3.5 py-2.5 rounded-xl bg-coffee-50 dark:bg-coffee-800 border border-coffee-200 dark:border-coffee-700 text-sm"
              />
              <input
                type="text"
                required
                value={newAddress.pincode}
                onChange={(e) => setNewAddress((a) => ({ ...a, pincode: e.target.value }))}
                placeholder="6-digit Pincode"
                className="px-3.5 py-2.5 rounded-xl bg-coffee-50 dark:bg-coffee-800 border border-coffee-200 dark:border-coffee-700 text-sm"
              />
            </div>
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-coffee-700 text-cream text-xs font-semibold"
            >
              Save Address
            </button>
          </form>
        </div>
      )}

      {activeTab === "payments" && (
        <div className="space-y-3">
          {payments.map((txn) => (
            <div
              key={txn.id}
              className="p-4 rounded-2xl bg-white dark:bg-coffee-900 border border-coffee-200 dark:border-coffee-800 flex flex-wrap items-center justify-between gap-3 text-xs"
            >
              <div>
                <p className="font-bold text-sm">₹{txn.amountInr} · {txn.method.replace("_", " ")}</p>
                <p className="font-mono text-coffee-500">
                  Order: {txn.gatewayOrderId} {txn.gatewayPaymentId ? `· PayID: ${txn.gatewayPaymentId}` : ""}
                </p>
              </div>
              <span className="px-3 py-1 rounded-full font-bold bg-sage-100 text-sage-800">
                {txn.status}
              </span>
            </div>
          ))}
        </div>
      )}

      {activeTab === "profile" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <form
            onSubmit={handleSaveBirthday}
            className="p-6 rounded-3xl bg-white dark:bg-coffee-900 border border-coffee-200 dark:border-coffee-800 space-y-4 self-start"
          >
            <h3 className="font-serif text-xl font-bold">Birthday &amp; Rewards Settings</h3>
            <p className="text-xs text-coffee-500">
              Add your birthday to unlock the 30% BIRTHDAYBLISS discount code during your birth month.
            </p>
            <input
              type="date"
              value={birthdayInput}
              onChange={(e) => setBirthdayInput(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-coffee-50 dark:bg-coffee-800 border border-coffee-200 dark:border-coffee-700 text-sm"
            />
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-coffee-700 text-cream text-xs font-semibold"
            >
              Save Profile
            </button>
          </form>

          <div className="p-6 rounded-3xl bg-white dark:bg-coffee-900 border border-coffee-200 dark:border-coffee-800 space-y-3">
            <h3 className="font-serif text-xl font-bold flex items-center gap-2">
              <Bell className="w-5 h-5 text-caramel-600" /> Recent Notifications
            </h3>
            <div className="space-y-2.5 max-h-72 overflow-y-auto">
              {notifications.map((n) => (
                <div
                  key={n.id}
                  className="p-3 rounded-xl bg-coffee-50 dark:bg-coffee-800 text-xs space-y-0.5"
                >
                  <div className="flex justify-between font-bold">
                    <span>{n.title}</span>
                    <span className="text-[10px] text-caramel-600">{n.channel}</span>
                  </div>
                  <p className="text-coffee-600 dark:text-cream-200">{n.message}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
