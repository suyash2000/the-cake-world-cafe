"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CakeSlice,
  Clock,
  Heart,
  Search,
  Sparkles,
  Truck,
} from "lucide-react";
import { MenuItemCard } from "@/components/MenuItemCard";
import { MenuGridSkeleton } from "@/components/Skeletons";
import { SEED_MENU_ITEMS } from "@/lib/menu-data";
import type { MenuItemDTO } from "@/lib/types";

type CakeFilter = "all" | "birthday" | "anniversary" | "designer" | "fusion";

const CAKE_OCCASIONS: { id: CakeFilter; label: string }[] = [
  { id: "all", label: "All Celebration Cakes" },
  { id: "birthday", label: "Birthday Favorites" },
  { id: "anniversary", label: "Anniversary & Heart" },
  { id: "designer", label: "Photo & Kids Theme" },
  { id: "fusion", label: "Premium & Rasmalai" },
];

export default function CakesPage() {
  const [cakes, setCakes] = useState<MenuItemDTO[]>(
    SEED_MENU_ITEMS.filter((i) => i.categorySlug === "cakes")
  );
  const [loading, setLoading] = useState(true);
  const [occasion, setOccasion] = useState<CakeFilter>("all");
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState<"popular" | "price_asc" | "price_desc">("popular");

  useEffect(() => {
    let active = true;
    fetch("/api/menu?category=cakes")
      .then((r) => r.json())
      .then((d) => {
        if (active && Array.isArray(d.items) && d.items.length > 0) {
          setCakes(d.items);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const filteredCakes = useMemo(() => {
    const q = search.trim().toLowerCase();
    let list = cakes.filter((c) => {
      if (q && !c.name.toLowerCase().includes(q) && !c.description.toLowerCase().includes(q)) {
        return false;
      }
      if (occasion === "birthday") {
        return /black forest|butterscotch|pineapple|truffle|kitkat/i.test(c.name);
      }
      if (occasion === "anniversary") {
        return /red velvet|truffle|ferrero|fruit/i.test(c.name);
      }
      if (occasion === "designer") {
        return /photo|kitkat|theme/i.test(c.name);
      }
      if (occasion === "fusion") {
        return /rasmalai|ferrero|fruit/i.test(c.name);
      }
      return true;
    });

    if (sortBy === "price_asc") {
      list = [...list].sort((a, b) => a.priceInr - b.priceInr);
    } else if (sortBy === "price_desc") {
      list = [...list].sort((a, b) => b.priceInr - a.priceInr);
    }
    return list;
  }, [cakes, occasion, search, sortBy]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      {/* Hero Banner */}
      <section className="relative rounded-3xl overflow-hidden bg-coffee-900 text-cream shadow-soft">
        <div className="absolute inset-0">
          <img
            src="/images/celebration-cakes-banner.jpg"
            alt="Celebration Cakes at The Cake World & Cafe Bhatapara"
            className="w-full h-full object-cover opacity-45"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-coffee-950/90 via-coffee-900/80 to-coffee-900/40" />
        </div>

        <div className="relative z-10 p-8 sm:p-12 max-w-3xl space-y-4">
          <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-caramel/25 border border-caramel/40 text-caramel-200 text-xs font-bold uppercase tracking-wider">
            <CakeSlice className="w-3.5 h-3.5" />
            The Cake World &amp; Cafe · Bhatapara Cake Shop
          </span>
          <h1 className="font-serif text-3xl sm:text-5xl font-bold leading-tight">
            Fresh Celebration Cakes{" "}
            <span className="text-caramel-300 italic">Baked Daily</span>
          </h1>
          <p className="text-sm sm:text-base text-cream-200/90 leading-relaxed">
            Order 100% eggless or classic cakes in 0.5 Kg, 1 Kg, and 2 Kg sizes. Same-day &amp; midnight surprise delivery across Sadar Bazaar, Gandhi Mandir Ward, Station Road, and all of Bhatapara.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 text-xs">
            <div className="p-3 rounded-2xl bg-coffee-950/60 border border-coffee-700 flex items-center gap-2.5">
              <Sparkles className="w-4 h-4 text-caramel-300 shrink-0" />
              <span>100% Eggless Available</span>
            </div>
            <div className="p-3 rounded-2xl bg-coffee-950/60 border border-coffee-700 flex items-center gap-2.5">
              <Truck className="w-4 h-4 text-sage-300 shrink-0" />
              <span>Same-Day Bhatapara Delivery</span>
            </div>
            <div className="p-3 rounded-2xl bg-coffee-950/60 border border-coffee-700 flex items-center gap-2.5">
              <Clock className="w-4 h-4 text-caramel-300 shrink-0" />
              <span>Midnight 12 AM Surprise Slot</span>
            </div>
          </div>
        </div>
      </section>

      {/* Filter & Sort Controls */}
      <div className="p-4 rounded-3xl bg-white/85 dark:bg-coffee-900/85 border border-coffee-200/60 dark:border-coffee-800 shadow-card space-y-4">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-coffee-400 absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search Black Forest, Truffle, Rasmalai, Red Velvet, Photo Cake..."
              className="w-full pl-11 pr-4 py-3 rounded-2xl bg-coffee-50 dark:bg-coffee-800 border border-coffee-200 dark:border-coffee-700 text-sm focus:outline-none focus:ring-2 focus:ring-caramel"
            />
          </div>

          <select
            value={sortBy}
            onChange={(e) =>
              setSortBy(e.target.value as "popular" | "price_asc" | "price_desc")
            }
            className="px-4 py-3 rounded-2xl bg-coffee-50 dark:bg-coffee-800 border border-coffee-200 dark:border-coffee-700 text-sm font-medium"
          >
            <option value="popular">Sort: Popular Cakes</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
          </select>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {CAKE_OCCASIONS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setOccasion(tab.id)}
              className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap transition ${
                occasion === tab.id
                  ? "bg-coffee-700 text-cream shadow-sm"
                  : "bg-coffee-100/70 dark:bg-coffee-800 text-coffee-700 dark:text-cream-200 hover:bg-coffee-200/70"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Cake Grid */}
      {loading ? (
        <MenuGridSkeleton count={6} />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredCakes.map((cake) => (
            <MenuItemCard key={cake.id} item={cake} />
          ))}
        </div>
      )}

      {/* Custom Cake Message / Checkout CTA */}
      <div className="p-6 sm:p-8 rounded-3xl bg-coffee-50 dark:bg-coffee-900 border border-caramel-200 dark:border-coffee-700 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="font-serif text-xl font-bold text-coffee-800 dark:text-cream flex items-center gap-2">
            <Heart className="w-5 h-5 text-caramel-600" />
            Custom Cake Name &amp; Photo Message
          </h2>
          <p className="text-xs sm:text-sm text-coffee-600 dark:text-cream-200/80">
            Click <strong>Customize</strong> on any cake to select Weight (0.5 Kg / 1 Kg / 2 Kg), Eggless option, or Midnight Delivery, and enter your custom cake message in Kitchen Notes at Checkout.
          </p>
        </div>
        <Link
          href="/checkout"
          className="px-5 py-3 rounded-2xl bg-coffee-700 hover:bg-coffee-800 text-cream text-xs sm:text-sm font-bold inline-flex items-center gap-2 shrink-0"
        >
          Go to Checkout <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </div>
  );
}
