"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type {
  CartItem,
  MenuItemDTO,
  OrderType,
  SelectedCustomization,
  UserDTO,
} from "@/lib/types";

interface ToastMessage {
  id: string;
  title: string;
  type: "success" | "error" | "info";
}

interface AppContextValue {
  user: UserDTO | null;
  authLoading: boolean;
  favoriteItemIds: string[];
  refreshUser: () => Promise<void>;
  logout: () => Promise<void>;
  toggleFavorite: (menuItemId: string) => Promise<void>;
  cart: CartItem[];
  cartCount: number;
  cartSubtotalInr: number;
  orderType: OrderType;
  setOrderType: (type: OrderType) => void;
  dineInTableNumber: string;
  setDineInTableNumber: (val: string) => void;
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
  addToCart: (
    item: MenuItemDTO,
    quantity?: number,
    customizations?: SelectedCustomization[]
  ) => void;
  updateCartQty: (cartKey: string, delta: number) => void;
  removeFromCart: (cartKey: string) => void;
  clearCart: () => void;
  theme: "light" | "dark";
  toggleTheme: () => void;
  notify: (title: string, type?: "success" | "error" | "info") => void;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

const CART_STORAGE_KEY = "bbc_cart_v1";
const THEME_STORAGE_KEY = "bbc_theme_v1";

function buildCartKey(
  menuItemId: string,
  customizations: SelectedCustomization[] = []
): string {
  if (!customizations.length) return menuItemId;
  const sig = customizations
    .map(
      (g) =>
        `${g.groupName}:${g.selectedOptions
          .map((o) => o.label)
          .sort()
          .join(",")}`
    )
    .sort()
    .join("|");
  return `${menuItemId}::${sig}`;
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserDTO | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [favoriteItemIds, setFavoriteItemIds] = useState<string[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [orderType, setOrderType] = useState<OrderType>("DINE_IN");
  const [dineInTableNumber, setDineInTableNumber] = useState("");
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const notify = useCallback(
    (title: string, type: "success" | "error" | "info" = "success") => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev, { id, title, type }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3600);
    },
    []
  );

  const refreshUser = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as {
          user: UserDTO | null;
          favoriteItemIds?: string[];
        };
        setUser(data.user);
        setFavoriteItemIds(data.favoriteItemIds ?? []);
      }
    } catch {
      // ignore network error
    } finally {
      setAuthLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
    try {
      const savedCart = localStorage.getItem(CART_STORAGE_KEY);
      if (savedCart) setCart(JSON.parse(savedCart));

      const savedTheme = localStorage.getItem(THEME_STORAGE_KEY);
      if (savedTheme === "dark") {
        setTheme("dark");
        document.documentElement.classList.add("dark");
      }
    } catch {
      // ignore storage errors
    }
  }, [refreshUser]);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // ignore
    }
  }, [cart]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = prev === "light" ? "dark" : "light";
      document.documentElement.classList.toggle("dark", next === "dark");
      try {
        localStorage.setItem(THEME_STORAGE_KEY, next);
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const logout = useCallback(async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    setFavoriteItemIds([]);
    notify("Signed out safely.", "info");
  }, [notify]);

  const toggleFavorite = useCallback(
    async (menuItemId: string) => {
      if (!user) {
        notify("Sign in to save your favorite items.", "info");
        return;
      }
      const res = await fetch("/api/account/favorites", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ menuItemId }),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          favoriteItemIds: string[];
          isFavorite: boolean;
        };
        setFavoriteItemIds(data.favoriteItemIds);
        notify(
          data.isFavorite ? "Added to favorites!" : "Removed from favorites.",
          "info"
        );
      }
    },
    [user, notify]
  );

  const addToCart = useCallback(
    (
      item: MenuItemDTO,
      quantity = 1,
      customizations: SelectedCustomization[] = []
    ) => {
      const customizationExtraInr = customizations.reduce(
        (sum, group) =>
          sum +
          group.selectedOptions.reduce((s, o) => s + o.priceDeltaInr, 0),
        0
      );
      const cartKey = buildCartKey(item.id, customizations);

      setCart((prev) => {
        const existingIdx = prev.findIndex((c) => c.cartKey === cartKey);
        if (existingIdx >= 0) {
          const next = [...prev];
          next[existingIdx] = {
            ...next[existingIdx],
            quantity: Math.min(50, next[existingIdx].quantity + quantity),
          };
          return next;
        }
        return [
          ...prev,
          {
            cartKey,
            menuItemId: item.id,
            name: item.name,
            imageUrl: item.imageUrl,
            isVeg: item.isVeg,
            unitPriceInr: item.priceInr,
            quantity,
            customizations,
            customizationExtraInr,
          },
        ];
      });
      notify(`Added ${item.name} to cart`);
    },
    [notify]
  );

  const updateCartQty = useCallback((cartKey: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((c) =>
          c.cartKey === cartKey ? { ...c, quantity: c.quantity + delta } : c
        )
        .filter((c) => c.quantity > 0)
    );
  }, []);

  const removeFromCart = useCallback((cartKey: string) => {
    setCart((prev) => prev.filter((c) => c.cartKey !== cartKey));
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
  }, []);

  const cartCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );

  const cartSubtotalInr = useMemo(
    () =>
      cart.reduce(
        (sum, item) =>
          sum + (item.unitPriceInr + item.customizationExtraInr) * item.quantity,
        0
      ),
    [cart]
  );

  const value: AppContextValue = {
    user,
    authLoading,
    favoriteItemIds,
    refreshUser,
    logout,
    toggleFavorite,
    cart,
    cartCount,
    cartSubtotalInr,
    orderType,
    setOrderType,
    dineInTableNumber,
    setDineInTableNumber,
    isCartOpen,
    setIsCartOpen,
    addToCart,
    updateCartQty,
    removeFromCart,
    clearCart,
    theme,
    toggleTheme,
    notify,
  };

  return (
    <AppContext.Provider value={value}>
      {children}
      {/* Toast Notifications Stack */}
      <div
        aria-live="polite"
        className="fixed top-20 right-4 z-[80] flex flex-col gap-2 pointer-events-none max-w-sm"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`pointer-events-auto rounded-2xl px-4 py-3 text-sm font-medium shadow-lg border backdrop-blur-md transition-all ${
              toast.type === "error"
                ? "bg-red-950/90 text-red-100 border-red-700/50"
                : toast.type === "info"
                ? "bg-coffee-800/95 text-cream border-caramel/40"
                : "bg-sage-600/95 text-white border-sage-400/50"
            }`}
          >
            {toast.title}
          </div>
        ))}
      </div>
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
}
