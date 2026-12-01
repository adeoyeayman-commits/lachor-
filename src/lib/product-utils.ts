import type { Product, ProductColor } from "./types";

export function stockFor(product: Product, color: string, size: string): number {
  return product.variants.find((v) => v.color === color && v.size === size)?.stock ?? 0;
}

export function stockForColor(product: Product, color: string): number {
  return product.variants.filter((v) => v.color === color).reduce((s, v) => s + v.stock, 0);
}

export function totalStock(product: Product): number {
  return product.variants.reduce((s, v) => s + v.stock, 0);
}

/** Photo principale à afficher pour une couleur donnée */
export function imageForColor(product: Product, color?: string | null): string {
  const c = color ? product.colors.find((x) => x.name === color) : undefined;
  return c?.image || product.images[0] || "/placeholders/tee-noir.svg";
}

/** Toutes les couleurs distinctes d'une liste de produits (pour le filtre) */
export function collectColors(products: Product[]): ProductColor[] {
  const map = new Map<string, ProductColor>();
  for (const p of products) {
    for (const c of p.colors) {
      const key = c.name.toLowerCase();
      if (!map.has(key)) map.set(key, { name: c.name, hex: c.hex });
    }
  }
  return [...map.values()];
}

/** Galerie : photos du produit + photos propres aux couleurs, sans doublon */
export function galleryImages(product: Product): string[] {
  const all = [...product.images, ...product.colors.map((c) => c.image).filter(Boolean) as string[]];
  const unique = [...new Set(all)];
  return unique.length ? unique : ["/placeholders/tee-noir.svg"];
}

export const LOW_STOCK_THRESHOLD = 5;

export function stockLabel(stock: number): string {
  if (stock <= 0) return "Épuisé";
  if (stock <= LOW_STOCK_THRESHOLD) return `Plus que ${stock} en stock`;
  return "En stock";
}

/**
 * Cartes à afficher dans une grille : avec peu de modèles, une carte par couleur
 * (ex. un seul T-shirt en Noir et Blanc → deux cartes côte à côte).
 */
export function gridEntries(products: Product[], color?: string | null): { product: Product; color?: string }[] {
  if (color || products.length > 2) return products.map((product) => ({ product, color: color ?? undefined }));
  return products.flatMap((product) =>
    product.colors.length > 1 ? product.colors.map((c) => ({ product, color: c.name })) : [{ product }],
  );
}
