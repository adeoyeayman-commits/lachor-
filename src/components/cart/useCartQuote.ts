"use client";

import { useEffect, useState } from "react";
import { quoteCart } from "@/actions/order";
import { useCart } from "./CartProvider";

/** Revérifie prix et stocks auprès du serveur dès que le contenu du panier change */
export function useCartQuote() {
  const { items, hydrated, reprice } = useCart();
  const [issues, setIssues] = useState<Record<string, string>>({});
  const [checking, setChecking] = useState(false);
  const signature = items.map((i) => `${i.key}:${i.quantity}`).join(",");

  useEffect(() => {
    if (!hydrated || items.length === 0) {
      setIssues({});
      return;
    }
    let cancelled = false;
    setChecking(true);
    const id = window.setTimeout(async () => {
      try {
        const res = await quoteCart(
          items.map((i) => ({ productId: i.productId, color: i.color, size: i.size, quantity: i.quantity })),
        );
        if (cancelled) return;
        setIssues(res.issues);
        if (Object.keys(res.prices).length) reprice(res.prices);
      } catch {
        // Réseau indisponible : le serveur revérifiera tout au moment de la commande
      } finally {
        if (!cancelled) setChecking(false);
      }
    }, 250);
    return () => {
      cancelled = true;
      window.clearTimeout(id);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated, signature]);

  return { issues, checking };
}
