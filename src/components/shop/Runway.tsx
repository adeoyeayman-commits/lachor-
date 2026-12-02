"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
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

type Slot = { x: number; s: number; blur: number; o: number };

/**
 * Places des mannequins selon leur rang par rapport au look affiché.
 * Rang -1 : look qui vient de sortir (vers la droite) ; 0 : devant ; 1 à 3 : derrière ; 4 : caché au fond.
 * x est exprimé en fraction de la largeur de la scène (centre du mannequin).
 */
const DESKTOP: Slot[] = [
  { x: 0.95, s: 1.12, blur: 0, o: 0 },
  { x: 0.64, s: 1, blur: 0, o: 1 },
  { x: 0.4, s: 0.76, blur: 1.5, o: 0.9 },
  { x: 0.24, s: 0.6, blur: 3, o: 0.65 },
  { x: 0.11, s: 0.48, blur: 4.5, o: 0.4 },
  { x: 0.02, s: 0.4, blur: 6, o: 0 },
];
const MOBILE: Slot[] = [
  { x: 1.02, s: 1.1, blur: 0, o: 0 },
  { x: 0.62, s: 1, blur: 0, o: 1 },
  { x: 0.3, s: 0.72, blur: 0, o: 0.85 },
  { x: 0.12, s: 0.56, blur: 0, o: 0.5 },
  { x: 0.02, s: 0.44, blur: 0, o: 0 },
  { x: -0.05, s: 0.4, blur: 0, o: 0 },
];

/** Interpole la place d'un mannequin pour un rang fractionnaire d ∈ [-1, 4] */
function slotAt(slots: Slot[], d: number): Slot {
  const t = Math.min(4, Math.max(-1, d)) + 1; // 0 … 5
  const i = Math.min(4, Math.floor(t));
  const f = t - i;
  const a = slots[i];
  const b = slots[i + 1];
  return {
    x: a.x + (b.x - a.x) * f,
    s: a.s + (b.s - a.s) * f,
    blur: a.blur + (b.blur - a.blur) * f,
    o: a.o + (b.o - a.o) * f,
  };
}

const pad = (n: number) => String(n).padStart(2, "0");
const mod = (a: number, n: number) => ((a % n) + n) % n;

