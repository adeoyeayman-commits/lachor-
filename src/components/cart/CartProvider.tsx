"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState } from "react";
import { CART_STORAGE_KEY, cartCount, cartReducer, cartSubtotal } from "@/lib/cart";
import type { CartItem } from "@/lib/types";

type CartContextValue = {
  items: CartItem[];
  /** false tant que le panier n'a pas été relu depuis le navigateur */
  hydrated: boolean;
  count: number;
  subtotal: number;
  lastAdded: CartItem | null;
  add: (item: Omit<CartItem, "key">, maxStock?: number) => void;
  setQty: (key: string, quantity: number) => void;
  remove: (key: string) => void;
  reprice: (prices: Record<string, number>) => void;
  clear: () => void;
  dismissLastAdded: () => void;
};

const CartContext = createContext<CartContextValue | null>(null);

function readStorage(): unknown {
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, dispatch] = useReducer(cartReducer, []);
  const [hydrated, setHydrated] = useState(false);
  const [lastAdded, setLastAdded] = useState<CartItem | null>(null);
  const skipNextWrite = useRef(false);

  // Relit le panier sauvegardé au chargement de la page
  useEffect(() => {
    dispatch({ type: "hydrate", items: readStorage() as CartItem[] });
    setHydrated(true);

    // Synchronise les onglets ouverts en même temps
    const onStorage = (e: StorageEvent) => {
      if (e.key === CART_STORAGE_KEY) {
        skipNextWrite.current = true;
        dispatch({ type: "hydrate", items: readStorage() as CartItem[] });
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  // Sauvegarde à chaque modification
  useEffect(() => {
    if (!hydrated) return;
    if (skipNextWrite.current) {
      skipNextWrite.current = false;
      return;
    }
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Stockage indisponible (navigation privée) : le panier reste en mémoire
    }
  }, [items, hydrated]);

  const add = useCallback((item: Omit<CartItem, "key">, maxStock?: number) => {
    dispatch({ type: "add", item, maxStock });
    setLastAdded({ ...item, key: `${item.productId}|${item.color}|${item.size}` });
  }, []);

  const value = useMemo<CartContextValue>(
    () => ({
      items,
      hydrated,
      count: cartCount(items),
      subtotal: cartSubtotal(items),
      lastAdded,
      add,
      setQty: (key, quantity) => dispatch({ type: "setQty", key, quantity }),
      remove: (key) => dispatch({ type: "remove", key }),
      reprice: (prices) => dispatch({ type: "reprice", prices }),
      clear: () => dispatch({ type: "clear" }),
      dismissLastAdded: () => setLastAdded(null),
    }),
    [items, hydrated, lastAdded, add],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart doit être utilisé dans <CartProvider>");
  return ctx;
}
