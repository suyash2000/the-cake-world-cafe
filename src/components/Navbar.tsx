"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Coffee,
  Moon,
  ShieldCheck,
  ShoppingBag,
  Sun,
  User,
} from "lucide-react";
import { useApp } from "@/context/AppContext";

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/menu", label: "Menu" },
  { href: "/cakes", label: "Cakes" },
  { href: "/reservations", label: "Book a Table" },
  { href: "/menu?order=online", label: "Order Online" },
  { href: "/#offers", label: "Offers" },
  { href: "/#contact", label: "Contact" },
];

export function Navbar() {
  const pathname = usePathname();
  const { user, cartCount, setIsCartOpen, theme, toggleTheme } = useApp();

  return (
    <header className="sticky top-0 z-50 glass-surface border-b border-coffee-200/50 dark:border-coffee-800/70">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 md:h-20 flex items-center justify-between gap-4">
        {/* Café Logo */}
        <Link href="/" className="flex items-center gap-2.5 group shrink-0">
          <div className="w-10 h-10 rounded-2xl bg-coffee-700 text-cream flex items-center justify-center shadow-soft group-hover:scale-105 transition-transform">
            <Coffee className="w-5 h-5 text-caramel-300" />
          </div>
          <div className="leading-tight">
            <span className="font-serif text-lg md:text-xl font-bold tracking-tight text-coffee-800 dark:text-cream block">
              The Cake World
            </span>
            <span className="text-[10px] uppercase tracking-[0.2em] text-caramel-600 dark:text-caramel-300 font-semibold block">
              &amp; Cafe · Bhatapara
            </span>
          </div>
        </Link>

        {/* Desktop Nav Links */}
        <nav className="hidden lg:flex items-center gap-1">
          {NAV_LINKS.map((item) => {
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href.split("?")[0]) &&
                  !item.href.includes("#");
            return (
              <Link
                key={item.label}
                href={item.href}
                className={`px-3.5 py-2 rounded-xl text-sm font-medium transition-colors ${
                  active
                    ? "bg-coffee-700 text-cream"
                    : "text-coffee-700 dark:text-cream-200 hover:bg-coffee-100/70 dark:hover:bg-coffee-800/60"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Actions */}
        <div className="flex items-center gap-2 sm:gap-3">
          {user?.role === "ADMIN" && (
            <Link
              href="/admin"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-sage-500/15 text-sage-700 dark:text-sage-300 border border-sage-500/30 hover:bg-sage-500/25 transition"
            >
              <ShieldCheck className="w-4 h-4" />
              Admin
            </Link>
          )}

          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle dark mode"
            className="p-2.5 rounded-xl bg-coffee-100/70 dark:bg-coffee-800/70 text-coffee-700 dark:text-caramel-300 hover:scale-105 transition"
          >
            {theme === "dark" ? (
              <Sun className="w-4 h-4" />
            ) : (
              <Moon className="w-4 h-4" />
            )}
          </button>

          {user ? (
            <Link
              href="/account"
              className="hidden sm:inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-coffee-100/80 dark:bg-coffee-800/80 text-coffee-800 dark:text-cream text-sm font-medium hover:bg-coffee-200/70 dark:hover:bg-coffee-700 transition"
            >
              <User className="w-4 h-4 text-caramel-600 dark:text-caramel-300" />
              <span className="max-w-[110px] truncate">
                {user.name.split(" ")[0]}
              </span>
            </Link>
          ) : (
            <Link
              href="/login"
              className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-coffee-300 dark:border-coffee-600 text-coffee-800 dark:text-cream text-sm font-semibold hover:bg-coffee-700 hover:text-cream dark:hover:bg-caramel dark:hover:text-coffee-950 transition"
            >
              Login / Sign Up
            </Link>
          )}

          <button
            type="button"
            onClick={() => setIsCartOpen(true)}
            aria-label="Open shopping cart"
            className="relative inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-coffee-700 text-cream hover:bg-coffee-800 shadow-soft transition"
          >
            <ShoppingBag className="w-4 h-4 text-caramel-300" />
            <span className="hidden sm:inline text-sm font-semibold">Cart</span>
            {cartCount > 0 && (
              <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-caramel text-coffee-950 text-xs font-bold flex items-center justify-center">
                {cartCount}
              </span>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