export function Runway({ looks }: { looks: RunwayLook[] }) {
  const n = looks.length;
  const [index, setIndex] = useState(0);

  const stageRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);
  // Position continue (en nombre de looks) et cible vers laquelle elle glisse
  const pos = useRef(0);
  const target = useRef(0);
  const raf = useRef(0);
  const last = useRef(0);
  const drag = useRef<{ x: number; p: number; t: number; v: number; moved: boolean } | null>(null);
  const reduced = useRef(false);

  /** Place chaque mannequin pour la position courante (écriture directe dans le DOM, sans re-rendu) */
  const paint = useCallback(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const w = stage.clientWidth;
    const desktop = window.innerWidth >= 1024;
    const slots = desktop ? DESKTOP : MOBILE;
    itemRefs.current.forEach((el, j) => {
      if (!el) return;
      let d = mod(j - pos.current, n);
      if (d > n - 1) d -= n;
      if (d > n - 1.5 && n > 2) d -= n; // le look précédent sort par la droite
      const sl = slotAt(slots, d);
      const elW = el.offsetWidth;
      // Les mannequins du fond pivotent légèrement vers le centre : effet de profondeur
      const turn = Math.max(-1, Math.min(4, d)) * (desktop ? 7 : 5);
      el.style.transform = `translate3d(${sl.x * w - elW / 2}px,0,0) rotateY(${turn.toFixed(2)}deg) scale(${sl.s})`;
      el.style.opacity = sl.o.toFixed(3);
      el.style.zIndex = String(Math.round(100 - Math.abs(d) * 10));
      el.style.filter = desktop && sl.blur > 0.2 ? `blur(${sl.blur.toFixed(1)}px)` : "none";
      el.style.pointerEvents = sl.o < 0.05 ? "none" : "auto";
    });
  }, [n]);

  const tick = useCallback(
    (now: number) => {
      const dt = Math.min(0.05, (now - (last.current || now)) / 1000);
      last.current = now;
      if (!drag.current) {
        const diff = target.current - pos.current;
        // Ressort amorti : glisse vite puis se pose en douceur
        pos.current += diff * (1 - Math.exp(-dt * 9));
        if (Math.abs(diff) < 0.0005) pos.current = target.current;
      }
      paint();
      if (drag.current || pos.current !== target.current) {
        raf.current = requestAnimationFrame(tick);
      } else {
        raf.current = 0;
        last.current = 0;
      }
    },
    [paint],
  );

  const run = useCallback(() => {
    if (reduced.current) {
      pos.current = target.current;
      paint();
      return;
    }
    if (!raf.current) raf.current = requestAnimationFrame(tick);
  }, [paint, tick]);

  const goTo = useCallback(
    (t: number) => {
      target.current = t;
      setIndex(mod(Math.round(t), n));
      run();
    },
    [n, run],
  );

  const go = useCallback((dir: 1 | -1) => goTo(Math.round(target.current) + dir), [goTo]);

  useEffect(() => {
    reduced.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    paint();
    const onResize = () => paint();
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("resize", onResize);
      if (raf.current) cancelAnimationFrame(raf.current);
    };
  }, [paint]);

  // Glisser au doigt ou à la souris : les mannequins suivent le geste
  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    drag.current = { x: e.clientX, p: pos.current, t: performance.now(), v: 0, moved: false };
    run();
  };
  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    const stage = stageRef.current;
    if (!d || !stage) return;
    const dx = e.clientX - d.x;
    if (!d.moved && Math.abs(dx) > 6) {
      d.moved = true;
      stage.setPointerCapture(e.pointerId);
    }
    if (!d.moved) return;
    const span = stage.clientWidth * (window.innerWidth >= 1024 ? 0.32 : 0.5);
    const next = d.p - dx / span;
    const now = performance.now();
    const dtt = Math.max(1, now - d.t);
    d.v = 0.8 * d.v + 0.2 * (((next - pos.current) / dtt) * 1000); // looks par seconde
    d.t = now;
    pos.current = next;
  };
  const endDrag = () => {
    const d = drag.current;
    drag.current = null;
    if (!d) return;
    if (!d.moved) {
      run();
      return;
    }
    // Élan : un geste rapide peut avancer de plus d'un look
    const projected = pos.current + Math.max(-2, Math.min(2, d.v * 0.18));
    goTo(Math.round(projected));
  };

  const look = looks[index];

  return (
    <div data-fx-skip className="grid gap-8 lg:grid-cols-12 lg:items-end lg:gap-12">
      {/* Scène */}
      <div className="lg:col-span-8">
        <div
          ref={stageRef}
          role="group"
          data-cursor="drag"
          aria-roledescription="carrousel"
          aria-label={`Look ${pad(index + 1)} sur ${pad(n)}`}
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "ArrowRight") go(1);
            if (e.key === "ArrowLeft") go(-1);
          }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          className="relative h-[clamp(420px,68svh,720px)] cursor-grab touch-pan-y select-none overflow-hidden outline-offset-4 [perspective:1400px] [perspective-origin:62%_70%] active:cursor-grabbing"
        >
          {/* Piste en perspective */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-[-30%] bottom-0 h-[38%] [perspective:600px]">
            <div className="runway-floor absolute inset-0 origin-bottom" />
          </div>
          {/* Lumière et sol */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-[radial-gradient(50%_45%_at_62%_100%,rgba(11,61,42,0.16),transparent_72%)]"
          />
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-[3%] h-px bg-gradient-to-r from-transparent via-black/10 to-transparent" />

          {looks.map((l, j) => (
            <button
              key={l.image}
              ref={(el) => {
                itemRefs.current[j] = el;
              }}
              type="button"
              tabIndex={-1}
              aria-hidden={j !== index}
              onClick={() => {
                if (j === index) return;
                // Chemin le plus court vers le look touché
                let delta = mod(j - Math.round(target.current), n);
                if (delta > n / 2) delta -= n;
                goTo(Math.round(target.current) + delta);
              }}
              className="absolute bottom-0 left-0 aspect-[2/3] h-full origin-bottom opacity-0 will-change-transform"
            >
              <Image
                src={l.image}
                alt={j === index ? l.alt : ""}
                fill
                sizes="(min-width: 1024px) 34vw, 70vw"
                loading={j <= 2 ? "eager" : "lazy"}
                className="pointer-events-none object-contain object-bottom drop-shadow-[0_22px_22px_rgba(0,0,0,0.16)]"
                draggable={false}
              />
            </button>
          ))}
        </div>

        <div className="mt-5 flex items-center justify-between gap-4">
          <p className="text-sm tabular-nums text-muted" aria-live="polite">
            <span className="label">Look</span> <span className="text-forest">{pad(index + 1)}</span> / {pad(n)}
            <span className="ml-3 hidden text-faint sm:inline">Glissez ou utilisez les flèches</span>
          </p>
          <div className="flex gap-2">
            <button type="button" onClick={() => go(-1)} aria-label="Look précédent" className="flex h-12 w-12 items-center justify-center bg-night text-white transition-colors hover:bg-forest">
              <Arrow className="h-5 w-5 rotate-180" />
            </button>
            <button type="button" onClick={() => go(1)} aria-label="Look suivant" className="flex h-12 w-12 items-center justify-center bg-night text-white transition-colors hover:bg-forest">
              <Arrow className="h-5 w-5" />
            </button>
          </div>
        </div>
      </div>

      {/* Le look */}
      <div className="lg:col-span-4">
        <div key={index} className="animate-panel">
          <LookPanel look={look} />
        </div>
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
    <div className="border-t-2 border-forest bg-surface p-5">
      <p className="label text-muted">Le look, vue {look.view === "Dos" ? "de dos" : "de face"}</p>
      <div className="mt-4 flex gap-4">
        <Link href={`/produit/${p.slug}`} className="relative aspect-square w-24 shrink-0 overflow-hidden bg-surface">
          <ProductImage src={thumb} alt={p.name} sizes="96px" />
        </Link>
        <div className="min-w-0">
          <h3 className="title-sm">
            <Link href={`/produit/${p.slug}`} className="hover:text-muted">
              {p.name}
            </Link>
          </h3>
          <p className="mt-2 text-sm text-muted">{formatPrice(p.price)}</p>
          <p className="mt-1 text-sm text-muted">{color}</p>
        </div>
      </div>

      <fieldset className="mt-5">
        <legend className="label">Taille</legend>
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
                  "min-h-11 border text-xs font-medium tracking-[0.1em] transition-colors",
                  out
                    ? "cursor-not-allowed border-line text-faint line-through"
                    : size === s
                      ? "border-forest bg-forest text-white"
                      : "border-line hover:border-fg/60",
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
      <Link href={`/produit/${p.slug}`} className="mt-3 block text-center text-sm text-muted underline underline-offset-4 hover:text-fg">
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
