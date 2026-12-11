"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowUpDown, Flame, Leaf, Search, Sparkles, X } from "lucide-react";
import { MenuItemCard } from "@/components/MenuItemCard";
import { MenuGridSkeleton } from "@/components/Skeletons";
import { SEED_CATEGORIES, SEED_MENU_ITEMS } from "@/lib/menu-data";
import type { MenuCategoryDTO, MenuItemDTO } from "@/lib/types";

export default function MenuPage() {
  const [categories, setCategories] = useState<MenuCategoryDTO[]>(SEED_CATEGORIES);
  const [items, setItems] = useState<MenuItemDTO[]>(SEED_MENU_ITEMS);
  const [loading, setLoading] = useState(true);

  const [selectedCategory, setSelectedCategory] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [vegOnly, setVegOnly] = useState(false);
  const [sortBy, setSortBy] = useState("popular");
  const [showSuggestions, setShowSuggestions] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const catParam = params.get("category");
    if (catParam) setSelectedCategory(catParam);
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const qs = new URLSearchParams({
      category: selectedCategory,
      search: searchQuery,
      vegOnly: String(vegOnly),
      sort: sortBy,
    });
    fetch(`/api/menu?${qs.toString()}`)
      .then((r) => r.json())
      .then((data) => {
        if (!active) return;
        if (Array.isArray(data.categories)) setCategories(data.categories);
        if (Array.isArray(data.items)) setItems(data.items);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [selectedCategory, searchQuery, vegOnly, sortBy]);

  const popularStrip = useMemo(
    () => SEED_MENU_ITEMS.filter((i) => i.isPopular).slice(0, 4),
    []
  );

  const searchSuggestions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return SEED_MENU_ITEMS.filter(
      (i) =>
        i.name.toLowerCase().includes(q) ||
        i.categoryName.toLowerCase().includes(q)
    ).slice(0, 5);
  }, [searchQuery]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      {/* Header + Special Offer Banner */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div>
          <span className="text-xs font-bold uppercase tracking-[0.2em] text-caramel-600 dark:text-caramel-300">
            Crafted Fresh Daily
          </span>
          <h1 className="font-serif text-3xl sm:text-5xl font-bold text-coffee-800 dark:text-cream mt-1">
            Café Food &amp; Drinks Menu
          </h1>
          <p className="text-sm text-coffee-600 dark:text-cream-200/80 mt-2 max-w-2xl">
            Customize your espresso milk, spice levels, or toppings, and check out in seconds using Google Pay, PhonePe, Paytm, UPI ID, or QR.
          </p>
        </div>

        <div className="px-5 py-3.5 rounded-2xl bg-gradient-to-r from-coffee-700 to-coffee-800 text-cream flex items-center gap-3 shadow-soft">
          <Sparkles className="w-5 h-5 text-caramel-300 shrink-0" />
          <div className="text-xs">
            <p className="font-bold text-caramel-200">Today&apos;s Offer: Code BLISS20</p>
            <p className="text-cream-200/85">20% off orders above ₹399 + Free Delivery ₹499+</p>
          </div>
        </div>
      </div>

      {/* Popular Picks Strip */}
      {selectedCategory === "all" && !searchQuery && !vegOnly && (
        <section className="space-y-4">
          <div className="flex items-center gap-2 text-sm font-bold text-coffee-800 dark:text-caramel-300">
            <Flame className="w-4 h-4 text-caramel-500" />
            <span>Most Ordered Today</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {popularStrip.map((item) => (
              <div
                key={item.id}
                onClick={() => setSearchQuery(item.name)}
                className="cursor-pointer p-3 rounded-2xl bg-white dark:bg-coffee-900 border border-coffee-200/60 dark:border-coffee-800 flex items-center gap-3 hover:border-caramel transition shadow-sm"
              >
                <img
                  src={item.imageUrl}
                  alt={item.name}
                  className="w-14 h-14 rounded-xl object-cover shrink-0"
                />
                <div className="min-w-0">
                  <p className="font-semibold text-sm text-coffee-800 dark:text-cream truncate">
                    {item.name}
                  </p>
                  <p className="text-xs text-coffee-500 dark:text-cream-300/75">
                    ₹{item.priceInr} · ★ {item.rating}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Search, Veg Toggle, Sort Controls */}
      <div className="p-4 rounded-3xl bg-white/80 dark:bg-coffee-900/80 border border-coffee-200/60 dark:border-coffee-800 shadow-card space-y-4">
        <div className="flex flex-col md:flex-row gap-3">
          {/* Search with Live Suggestions */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-coffee-400 absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onFocus={() => setShowSuggestions(true)}
              onBlur={() => setTimeout(() => setShowSuggestions(false), 180)}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search Espresso, Cheesecake, Masala Chai, Pizza..."
              className="w-full pl-11 pr-10 py-3 rounded-2xl bg-coffee-50 dark:bg-coffee-800 border border-coffee-200 dark:border-coffee-700 text-sm focus:outline-none focus:ring-2 focus:ring-caramel"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-coffee-400 hover:text-coffee-700"
              >
                <X className="w-4 h-4" />
              </button>
            )}

            {showSuggestions && searchSuggestions.length > 0 && (
              <div className="absolute left-0 right-0 top-full mt-1.5 z-30 rounded-2xl bg-white dark:bg-coffee-900 border border-coffee-200 dark:border-coffee-700 shadow-xl overflow-hidden">
                {searchSuggestions.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onMouseDown={() => {
                      setSearchQuery(s.name);
                      setShowSuggestions(false);
                    }}
                    className="w-full px-4 py-2.5 text-left text-sm hover:bg-coffee-50 dark:hover:bg-coffee-800 flex items-center justify-between"
                  >
                    <span className="font-medium text-coffee-800 dark:text-cream">
                      {s.name}{" "}
                      <span className="text-xs text-coffee-400">
                        in {s.categoryName}
                      </span>
                    </span>
                    <span className="text-xs font-bold text-caramel-600">
                      ₹{s.priceInr}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Veg Filter */}
          <button
            type="button"
            onClick={() => setVegOnly((v) => !v)}
            className={`px-4 py-3 rounded-2xl border text-sm font-semibold inline-flex items-center justify-center gap-2 transition ${
              vegOnly
                ? "bg-emerald-600 border-emerald-600 text-white"
                : "bg-coffee-50 dark:bg-coffee-800 border-coffee-200 dark:border-coffee-700 text-coffee-700 dark:text-cream"
            }`}
          >
            <Leaf className="w-4 h-4" />
            Pure Veg Only
          </button>

          {/* Price & Rating Sort */}
          <div className="relative flex items-center">
            <ArrowUpDown className="w-4 h-4 text-coffee-500 absolute left-3.5 pointer-events-none" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              aria-label="Sort menu items"
              className="pl-10 pr-4 py-3 rounded-2xl bg-coffee-50 dark:bg-coffee-800 border border-coffee-200 dark:border-coffee-700 text-sm font-medium text-coffee-800 dark:text-cream"
            >
              <option value="popular">Sort: Popular</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="rating">Customer Rating</option>
            </select>
          </div>
        </div>

        {/* Category Filter Chips */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setSelectedCategory("all")}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap transition ${
              selectedCategory === "all"
                ? "bg-coffee-700 text-cream shadow-sm"
                : "bg-coffee-100/70 dark:bg-coffee-800 text-coffee-700 dark:text-cream-200 hover:bg-coffee-200/70"
            }`}
          >
            All Items
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.slug)}
              className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap inline-flex items-center gap-1.5 transition ${
                selectedCategory === cat.slug
                  ? "bg-coffee-700 text-cream shadow-sm"
                  : "bg-coffee-100/70 dark:bg-coffee-800 text-coffee-700 dark:text-cream-200 hover:bg-coffee-200/70"
              }`}
            >
              <span>{cat.icon}</span>
              <span>{cat.name}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Menu Grid */}
      {loading ? (
        <MenuGridSkeleton count={6} />
      ) : items.length === 0 ? (
        <div className="text-center py-16 rounded-3xl bg-white dark:bg-coffee-900 border border-coffee-200/60 dark:border-coffee-800">
          <p className="font-serif text-2xl font-bold text-coffee-800 dark:text-cream">
            No matching dishes found
          </p>
          <p className="text-sm text-coffee-500 mt-1">
            Try clearing your search or switching category filters.
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedCategory("all");
              setSearchQuery("");
              setVegOnly(false);
            }}
            className="mt-4 px-5 py-2.5 rounded-xl bg-coffee-700 text-cream text-sm font-semibold"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {items.map((item) => (
            <MenuItemCard key={item.id} item={item} />
          ))}
        </div>
      )}
    </div>
  );
}
