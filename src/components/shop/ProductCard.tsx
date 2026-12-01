"use client";

import Link from "next/link";
import { useState } from "react";
import { cn, formatPrice } from "@/lib/format";
import { imageForColor, stockForColor, totalStock } from "@/lib/product-utils";
import type { Product } from "@/lib/types";
import { ProductImage } from "./ProductImage";

type Props = {
  product: Product;
  /** Couleur mise en avant (filtre actif) */
  initialColor?: string;
  priority?: boolean;
};

export function ProductCard({ product, initialColor, priority }: Props) {
  const [color, setColor] = useState<string>(
    initialColor && product.colors.some((c) => c.name === initialColor) ? initialColor : product.colors[0]?.name ?? "",
  );
  const href = `/produit/${product.slug}${color ? `?couleur=${encodeURIComponent(color)}` : ""}`;
  const soldOut = totalStock(product) === 0;
  const colorSoldOut = color ? stockForColor(product, color) === 0 : false;

  return (
    <article className="group flex flex-col">
      <Link href={href} className="relative block aspect-square overflow-hidden bg-surface" tabIndex={-1} aria-hidden="true">
        <ProductImage
          src={imageForColor(product, color)}
          alt=""
          priority={priority}
          sizes="(min-width: 1024px) 30vw, 50vw"
          className="transition-transform duration-700 ease-out group-hover:scale-[1.03]"
        />
        {(soldOut || colorSoldOut) && (
          <span className="absolute left-3 top-3 bg-ink px-2 py-1 text-[0.7rem] font-semibold uppercase tracking-[0.12em]">
            Épuisé
          </span>
        )}
      </Link>

      <div className="mt-4 flex flex-1 flex-col gap-3">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <h3 className="text-[0.95rem] font-semibold uppercase tracking-[0.06em]">
            <Link href={href} className="hover:text-fog">
              {product.name}
            </Link>
          </h3>
          <p className="text-sm text-fog">{formatPrice(product.price)}</p>
        </div>

        {product.colors.length > 0 && (
          <div className="flex items-center gap-1" role="group" aria-label={`Couleurs de ${product.name}`}>
            {product.colors.map((c) => (
              <button
                key={c.name}
                type="button"
                onClick={() => setColor(c.name)}
                aria-pressed={color === c.name}
                aria-label={c.name}
                title={c.name}
                className="flex h-8 w-8 items-center justify-center"
              >
                <span
                  className={cn(
                    "block h-4 w-4 rounded-full border transition-[box-shadow]",
                    c.hex.toLowerCase() === "#000000" || c.hex.toLowerCase() === "#000" ? "border-white/40" : "border-white/15",
                    color === c.name && "ring-1 ring-paper ring-offset-2 ring-offset-ink",
                  )}
                  style={{ backgroundColor: c.hex }}
                />
              </button>
            ))}
            <span className="ml-1 text-xs text-smoke">{color}</span>
          </div>
        )}

        <Link href={href} className="btn btn-ghost mt-auto min-h-11 w-full px-3 text-[0.72rem]">
          Voir le produit
        </Link>
      </div>
    </article>
  );
}
