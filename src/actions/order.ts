"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { DEMO_PRODUCTS } from "@/lib/defaults";
import { isSupabaseConfigured } from "@/lib/env";
import { lineKey } from "@/lib/cart";
import { notifyNewOrder } from "@/lib/notify";
import { createPublicClient } from "@/lib/supabase/public";
import { cartSchema, checkoutSchema, fieldErrors } from "@/lib/validation";

export type CheckoutState = {
  status: "idle" | "error";
  message?: string;
  fields?: Record<string, string>;
};

export type CartQuote = {
  /** Prix actuel de chaque produit (vérifié côté serveur) */
  prices: Record<string, number>;
  /** Problème éventuel par ligne du panier : produit retiré, stock insuffisant… */
  issues: Record<string, string>;
};

type QuoteLine = { productId: string; color: string; size: string; quantity: number };

/** Vérifie les prix et les stocks actuels des articles du panier */
export async function quoteCart(lines: QuoteLine[]): Promise<CartQuote> {
  const parsed = cartSchema.safeParse(lines);
  if (!parsed.success) return { prices: {}, issues: {} };

  const ids = [...new Set(parsed.data.map((l) => l.productId))];
  let products: { id: string; name: string; price: number; colors: { name: string }[]; sizes: string[]; variants: { color: string; size: string; stock: number }[] }[];

  if (!isSupabaseConfigured) {
    products = DEMO_PRODUCTS.filter((p) => ids.includes(p.id));
  } else {
    const { data, error } = await createPublicClient()
      .from("products")
      .select("id, name, price, colors, sizes, product_variants(color, size, stock)")
      .in("id", ids)
      .eq("is_active", true);
    if (error) return { prices: {}, issues: {} };
    products = (data ?? []).map((p) => ({
      id: p.id as string,
      name: p.name as string,
      price: p.price as number,
      colors: (Array.isArray(p.colors) ? p.colors : []) as { name: string }[],
      sizes: (p.sizes ?? []) as string[],
      variants: (p.product_variants ?? []) as { color: string; size: string; stock: number }[],
    }));
  }

  const prices: Record<string, number> = {};
  const issues: Record<string, string> = {};
  for (const line of parsed.data) {
    const key = lineKey(line.productId, line.color, line.size);
    const p = products.find((x) => x.id === line.productId);
    if (!p) {
      issues[key] = "Ce produit n’est plus disponible. Retirez-le du panier.";
      continue;
    }
    prices[p.id] = p.price;
    const v = p.variants.find((x) => x.color === line.color && x.size === line.size);
    if (!v || v.stock <= 0) issues[key] = "Épuisé dans cette couleur et cette taille.";
    else if (v.stock < line.quantity) issues[key] = `Plus que ${v.stock} disponible(s). Réduisez la quantité.`;
  }
  return { prices, issues };
}

// Limite simple anti-abus : 5 tentatives de commande par adresse IP toutes les 10 minutes.
// (Mémoire locale à chaque instance serveur ; la base limite aussi à 3 commandes en attente par numéro.)
const attempts = new Map<string, number[]>();
function rateLimited(ip: string): boolean {
  const now = Date.now();
  const windowMs = 10 * 60 * 1000;
  const recent = (attempts.get(ip) ?? []).filter((t) => now - t < windowMs);
  recent.push(now);
  attempts.set(ip, recent);
  if (attempts.size > 5000) attempts.clear();
  return recent.length > 5;
}

function describeDbError(message: string): string {
  if (message.includes("ORDERS_CLOSED")) return "Les commandes sont fermées pour le moment. Revenez à l’ouverture du drop.";
  if (message.includes("TOO_MANY_ORDERS"))
    return "Vous avez déjà plusieurs commandes en attente avec ce numéro. Nous vous appelons pour les confirmer.";
  if (message.includes("OUT_OF_STOCK")) {
    const [, rest = ""] = message.split("OUT_OF_STOCK:");
    const [name, color, size, available] = rest.split("|");
    const left = Number.parseInt(available ?? "0", 10);
    return left > 0
      ? `${name} (${color}, ${size}) : plus que ${left} disponible(s). Modifiez la quantité dans votre panier.`
      : `${name} (${color}, ${size}) vient d’être épuisé. Retirez-le de votre panier pour continuer.`;
  }
  if (message.includes("PRODUCT_UNAVAILABLE")) return "Un produit de votre panier n’est plus disponible. Retirez-le pour continuer.";
  if (message.includes("INVALID_OPTION")) return "Une couleur ou une taille de votre panier n’existe plus. Retirez l’article et ajoutez-le à nouveau.";
  if (message.includes("INVALID_CUSTOMER")) return "Vérifiez vos informations de livraison.";
  return "La commande n’a pas pu être enregistrée. Réessayez dans un instant.";
}

export async function placeOrder(_prev: CheckoutState, formData: FormData): Promise<CheckoutState> {
  // Champ piège invisible : rempli uniquement par les robots
  if (String(formData.get("website") ?? "") !== "") {
    return { status: "error", message: "La commande n’a pas pu être enregistrée." };
  }

  const customer = checkoutSchema.safeParse({
    name: formData.get("name"),
    phone: formData.get("phone"),
    city: formData.get("city"),
    district: formData.get("district"),
    address: formData.get("address"),
    notes: formData.get("notes") ?? "",
    confirm: formData.get("confirm"),
  });

  let rawItems: unknown = [];
  try {
    rawItems = JSON.parse(String(formData.get("items") ?? "[]"));
  } catch {
    rawItems = [];
  }
  const items = cartSchema.safeParse(rawItems);

  if (!customer.success || !items.success) {
    return {
      status: "error",
      message: !items.success ? "Votre panier est vide ou invalide." : "Certains champs sont à corriger.",
      fields: customer.success ? {} : fieldErrors(customer.error),
    };
  }

  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
  if (rateLimited(ip)) {
    return { status: "error", message: "Trop de tentatives. Patientez quelques minutes avant de réessayer." };
  }

  const secret = process.env.ORDER_SERVER_SECRET;
  if (!isSupabaseConfigured || !secret) {
    return {
      status: "error",
      message:
        "La boutique n’est pas encore reliée à sa base de données : la commande ne peut pas être enregistrée. (Configurez Supabase, voir README.)",
    };
  }

  // place_order_secure n'accepte que les appels portant le secret serveur (inconnu du navigateur)
  const { data, error } = await createPublicClient().rpc("place_order_secure", {
    p_secret: secret,
    p_customer: {
      name: customer.data.name,
      phone: customer.data.phone,
      city: customer.data.city,
      district: customer.data.district,
      address: customer.data.address,
      notes: customer.data.notes,
    },
    // Aucun prix n'est transmis : la base les relit elle-même
    p_items: items.data.map((i) => ({
      product_id: i.productId,
      color: i.color,
      size: i.size,
      quantity: i.quantity,
    })),
  });

  if (error || !data?.token) {
    if (error) console.error("[place_order]", error.message);
    return { status: "error", message: describeDbError(error?.message ?? "") };
  }

  // Prévient l'administrateur sur son téléphone (jamais bloquant, 6 s maximum)
  await notifyNewOrder(String(data.token)).catch(() => {});

  redirect(`/commande/confirmation/${data.token}`);
}

