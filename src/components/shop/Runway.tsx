"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useRef, useState } from "react";
import { useCart } from "@/components/cart/CartProvider";
import { cn, formatPrice } from "@/lib/format";
import { galleryImages, imageForColor, stockFor } from "@/lib/product-utils";
import type { Product } from "@/lib/types";
import { ProductImage } from "./ProductImage";

export type RunwayLook = {
  image: string;
  alt: string;
  view: string;
  product: Product;
};

/** Place de chaque mannequin selon son rang derrière le look affiché (0 = devant) */
const DESKTOP = [
  { x: 64, s: 1, blur: 0, o: 1 },
  { x: 40, s: 0.76, blur: 1.5, o: 0.9 },
  { x: 24, s: 0.6, blur: 3, o: 0.65 },
  { x: 11, s: 0.48, blur: 4.5, o: 0.4 },
];
const MOBILE = [
  { x: 62, s: 1, blur: 0, o: 1 },
  { x: 30, s: 0.72, blur: 1.5, o: 0.85 },
  { x: 12, s: 0.56, blur: 3, o: 0.55 },
  { x: 2, s: 0.44, blur: 4.5, o: 0 },
];

const pad = (n: number) => String(n).padStart(2, "0");

export function Runway({ looks }: { looks: RunwayLook[] }) {
  const [index, setIndex] = useState(0);
  const n = looks.length;
  const go = useCallback((dir: 1 | -1) => setIndex((i) => (i + dir + n) % n), [n]);
  const startX = useRef<number | null>(null);

  const onPointerDown = (e: React.PointerEvent) => {
    startX.current = e.clientX;
  };
  const onPointerUp = (e: React.PointerEvent) => {
    if (startX.current === null) return;
    const dx = e.clientX - startX.current;
    startX.current = null;
    if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
  };

  const look = looks[index];

  return (
    <div className="grid gap-8 lg:grid-cols-12 lg:items-end lg:gap-12">
      {/* Scène */}
      <div className="lg:col-span-8">
        <div
          role="group"
          aria-roledescription="carrousel"
          aria-label={`Look ${pad(index + 1)} sur ${pad(n)}`}
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "ArrowRight") go(1);
            if (e.key === "ArrowLeft") go(-1);
          }}
          onPointerDown={onPointerDown}
          onPointerUp={onPointerUp}
          onPointerCancel={() => (startX.current = null)}
          className="relative h-[clamp(420px,68svh,720px)] touch-pan-y select-none overflow-hidden outline-offset-4"
        >
          {/* Lumière et sol */}
          <div
            aria-hidden="true"
            className="absolute inset-x-0 bottom-0 h-3/4 bg-[radial-gradient(60%_70%_at_62%_100%,rgba(29,90,65,0.45),transparent_70%)]"
          />
          <div aria-hidden="true" className="absolute inset-x-0 bottom-[3%] h-px bg-gradient-to-r from-transparent via-white/15 to-transparent" />

          {looks.map((l, j) => {
            const d = (j - index + n) % n;
            const exiting = d === n - 1 && n > 2;
            const hidden = !exiting && d > 3;
            return (
              <button
                key={l.image}
                type="button"
                tabIndex={-1}
                aria-hidden={d !== 0}
                onClick={() => d !== 0 && setIndex(j)}
                className={cn(
                  "absolute bottom-0 aspect-[2/3] h-full origin-bottom transition-[transform,opacity,filter] duration-700 ease-[cubic-bezier(0.16,1,0.3,1)]",
                  d === 0 ? "cursor-default" : "cursor-pointer",
                  (hidden || exiting) && "pointer-events-none",
                )}
                style={
                  {
                    zIndex: exiting ? 20 : 10 - d,
                    "--x-d": `${(exiting ? { x: 92 } : DESKTOP[Math.min(d, 3)]).x}%`,
                    "--x-m": `${(exiting ? { x: 96 } : MOBILE[Math.min(d, 3)]).x}%`,
                    "--s-d": exiting ? 1.12 : DESKTOP[Math.min(d, 3)].s,
                    "--s-m": exiting ? 1.12 : MOBILE[Math.min(d, 3)].s,
                    "--o-d": exiting || hidden ? 0 : DESKTOP[Math.min(d, 3)].o,
                    "--o-m": exiting || hidden ? 0 : MOBILE[Math.min(d, 3)].o,
                    "--b": `${exiting ? 0 : DESKTOP[Math.min(d, 3)].blur}px`,
                  } as React.CSSProperties
                }
                data-runway-item
              >
                <Image
                  src={l.image}
                  alt={d === 0 ? l.alt : ""}
                  fill
                  sizes="(min-width: 1024px) 34vw, 70vw"
                  loading={d <= 2 ? "eager" : "lazy"}
                  className="object-contain object-bottom drop-shadow-[0_30px_30px_rgba(0,0,0,0.6)]"
                  draggable={false}
                />
              </button>
            );
          })}
        </div>

        <div className="mt-5 flex items-center justify-between gap-4">
          <p className="text-sm tabular-nums text-fog" aria-live="polite">
            Look <span className="text-paper">{pad(index + 1)}</span> / {pad(n)}
            <span className="ml-3 hidden text-smoke sm:inline">Glissez ou utilisez les flèches</span>
          </p>
          <div className="flex gap-2">
            <button type="button" onClick={() => go(-1)} aria-label="Look précédent" className="flex h-12 w-12 items-center justify-center border border-line hover:border-paper">
              <Arrow className="h-5 w-5 rotate-180" />
            </button>
            <button type="button" onClick={() => go(1)} aria-label="Look suivant" className="flex h-12 w-12 items-center justify-center border border-line hover:border-paper">
              <Arrow className="h-5 w-5" />
            </button>
          </div>
        </div>
      </div>

      {/* Le look */}
      <div className="lg:col-span-4">
        <LookPanel key={index} look={look} />
      </div>
    </div>
  );
}

