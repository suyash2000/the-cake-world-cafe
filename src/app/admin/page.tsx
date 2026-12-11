"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  BarChart3,
  CalendarCheck,
  Check,
  Download,
  IndianRupee,
  Plus,
  RefreshCw,
  ShieldAlert,
  Trash2,
  Upload,
  Utensils,
  X,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import { DashboardSkeleton } from "@/components/Skeletons";
import type {
  CouponDTO,
  MenuCategoryDTO,
  MenuItemDTO,
  OrderDTO,
  OrderStatus,
  PaymentTransactionDTO,
  ReservationDTO,
  UserDTO,
} from "@/lib/types";

interface AdminOverviewData {
  kpis: {
    totalOrders: number;
    todaysRevenueInr: number;
    totalRevenueInr: number;
    totalReservations: number;
    pendingOrders: number;
    completedOrders: number;
    availableTables: number;
    totalTables: number;
  };
  popularMenuItems: { name: string; count: number; revenueInr: number }[];
  categories: MenuCategoryDTO[];
  menuItems: MenuItemDTO[];
  orders: OrderDTO[];
  reservations: ReservationDTO[];
  transactions: PaymentTransactionDTO[];
  coupons: CouponDTO[];
  customers: UserDTO[];
  merchantSettings: {
    merchantName: string;
    merchantUpiVpa: string;
    accountHolderName: string;
    bankName: string;
    ifscCode?: string;
  };
}

