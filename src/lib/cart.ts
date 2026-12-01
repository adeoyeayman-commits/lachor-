import type { CartItem } from "./types";

export const CART_STORAGE_KEY = "lachor.cart.v1";
export const MAX_QTY_PER_LINE = 10;

export type CartAction =
  | { type: "hydrate"; items: CartItem[] }
  | { type: "add"; item: Omit<CartItem, "key">; maxStock?: number }
  | { type: "setQty"; key: string; quantity: number }
  | { type: "remove"; key: string }
  | { type: "reprice"; prices: Record<string, number> }
  | { type: "clear" };

export function lineKey(productId: string, color: string, size: string): string {
  return `${productId}|${color}|${size}`;
}

function clampQty(q: number, max = MAX_QTY_PER_LINE): number {
  if (!Number.isFinite(q)) return 1;
  return Math.max(1, Math.min(Math.floor(q), max, MAX_QTY_PER_LINE));
}

export function cartReducer(state: CartItem[], action: CartAction): CartItem[] {
  switch (action.type) {
    case "hydrate":
      return sanitizeCart(action.items);
    case "add": {
      const key = lineKey(action.item.productId, action.item.color, action.item.size);
      const limit = action.maxStock ?? MAX_QTY_PER_LINE;
      const existing = state.find((i) => i.key === key);
      if (existing) {
        return state.map((i) =>
          i.key === key ? { ...i, quantity: clampQty(i.quantity + action.item.quantity, limit) } : i,
        );
      }
      return [...state, { ...action.item, key, quantity: clampQty(action.item.quantity, limit) }];
    }
    case "setQty":
      return state.map((i) => (i.key === action.key ? { ...i, quantity: clampQty(action.quantity) } : i));
    case "remove":
      return state.filter((i) => i.key !== action.key);
    case "reprice":
      return state.map((i) =>
        action.prices[i.productId] !== undefined ? { ...i, unitPrice: action.prices[i.productId] } : i,
      );
    case "clear":
      return [];
    default:
      return state;
  }
}

/** Nettoie un panier lu depuis le navigateur (données potentiellement corrompues) */
export function sanitizeCart(raw: unknown): CartItem[] {
  if (!Array.isArray(raw)) return [];
  const out: CartItem[] = [];
  for (const r of raw) {
    if (!r || typeof r !== "object") continue;
    const i = r as Partial<CartItem>;
    if (typeof i.productId !== "string" || typeof i.color !== "string" || typeof i.size !== "string") continue;
    out.push({
      key: lineKey(i.productId, i.color, i.size),
      productId: i.productId,
      slug: String(i.slug ?? ""),
      name: String(i.name ?? ""),
      image: String(i.image ?? ""),
      color: i.color,
      size: i.size,
      quantity: clampQty(Number(i.quantity)),
      unitPrice: Math.max(0, Number(i.unitPrice) || 0),
    });
  }
  return out.slice(0, 30);
}

export function cartCount(items: CartItem[]): number {
  return items.reduce((s, i) => s + i.quantity, 0);
}

export function cartSubtotal(items: CartItem[]): number {
  return items.reduce((s, i) => s + i.quantity * i.unitPrice, 0);
}