function LookPanel({ look }: { look: RunwayLook }) {
  const { add } = useCart();
  const p = look.product;
  const color = p.colors[0]?.name ?? "";
  const [size, setSize] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const thumb = look.view === "Dos" ? galleryImages(p)[1] ?? galleryImages(p)[0] : galleryImages(p)[0];

  const onAdd = () => {
    if (!size) {
      setError("Choisissez une taille.");
      return;
    }
    const stock = stockFor(p, color, size);
    if (stock <= 0) return;
    add(
      {
        productId: p.id,
        slug: p.slug,
        name: p.name,
        image: imageForColor(p, color),
        color,
        size,
        quantity: 1,
        unitPrice: p.price,
      },
      stock,
    );
  };

  return (
    <div className="border border-line p-5">
      <p className="text-sm text-fog">Porté ici, vue {look.view === "Dos" ? "de dos" : "de face"}</p>
      <div className="mt-4 flex gap-4">
        <Link href={`/produit/${p.slug}`} className="relative aspect-square w-24 shrink-0 overflow-hidden bg-surface">
          <ProductImage src={thumb} alt={p.name} sizes="96px" />
        </Link>
        <div className="min-w-0">
          <h3 className="font-display text-xl uppercase leading-none">
            <Link href={`/produit/${p.slug}`} className="hover:text-fog">
              {p.name}
            </Link>
          </h3>
          <p className="mt-2 text-sm text-fog">{formatPrice(p.price)}</p>
          <p className="mt-1 text-sm text-fog">{color}</p>
        </div>
      </div>

      <fieldset className="mt-5">
        <legend className="text-sm font-semibold">Taille</legend>
        <div className="mt-2 grid grid-cols-5 gap-1.5">
          {p.sizes.map((s) => {
            const out = stockFor(p, color, s) <= 0;
            return (
              <button
                key={s}
                type="button"
                disabled={out}
                aria-pressed={size === s}
                onClick={() => {
                  setSize(s);
                  setError(null);
                }}
                className={cn(
                  "min-h-11 border text-sm font-semibold transition-colors",
                  out
                    ? "cursor-not-allowed border-line text-smoke line-through"
                    : size === s
                      ? "border-paper bg-paper text-ink"
                      : "border-line hover:border-paper/60",
                )}
              >
                {s}
              </button>
            );
          })}
        </div>
        {error && (
          <p role="alert" className="mt-2 text-sm text-danger">
            {error}
          </p>
        )}
      </fieldset>

      <button type="button" onClick={onAdd} className="btn btn-primary mt-5 w-full">
        Ajouter au panier
      </button>
      <Link href={`/produit/${p.slug}`} className="mt-3 block text-center text-sm text-fog underline underline-offset-4 hover:text-paper">
        Voir le produit
      </Link>
    </div>
  );
}

function Arrow({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className={className} aria-hidden="true">
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  );
}
