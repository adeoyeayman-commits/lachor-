"use client";

import Link from "next/link";
import { useState } from "react";
import { cn, formatPrice } from "@/lib/format";
import { galleryImages, totalStock } from "@/lib/product-utils";
import type { Product } from "@/lib/types";
import { ProductImage } from "./ProductImage";

/** Arche peu profonde : ne coupe pas les manches des photos carrées */
const ARCH = { borderRadius: "50% 50% 0 0 / 24% 24% 0 0" };

/**
 * Sélecteur du drop : on choisit un modèle (Black, White…), la photo change dans l'arche,
 * et l'on peut basculer entre le devant et le dos.
 */
export function DropPicker({ products, intro }: { products: Product[]; intro: string }) {
  const [index, setIndex] = useState(0);
  const [side, setSide] = useState(0);
  const current = products[index];
  const images = galleryImages(current);
  const hasBack = images.length > 1;
  const soldOut = totalStock(current) === 0;

  const choose = (i: number) => {
    setIndex(i);
    setSide(0);
  };

  return (
    <div className="grid gap-10 md:grid-cols-12 md:items-center md:gap-16">
      {/* Arche */}
      <div className="md:order-2 md:col-span-7">
        <div className="relative mx-auto aspect-square w-full max-w-[640px] overflow-hidden bg-surface" style={ARCH}>
          {products.map((p, pi) =>
            galleryImages(p).slice(0, 2).map((src, si) => (
              <div
                key={src}
                className={cn(
                  "absolute inset-0 transition-opacity duration-500 ease-out",
                  pi === index && si === side ? "opacity-100" : "opacity-0",
                )}
                aria-hidden={!(pi === index && si === side)}
              >
                <ProductImage
                  src={src}
                  alt={`${p.name}, ${si === 0 ? "devant" : "dos"}`}
                  sizes="(min-width: 768px) 55vw, 100vw"
                  priority={pi === 0 && si === 0}
                />
              </div>
            )),
          )}
          {soldOut && (
            <span className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-ink px-3 py-1 text-xs font-semibold uppercase tracking-[0.12em]">
              Épuisé
            </span>
          )}
        </div>
        {hasBack && (
          <div className="mt-4 flex justify-center gap-1" role="group" aria-label="Vue du T-shirt">
            {["Devant", "Dos"].map((label, i) => (
              <button
                key={label}
                type="button"
                onClick={() => setSide(i)}
                aria-pressed={side === i}
                className={cn(
                  "min-h-10 border px-5 text-[0.75rem] font-semibold uppercase tracking-[0.12em] transition-colors",
                  side === i ? "border-paper bg-paper text-ink" : "border-line text-fog hover:text-paper",
                )}
              >
                {label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Choix */}
      <div className="md:order-1 md:col-span-5">
        <p className="max-w-sm text-fog">{intro}</p>
        <ul className="mt-8 divide-y divide-line border-y border-line" role="list">
          {products.map((p, i) => {
            const swatch = p.colors[0]?.hex ?? "#000000";
            const active = i === index;
            return (
              <li key={p.id}>
                <button
                  type="button"
                  onClick={() => choose(i)}
                  aria-pressed={active}
                  className={cn(
                    "flex min-h-16 w-full items-center gap-4 py-4 text-left transition-colors",
                    active ? "text-paper" : "text-fog hover:text-paper",
                  )}
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      "h-6 w-6 shrink-0 rounded-full border border-white/40 transition-shadow",
                      active && "ring-1 ring-paper ring-offset-4 ring-offset-ink",
                    )}
                    style={{ backgroundColor: swatch }}
                  />
                  <span className="flex-1 font-display text-[clamp(1.25rem,2.4vw,1.9rem)] uppercase leading-none">
                    {p.name}
                  </span>
                  <span className="shrink-0 text-sm tabular-nums">{formatPrice(p.price)}</span>
                </button>
              </li>
            );
          })}
        </ul>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Link href={`/produit/${current.slug}`} className="btn btn-primary">
            Voir ce modèle
          </Link>
          <Link href="/collection" className="btn btn-ghost">
            Toute la collection
          </Link>
        </div>
      </div>
    </div>
  );
}
