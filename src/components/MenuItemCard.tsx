"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Heart, Minus, Plus, SlidersHorizontal, Star } from "lucide-react";
import { useApp } from "@/context/AppContext";
import type { MenuItemDTO } from "@/lib/types";
import { CustomizeModal } from "./CustomizeModal";

export function VegIndicator({ isVeg }: { isVeg: boolean }) {
  return (
    <span
      title={isVeg ? "Vegetarian" : "Non-Vegetarian"}
      className={`inline-flex items-center justify-center w-4 h-4 rounded-[4px] border-[1.5px] shrink-0 ${
        isVeg ? "border-emerald-600" : "border-red-600"
      }`}
    >
      <span
        className={`w-2 h-2 rounded-full ${
          isVeg ? "bg-emerald-600" : "bg-red-600"
        }`}
      />
    </span>
  );
}

export function MenuItemCard({ item }: { item: MenuItemDTO }) {
  const { addToCart, cart, updateCartQty, favoriteItemIds, toggleFavorite } = useApp();
  const [showCustomize, setShowCustomize] = useState(false);

  const isFav = favoriteItemIds.includes(item.id);
  const directCartItem = cart.find((c) => c.cartKey === item.id);
  const totalInCart = cart
    .filter((c) => c.menuItemId === item.id)
    .reduce((sum, c) => sum + c.quantity, 0);

  return (
    <>
      <motion.article
        initial={{ opacity: 0, y: 14 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        whileHover={{ y: -4 }}
        transition={{ duration: 0.25 }}
        className="group rounded-3xl bg-white dark:bg-coffee-900 border border-coffee-200/60 dark:border-coffee-800 overflow-hidden shadow-card hover:shadow-soft flex flex-col"
      >
        <div className="relative h-52 overflow-hidden">
          <img
            src={item.imageUrl}
            alt={item.name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-coffee-950/60 via-transparent to-transparent" />

          <div className="absolute top-3 left-3 flex items-center gap-1.5">
            {item.isPopular && (
              <span className="px-2.5 py-1 rounded-full bg-caramel text-coffee-950 text-[11px] font-bold shadow-sm">
                Bestseller
              </span>
            )}
            <span className="px-2.5 py-1 rounded-full bg-coffee-950/75 text-cream text-[11px] font-medium backdrop-blur-sm">
              {item.prepTimeMins} min
            </span>
          </div>

          <button
            type="button"
            onClick={() => toggleFavorite(item.id)}
            aria-label={`Favorite ${item.name}`}
            className="absolute top-3 right-3 w-9 h-9 rounded-full bg-white/90 dark:bg-coffee-900/90 flex items-center justify-center shadow-sm hover:scale-110 transition"
          >
            <Heart
              className={`w-4 h-4 ${
                isFav
                  ? "fill-red-500 text-red-500"
                  : "text-coffee-700 dark:text-cream"
              }`}
            />
          </button>

          <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-white">
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-coffee-950/75 backdrop-blur-sm text-xs font-semibold">
              <Star className="w-3.5 h-3.5 fill-caramel-300 text-caramel-300" />
              {item.rating.toFixed(1)}{" "}
              <span className="text-cream-200/75 font-normal">
                ({item.reviewCount})
              </span>
            </span>
          </div>
        </div>

        <div className="p-5 flex-1 flex flex-col justify-between gap-4">
          <div>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <VegIndicator isVeg={item.isVeg} />
                <h3 className="font-serif text-lg font-bold text-coffee-800 dark:text-cream truncate">
                  {item.name}
                </h3>
              </div>
              <span className="font-bold text-base text-coffee-800 dark:text-caramel-300 shrink-0">
                ₹{item.priceInr}
              </span>
            </div>
            <p className="text-xs sm:text-sm text-coffee-600 dark:text-cream-200/75 mt-2 line-clamp-2 leading-relaxed">
              {item.description}
            </p>
          </div>

          <div className="flex items-center justify-between gap-2 pt-1">
            {item.customizations.length > 0 && (
              <button
                type="button"
                onClick={() => setShowCustomize(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-coffee-200 dark:border-coffee-700 text-xs font-semibold text-coffee-700 dark:text-cream-200 hover:border-caramel transition"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                Customize
              </button>
            )}

            {directCartItem ? (
              <div className="ml-auto inline-flex items-center gap-2 bg-coffee-700 text-cream rounded-xl px-2.5 py-1.5 shadow-sm">
                <button
                  type="button"
                  onClick={() => updateCartQty(directCartItem.cartKey, -1)}
                  aria-label="Decrease quantity"
                  className="p-0.5 hover:text-caramel-300"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="text-sm font-bold min-w-[20px] text-center">
                  {directCartItem.quantity}
                </span>
                <button
                  type="button"
                  onClick={() => updateCartQty(directCartItem.cartKey, 1)}
                  aria-label="Increase quantity"
                  className="p-0.5 hover:text-caramel-300"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => addToCart(item, 1)}
                className="ml-auto inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-coffee-700 hover:bg-coffee-800 text-cream text-xs sm:text-sm font-semibold shadow-sm transition"
              >
                <Plus className="w-4 h-4" />
                Add {totalInCart > 0 ? `(${totalInCart})` : "to Cart"}
              </button>
            )}
          </div>
        </div>
      </motion.article>

      {showCustomize && (
        <CustomizeModal
          item={item}
          onClose={() => setShowCustomize(false)}
          onConfirm={(qty, customizations) => {
            addToCart(item, qty, customizations);
            setShowCustomize(false);
          }}
        />
      )}
    </>
  );
}
