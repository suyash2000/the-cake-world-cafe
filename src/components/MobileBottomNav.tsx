"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarDays, Home, ShoppingBag, User, UtensilsCrossed } from "lucide-react";
import { useApp } from "@/context/AppContext";

export function MobileBottomNav() {
  const pathname = usePathname();
  const { cartCount, setIsCartOpen, user } = useApp();

  const items = [
    { href: "/", label: "Home", icon: Home },
    { href: "/menu", label: "Menu", icon: UtensilsCrossed },
    { href: "/reservations", label: "Reserve", icon: CalendarDays },
  ];

  return (
    <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 glass-surface border-t border-coffee-200/70 dark:border-coffee-800 px-2 py-1.5 flex items-center justify-around">
      {items.map((item) => {
        const Icon = item.icon;
        const active =
          item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl text-[11px] font-medium ${
              active
                ? "text-coffee-800 dark:text-caramel-300 font-semibold"
                : "text-coffee-500 dark:text-cream-300/70"
            }`}
          >
            <Icon className="w-5 h-5" />
            <span>{item.label}</span>
          </Link>
        );
      })}

      <button
        type="button"
        onClick={() => setIsCartOpen(true)}
        className="relative flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl text-[11px] font-medium text-coffee-700 dark:text-cream"
      >
        <ShoppingBag className="w-5 h-5" />
        <span>Cart</span>
        {cartCount > 0 && (
          <span className="absolute -top-0.5 right-1.5 min-w-[17px] h-[17px] px-1 rounded-full bg-caramel text-coffee-950 text-[10px] font-bold flex items-center justify-center">
            {cartCount}
          </span>
        )}
      </button>

      <Link
        href={user ? "/account" : "/login"}
        className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl text-[11px] font-medium ${
          pathname.startsWith("/account") || pathname.startsWith("/login")
            ? "text-coffee-800 dark:text-caramel-300 font-semibold"
            : "text-coffee-500 dark:text-cream-300/70"
        }`}
      >
        <User className="w-5 h-5" />
        <span>{user ? "Account" : "Sign In"}</span>
      </Link>
    </nav>
  );
}