export default function AdminDashboardPage() {
  const { user, authLoading, notify } = useApp();
  const [data, setData] = useState<AdminOverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<
    "overview" | "orders" | "menu" | "reservations" | "payments" | "coupons"
  >("overview");

  // New Menu Item Form
  const [newItem, setNewItem] = useState({
    categoryId: "cat-coffee",
    name: "",
    description: "",
    priceInr: 199,
    imageUrl: "/images/category-coffee.jpg",
    isVeg: true,
    isPopular: false,
  });

  // New Coupon Form
  const [newCoupon, setNewCoupon] = useState({
    code: "",
    title: "",
    description: "",
    discountType: "PERCENTAGE" as "PERCENTAGE" | "FLAT",
    discountValue: 15,
    minOrderInr: 250,
  });

  const [upiSettings, setUpiSettings] = useState({
    merchantName: "Brew & Bliss Cafe",
    merchantUpiVpa: "brewandbliss@razorpay",
    accountHolderName: "Brew & Bliss Cafe Hospitality Pvt. Ltd.",
    bankName: "HDFC Bank (Merchant Settlement)",
    ifscCode: "",
  });

  const loadOverview = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/overview", { cache: "no-store" });
      if (res.ok) {
        const json = (await res.json()) as AdminOverviewData;
        setData(json);
        if (json.merchantSettings) {
          setUpiSettings({
            merchantName: json.merchantSettings.merchantName,
            merchantUpiVpa: json.merchantSettings.merchantUpiVpa,
            accountHolderName: json.merchantSettings.accountHolderName,
            bankName: json.merchantSettings.bankName,
            ifscCode: json.merchantSettings.ifscCode || "",
          });
        }
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!authLoading && user?.role === "ADMIN") {
      loadOverview();
    } else if (!authLoading) {
      setLoading(false);
    }
  }, [authLoading, user, loadOverview]);

  const handleOrderStatus = async (orderId: string, status: OrderStatus) => {
    const res = await fetch(`/api/admin/orders/${orderId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      notify(`Order updated to ${status}`);
      loadOverview();
    }
  };

  const handleReservationStatus = async (
    id: string,
    status: "CONFIRMED" | "REJECTED" | "SEATED" | "COMPLETED"
  ) => {
    const res = await fetch(`/api/admin/reservations/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      notify(`Reservation marked ${status}`);
      loadOverview();
    }
  };

  const handleRefund = async (txn: PaymentTransactionDTO) => {
    const res = await fetch("/api/admin/refunds", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        transactionId: txn.id,
        amountInr: txn.amountInr,
        reason: "Admin initiated refund",
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      notify(json.error || "Refund failed.", "error");
      return;
    }
    notify(`Refunded ₹${txn.amountInr} successfully.`);
    loadOverview();
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const formData = new FormData();
    formData.append("file", file);
    const res = await fetch("/api/admin/upload", { method: "POST", body: formData });
    const json = await res.json();
    if (res.ok && json.url) {
      setNewItem((prev) => ({ ...prev, imageUrl: json.url }));
      notify("Food image uploaded!");
    } else {
      notify(json.error || "Upload failed.", "error");
    }
  };

  const handleCreateMenuItem = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/menu", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newItem),
    });
    const json = await res.json();
    if (!res.ok) {
      notify(json.error || "Failed to add item.", "error");
      return;
    }
    setNewItem({
      categoryId: "cat-coffee",
      name: "",
      description: "",
      priceInr: 199,
      imageUrl: "/images/category-coffee.jpg",
      isVeg: true,
      isPopular: false,
    });
    notify("Menu item added!");
    loadOverview();
  };

  const handleDeleteMenuItem = async (id: string) => {
    const res = await fetch(`/api/menu/${id}`, { method: "DELETE" });
    if (res.ok) {
      notify("Menu item removed.", "info");
      loadOverview();
    }
  };

  const handleToggleItemAvailability = async (item: MenuItemDTO) => {
    await fetch(`/api/menu/${item.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isAvailable: !item.isAvailable }),
    });
    loadOverview();
  };

  const handleCreateCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/coupons", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newCoupon),
    });
    if (res.ok) {
      setNewCoupon({
        code: "",
        title: "",
        description: "",
        discountType: "PERCENTAGE",
        discountValue: 15,
        minOrderInr: 250,
      });
      notify("Coupon created!");
      loadOverview();
    }
  };

  const handleExportSalesCsv = () => {
    if (!data) return;
    const rows = [
      ["Order Code", "Customer", "Type", "Status", "Payment", "Subtotal", "Tax", "Total INR", "Created At"],
      ...data.orders.map((o) => [
        o.orderCode,
        o.customerName,
        o.orderType,
        o.status,
        o.paymentStatus,
        String(o.subtotalInr),
        String(o.taxInr),
        String(o.totalAmountInr),
        o.createdAt,
      ]),
    ];
    const csv = rows.map((r) => r.map((v) => `"${v}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `brew-and-bliss-sales-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (authLoading || loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-10">
        <DashboardSkeleton />
      </div>
    );
  }

  if (!user || user.role !== "ADMIN") {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-4">
        <ShieldAlert className="w-12 h-12 text-caramel-600 mx-auto" />
        <h1 className="font-serif text-3xl font-bold text-coffee-800 dark:text-cream">
          Admin Owner Access Required
        </h1>
        <p className="text-sm text-coffee-600 dark:text-cream-200">
          Sign in with the Café Owner Admin account (`admin@brewandbliss.in`) to manage orders, tables, menu items, and UPI refunds.
        </p>
        <Link
          href="/login"
          className="inline-block px-6 py-3 rounded-2xl bg-coffee-700 text-cream font-semibold text-sm"
        >
          Go to Login
        </Link>
      </div>
    );
  }

  if (!data) return null;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-[0.2em] text-caramel-600 dark:text-caramel-300">
            Café Operations Command Center
          </span>
          <h1 className="font-serif text-3xl sm:text-4xl font-bold text-coffee-800 dark:text-cream">
            Brew &amp; Bliss Admin Dashboard
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExportSalesCsv}
            className="px-4 py-2.5 rounded-xl bg-sage-600 hover:bg-sage-700 text-white text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Download className="w-4 h-4" /> Export Sales CSV
          </button>
          <button
            type="button"
            onClick={loadOverview}
            className="px-3.5 py-2.5 rounded-xl border border-coffee-300 dark:border-coffee-700 text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <RefreshCw className="w-4 h-4" /> Refresh
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {[
          { label: "Today's Revenue", val: `₹${data.kpis.todaysRevenueInr}`, icon: IndianRupee },
          { label: "Total Orders", val: data.kpis.totalOrders, icon: Utensils },
          { label: "Pending Orders", val: data.kpis.pendingOrders, icon: BarChart3 },
          { label: "Completed", val: data.kpis.completedOrders, icon: Check },
          { label: "Reservations", val: data.kpis.totalReservations, icon: CalendarCheck },
          {
            label: "Tables Free",
            val: `${data.kpis.availableTables}/${data.kpis.totalTables}`,
            icon: CalendarCheck,
          },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.label}
              className="p-4 rounded-2xl bg-white dark:bg-coffee-900 border border-coffee-200/70 dark:border-coffee-800 shadow-card space-y-1.5"
            >
              <div className="flex items-center justify-between text-coffee-500">
                <span className="text-[11px] font-semibold uppercase">{kpi.label}</span>
                <Icon className="w-4 h-4 text-caramel-600" />
              </div>
              <p className="font-serif text-2xl font-bold text-coffee-800 dark:text-cream">
                {kpi.val}
              </p>
            </div>
          );
        })}
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {(
          [
            ["overview", "Popular & Customers"],
            ["orders", `Orders (${data.orders.length})`],
            ["menu", `Menu (${data.menuItems.length})`],
            ["reservations", `Reservations (${data.reservations.length})`],
            ["payments", `UPI Payments (${data.transactions.length})`],
            ["coupons", `Coupons (${data.coupons.length})`],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap transition ${
              tab === id
                ? "bg-coffee-700 text-cream shadow-sm"
                : "bg-white dark:bg-coffee-900 border border-coffee-200/70 dark:border-coffee-800"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* OVERVIEW */}
      {tab === "overview" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="p-6 rounded-3xl bg-white dark:bg-coffee-900 border border-coffee-200/70 dark:border-coffee-800 space-y-4">
            <h2 className="font-serif text-xl font-bold">Popular Menu Items</h2>
            {data.popularMenuItems.length === 0 ? (
              <p className="text-xs text-coffee-500">No item sales recorded yet.</p>
            ) : (
              <div className="space-y-3">
                {data.popularMenuItems.map((item) => (
                  <div key={item.name} className="space-y-1">
                    <div className="flex justify-between text-xs font-semibold">
                      <span>{item.name}</span>
                      <span>{item.count} sold · ₹{item.revenueInr}</span>
                    </div>
                    <div className="h-2.5 rounded-full bg-coffee-100 dark:bg-coffee-800 overflow-hidden">
                      <div
                        className="h-full bg-caramel rounded-full"
                        style={{ width: `${Math.min(100, item.count * 20)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="p-6 rounded-3xl bg-white dark:bg-coffee-900 border border-coffee-200/70 dark:border-coffee-800 space-y-4">
            <h2 className="font-serif text-xl font-bold">Registered Customers ({data.customers.length})</h2>
            <div className="space-y-2.5 max-h-72 overflow-y-auto">
              {data.customers.map((c) => (
                <div
                  key={c.id}
                  className="p-3 rounded-xl bg-coffee-50 dark:bg-coffee-800 flex items-center justify-between text-xs"
                >
                  <div>
                    <p className="font-bold">{c.name}</p>
                    <p className="text-coffee-500">{c.email} · {c.phone || "No phone"}</p>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-caramel-100 text-coffee-800 font-bold">
                    {c.loyaltyPoints} pts
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ORDERS */}
      {tab === "orders" && (
        <div className="space-y-3">
          {data.orders.map((ord) => (
            <div
              key={ord.id}
              className="p-5 rounded-2xl bg-white dark:bg-coffee-900 border border-coffee-200/70 dark:border-coffee-800 flex flex-wrap items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold text-caramel-700">
                    {ord.orderCode}
                  </span>
                  <span className="text-xs px-2 py-0.5 rounded-full bg-coffee-100 dark:bg-coffee-800 font-semibold">
                    {ord.orderType}
                  </span>
                  <span className="text-xs px-2 py-0.5 rounded-full bg-sage-100 text-sage-800 font-bold">
                    {ord.paymentStatus}
                  </span>
                </div>
                <p className="text-sm font-bold">
                  {ord.customerName} ({ord.customerPhone}) — ₹{ord.totalAmountInr}
                </p>
                <p className="text-xs text-coffee-500">
                  {ord.items.map((i) => `${i.name} ×${i.quantity}`).join(", ")}
                </p>
              </div>

              <select
                value={ord.status}
                onChange={(e) =>
                  handleOrderStatus(ord.id, e.target.value as OrderStatus)
                }
                className="px-3.5 py-2 rounded-xl bg-coffee-50 dark:bg-coffee-800 border border-coffee-200 dark:border-coffee-700 text-xs font-semibold"
              >
                {["PENDING", "CONFIRMED", "PREPARING", "READY", "COMPLETED", "CANCELLED"].map(
                  (st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  )
                )}
              </select>
            </div>
          ))}
        </div>
      )}

      {/* MENU */}
      {tab === "menu" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <form
            onSubmit={handleCreateMenuItem}
            className="p-6 rounded-3xl bg-white dark:bg-coffee-900 border border-coffee-200 dark:border-coffee-800 space-y-3 self-start"
          >
            <h2 className="font-serif text-xl font-bold flex items-center gap-2">
              <Plus className="w-4 h-4 text-caramel-600" /> Add Menu Item
            </h2>
            <select
              value={newItem.categoryId}
              onChange={(e) => setNewItem((n) => ({ ...n, categoryId: e.target.value }))}
              className="w-full px-3 py-2.5 rounded-xl bg-coffee-50 dark:bg-coffee-800 border border-coffee-200 dark:border-coffee-700 text-sm"
            >
              {data.categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.icon} {c.name}
                </option>
              ))}
            </select>
            <input
              type="text"
              required
              value={newItem.name}
              onChange={(e) => setNewItem((n) => ({ ...n, name: e.target.value }))}
              placeholder="Dish / Drink Name"
              className="w-full px-3 py-2.5 rounded-xl bg-coffee-50 dark:bg-coffee-800 border border-coffee-200 dark:border-coffee-700 text-sm"
            />
            <textarea
              required
              rows={2}
              value={newItem.description}
              onChange={(e) => setNewItem((n) => ({ ...n, description: e.target.value }))}
              placeholder="Short appetizing description"
              className="w-full px-3 py-2.5 rounded-xl bg-coffee-50 dark:bg-coffee-800 border border-coffee-200 dark:border-coffee-700 text-sm"
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                type="number"
                min={10}
                required
                value={newItem.priceInr}
                onChange={(e) =>
                  setNewItem((n) => ({ ...n, priceInr: Number(e.target.value) }))
                }
                placeholder="Price ₹"
                className="px-3 py-2.5 rounded-xl bg-coffee-50 dark:bg-coffee-800 border border-coffee-200 dark:border-coffee-700 text-sm"
              />
              <label className="flex items-center gap-2 text-xs font-semibold px-3 py-2 rounded-xl bg-coffee-50 dark:bg-coffee-800">
                <input
                  type="checkbox"
                  checked={newItem.isVeg}
                  onChange={(e) => setNewItem((n) => ({ ...n, isVeg: e.target.checked }))}
                />
                Vegetarian
              </label>
            </div>

            <label className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl border border-dashed border-caramel-400 text-xs font-semibold cursor-pointer hover:bg-caramel-50">
              <Upload className="w-4 h-4 text-caramel-600" />
              Upload Food Photo
              <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
            </label>

            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-coffee-700 text-cream text-xs font-bold"
            >
              Add to Menu
            </button>
          </form>

          <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-3">
            {data.menuItems.map((item) => (
              <div
                key={item.id}
                className="p-3.5 rounded-2xl bg-white dark:bg-coffee-900 border border-coffee-200/70 dark:border-coffee-800 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={item.imageUrl}
                    alt={item.name}
                    className="w-12 h-12 rounded-xl object-cover shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="font-semibold text-sm truncate">{item.name}</p>
                    <p className="text-xs text-caramel-600 font-bold">
                      ₹{item.priceInr} · {item.categoryName}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleToggleItemAvailability(item)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold ${
                      item.isAvailable
                        ? "bg-sage-100 text-sage-800"
                        : "bg-red-100 text-red-700"
                    }`}
                  >
                    {item.isAvailable ? "Active" : "Paused"}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteMenuItem(item.id)}
                    className="p-1.5 text-coffee-400 hover:text-red-500"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* RESERVATIONS */}
      {tab === "reservations" && (
        <div className="space-y-3">
          {data.reservations.map((r) => (
            <div
              key={r.id}
              className="p-4 rounded-2xl bg-white dark:bg-coffee-900 border border-coffee-200/70 dark:border-coffee-800 flex flex-wrap items-center justify-between gap-4"
            >
              <div>
                <p className="font-mono text-xs font-bold text-caramel-700">
                  {r.bookingCode} · Table {r.tableNumber} ({r.tablePreference})
                </p>
                <p className="text-sm font-bold">
                  {r.customerName} ({r.guestCount} guests) · {r.bookingDate} at {r.bookingTime}
                </p>
                <p className="text-xs text-coffee-500">
                  {r.mobile} · {r.email}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-coffee-100 dark:bg-coffee-800">
                  {r.status}
                </span>
                <button
                  type="button"
                  onClick={() => handleReservationStatus(r.id, "CONFIRMED")}
                  className="p-2 rounded-xl bg-sage-100 text-sage-800 hover:bg-sage-200"
                  title="Accept / Confirm"
                >
                  <Check className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => handleReservationStatus(r.id, "REJECTED")}
                  className="p-2 rounded-xl bg-red-100 text-red-700 hover:bg-red-200"
                  title="Reject"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* PAYMENTS & REFUNDS */}
      {tab === "payments" && (
        <div className="space-y-6">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const res = await fetch("/api/admin/upi-settings", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(upiSettings),
              });
              const json = await res.json();
              if (!res.ok) {
                notify(json.error || "Failed to save UPI account details.", "error");
                return;
              }
              notify("UPI Scan & Merchant account details updated!");
              loadOverview();
            }}
            className="p-6 rounded-3xl bg-white dark:bg-coffee-900 border border-coffee-200 dark:border-coffee-800 space-y-4"
          >
            <div>
              <h2 className="font-serif text-xl font-bold text-coffee-800 dark:text-cream">
                Merchant UPI Account Details (For QR Code Scan &amp; UPI Apps)
              </h2>
              <p className="text-xs text-coffee-500 dark:text-cream-300/75">
                These details are encoded into every generated UPI QR code and shown on the QR Scan checkout screen.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Merchant Display Name</label>
                <input
                  type="text"
                  required
                  value={upiSettings.merchantName}
                  onChange={(e) =>
                    setUpiSettings((s) => ({ ...s, merchantName: e.target.value }))
                  }
                  className="w-full px-3 py-2.5 rounded-xl bg-coffee-50 dark:bg-coffee-800 border border-coffee-200 dark:border-coffee-700 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Merchant UPI ID (VPA)</label>
                <input
                  type="text"
                  required
                  value={upiSettings.merchantUpiVpa}
                  onChange={(e) =>
                    setUpiSettings((s) => ({ ...s, merchantUpiVpa: e.target.value }))
                  }
                  placeholder="yourmerchant@okicici"
                  className="w-full px-3 py-2.5 rounded-xl bg-coffee-50 dark:bg-coffee-800 border border-coffee-200 dark:border-coffee-700 text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Account Holder Name</label>
                <input
                  type="text"
                  required
                  value={upiSettings.accountHolderName}
                  onChange={(e) =>
                    setUpiSettings((s) => ({ ...s, accountHolderName: e.target.value }))
                  }
                  className="w-full px-3 py-2.5 rounded-xl bg-coffee-50 dark:bg-coffee-800 border border-coffee-200 dark:border-coffee-700 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Settlement Bank Name</label>
                <input
                  type="text"
                  required
                  value={upiSettings.bankName}
                  onChange={(e) =>
                    setUpiSettings((s) => ({ ...s, bankName: e.target.value }))
                  }
                  className="w-full px-3 py-2.5 rounded-xl bg-coffee-50 dark:bg-coffee-800 border border-coffee-200 dark:border-coffee-700 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">IFSC Code (Optional)</label>
                <input
                  type="text"
                  value={upiSettings.ifscCode}
                  onChange={(e) =>
                    setUpiSettings((s) => ({ ...s, ifscCode: e.target.value.toUpperCase() }))
                  }
                  placeholder="HDFC0001234"
                  className="w-full px-3 py-2.5 rounded-xl bg-coffee-50 dark:bg-coffee-800 border border-coffee-200 dark:border-coffee-700 text-sm font-mono uppercase"
                />
              </div>
              <div className="flex items-end">
                <button
                  type="submit"
                  className="w-full py-2.5 px-4 rounded-xl bg-coffee-700 hover:bg-coffee-800 text-cream text-xs font-bold transition"
                >
                  Save UPI Account Details
                </button>
              </div>
            </div>
          </form>

          <div className="space-y-3">
          {data.transactions.map((txn) => (
            <div
              key={txn.id}
              className="p-4 rounded-2xl bg-white dark:bg-coffee-900 border border-coffee-200/70 dark:border-coffee-800 flex flex-wrap items-center justify-between gap-4 text-xs"
            >
              <div>
                <p className="font-bold text-sm">
                  ₹{txn.amountInr} · {txn.method} {txn.upiApp ? `(${txn.upiApp})` : ""}
                </p>
                <p className="font-mono text-coffee-500">
                  Gateway Order: {txn.gatewayOrderId} · Payment ID: {txn.gatewayPaymentId || "Pending"}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="px-3 py-1 rounded-full font-bold bg-sage-100 text-sage-800">
                  {txn.status}
                </span>
                {txn.status === "PAID" && (
                  <button
                    type="button"
                    onClick={() => handleRefund(txn)}
                    className="px-3 py-1.5 rounded-xl bg-red-600/10 text-red-700 font-semibold hover:bg-red-600/20"
                  >
                    Process Refund
                  </button>
                )}
              </div>
            </div>
          ))}
          </div>
        </div>
      )}

      {/* COUPONS */}
      {tab === "coupons" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <form
            onSubmit={handleCreateCoupon}
            className="p-6 rounded-3xl bg-white dark:bg-coffee-900 border border-coffee-200 dark:border-coffee-800 space-y-3 self-start"
          >
            <h2 className="font-serif text-xl font-bold">Create Promo Coupon</h2>
            <input
              type="text"
              required
              value={newCoupon.code}
              onChange={(e) => setNewCoupon((c) => ({ ...c, code: e.target.value.toUpperCase() }))}
              placeholder="Code (e.g. WEEKEND15)"
              className="w-full px-3 py-2.5 rounded-xl bg-coffee-50 dark:bg-coffee-800 border border-coffee-200 dark:border-coffee-700 text-sm font-mono uppercase"
            />
            <input
              type="text"
              required
              value={newCoupon.title}
              onChange={(e) => setNewCoupon((c) => ({ ...c, title: e.target.value }))}
              placeholder="Title"
              className="w-full px-3 py-2.5 rounded-xl bg-coffee-50 dark:bg-coffee-800 border border-coffee-200 dark:border-coffee-700 text-sm"
            />
            <input
              type="text"
              required
              value={newCoupon.description}
              onChange={(e) => setNewCoupon((c) => ({ ...c, description: e.target.value }))}
              placeholder="Description"
              className="w-full px-3 py-2.5 rounded-xl bg-coffee-50 dark:bg-coffee-800 border border-coffee-200 dark:border-coffee-700 text-sm"
            />
            <div className="grid grid-cols-3 gap-2">
              <select
                value={newCoupon.discountType}
                onChange={(e) =>
                  setNewCoupon((c) => ({
                    ...c,
                    discountType: e.target.value as "PERCENTAGE" | "FLAT",
                  }))
                }
                className="px-2.5 py-2.5 rounded-xl bg-coffee-50 dark:bg-coffee-800 border border-coffee-200 dark:border-coffee-700 text-xs"
              >
                <option value="PERCENTAGE">%</option>
                <option value="FLAT">₹ Flat</option>
              </select>
              <input
                type="number"
                min={1}
                value={newCoupon.discountValue}
                onChange={(e) =>
                  setNewCoupon((c) => ({ ...c, discountValue: Number(e.target.value) }))
                }
                placeholder="Value"
                className="px-2.5 py-2.5 rounded-xl bg-coffee-50 dark:bg-coffee-800 border border-coffee-200 dark:border-coffee-700 text-xs"
              />
              <input
                type="number"
                min={0}
                value={newCoupon.minOrderInr}
                onChange={(e) =>
                  setNewCoupon((c) => ({ ...c, minOrderInr: Number(e.target.value) }))
                }
                placeholder="Min ₹"
                className="px-2.5 py-2.5 rounded-xl bg-coffee-50 dark:bg-coffee-800 border border-coffee-200 dark:border-coffee-700 text-xs"
              />
            </div>
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-coffee-700 text-cream text-xs font-bold"
            >
              Create Coupon
            </button>
          </form>

          <div className="space-y-3">
            {data.coupons.map((c) => (
              <div
                key={c.id}
                className="p-4 rounded-2xl bg-white dark:bg-coffee-900 border border-coffee-200 dark:border-coffee-800 flex items-center justify-between gap-3 text-xs"
              >
                <div>
                  <p className="font-mono font-bold text-sm text-caramel-700">{c.code}</p>
                  <p className="font-semibold">{c.title}</p>
                  <p className="text-coffee-500">{c.description}</p>
                </div>
                <span
                  className={`px-2.5 py-1 rounded-full font-bold ${
                    c.isActive ? "bg-sage-100 text-sage-800" : "bg-red-100 text-red-700"
                  }`}
                >
                  {c.isActive ? "Active" : "Disabled"}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
