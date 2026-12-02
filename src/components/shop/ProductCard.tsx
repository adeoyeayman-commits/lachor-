"use client";

import Link from "next/link";
import { useState } from "react";
import { cn, formatPrice } from "@/lib/format";
import { imageForColor, stockForColor, totalStock } from "@/lib/product-utils";
import type { Product } from "@/lib/types";
import { ProductImage } from "./ProductImage";
import { TiltCard } from "./TiltCard";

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
      <TiltCard>
      <Link href={href} data-cursor="view" className="relative block aspect-square overflow-hidden bg-surface" tabIndex={-1} aria-hidden="true">
        <ProductImage
          src={imageForColor(product, color)}
          alt=""
          priority={priority}
          sizes="(min-width: 1024px) 30vw, 50vw"
          className="transition-transform duration-700 ease-out "
        />
        {(soldOut || colorSoldOut) && (
          <span className="label absolute left-3 top-3 bg-bg px-2 py-1">
            Épuisé
          </span>
        )}
      </Link>
      </TiltCard>

      <div className="mt-5 flex flex-1 flex-col items-center gap-3 text-center">
        <div>
          <h3 className="title-sm">
            <Link href={href} className="hover:text-muted">
              {product.name}
            </Link>
          </h3>
          <p className="mt-1 text-sm text-muted">{formatPrice(product.price)}</p>
        </div>

        {product.colors.length > 0 && (
          <div className="flex items-center justify-center gap-1" role="group" aria-label={`Couleurs de ${product.name}`}>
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
                    c.hex.toLowerCase() === "#ffffff" || c.hex.toLowerCase() === "#fff" ? "border-black/30" : "border-black/10",
                    color === c.name && "ring-1 ring-fg ring-offset-2 ring-offset-bg",
                  )}
                  style={{ backgroundColor: c.hex }}
                />
              </button>
            ))}
            {product.colors.length > 1 && <span className="ml-1 text-xs text-faint">{color}</span>}
          </div>
        )}

        <Link href={href} className="btn btn-ghost mt-auto min-h-11 w-full whitespace-nowrap px-2 text-[0.62rem] tracking-[0.16em] sm:text-[0.7rem] sm:tracking-[0.26em]">
          Voir le produit
        </Link>
      </div>
    </article>
  );
}
