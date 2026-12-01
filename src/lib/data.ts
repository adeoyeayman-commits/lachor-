import "server-only";
import { cache } from "react";
import { DEFAULT_SETTINGS, DEMO_PRODUCTS } from "./defaults";
import { isSupabaseConfigured } from "./env";
import { createPublicClient } from "./supabase/public";
import type { Product, ProductColor, Settings } from "./types";

type ProductRow = Omit<Product, "variants" | "colors"> & {
  colors: unknown;
  product_variants: { color: string; size: string; stock: number }[] | null;
};

const PRODUCT_SELECT =
  "id, slug, name, description, price, images, colors, sizes, is_active, sort_order, product_variants(color, size, stock)";

function parseColors(raw: unknown): ProductColor[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((c): c is Record<string, unknown> => typeof c === "object" && c !== null)
    .map((c) => ({
      name: String(c.name ?? ""),
      hex: String(c.hex ?? "#000000"),
      image: c.image ? String(c.image) : undefined,
    }))
    .filter((c) => c.name);
}

export function toProduct(row: ProductRow): Product {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    description: row.description ?? "",
    price: row.price,
    images: row.images ?? [],
    colors: parseColors(row.colors),
    sizes: row.sizes ?? [],
    is_active: row.is_active,
    sort_order: row.sort_order,
    variants: (row.product_variants ?? []).map((v) => ({ color: v.color, size: v.size, stock: v.stock })),
  };
}

export const getSettings = cache(async (): Promise<Settings> => {
  if (!isSupabaseConfigured) return DEFAULT_SETTINGS;
  const { data, error } = await createPublicClient().from("settings").select("*").eq("id", 1).maybeSingle();
  if (error || !data) {
    if (error) console.error("[settings]", error.message);
    return DEFAULT_SETTINGS;
  }
  return { ...DEFAULT_SETTINGS, ...data } as Settings;
});

export const getProducts = cache(async (): Promise<Product[]> => {
  if (!isSupabaseConfigured) return DEMO_PRODUCTS;
  const { data, error } = await createPublicClient()
    .from("products")
    .select(PRODUCT_SELECT)
    .eq("is_active", true)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });
  if (error) {
    console.error("[products]", error.message);
    return [];
  }
  return (data as unknown as ProductRow[]).map(toProduct);
});

export const getProductBySlug = cache(async (slug: string): Promise<Product | null> => {
  if (!isSupabaseConfigured) return DEMO_PRODUCTS.find((p) => p.slug === slug) ?? null;
  const { data, error } = await createPublicClient()
    .from("products")
    .select(PRODUCT_SELECT)
    .eq("slug", slug)
    .eq("is_active", true)
    .maybeSingle();
  if (error) console.error("[product]", error.message);
  return data ? toProduct(data as unknown as ProductRow) : null;
});

