"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { cn, formatPrice } from "@/lib/format";
import { galleryImages } from "@/lib/product-utils";
import type { Product } from "@/lib/types";
import { ProductImage } from "./ProductImage";

/**
 * Scène « La pièce » : en faisant défiler la page, le T-shirt tourne en 3D
 * du devant vers le dos, et le texte change avec lui.
 */
export function ScrollTee({ product }: { product: Product }) {
  const wrap = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const shadow = useRef<HTMLDivElement>(null);
  const [side, setSide] = useState<0 | 1>(0);
  const [reduced, setReduced] = useState(false);
  const [front, back] = galleryImages(product);

  useEffect(() => {
    const w = wrap.current;
    const c = card.current;
    const sh = shadow.current;
    if (!w || !c || !sh) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setReduced(true);
      return;
    }
    let raf = 0;
    const update = () => {
      raf = 0;
      const r = w.getBoundingClientRect();
      const total = r.height - window.innerHeight;
      const p = Math.min(1, Math.max(0, -r.top / Math.max(1, total)));
      // 0 → 0,15 : devant posé ; 0,15 → 0,75 : rotation ; 0,75 → 1 : dos posé
      const t = Math.min(1, Math.max(0, (p - 0.15) / 0.6));
      const eased = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      const rot = eased * 180;
      const lift = Math.sin(eased * Math.PI);
      c.style.transform = `rotateY(${rot.toFixed(2)}deg) rotateX(${(lift * 8).toFixed(2)}deg) translateZ(${(lift * 60).toFixed(1)}px)`;
      sh.style.transform = `scaleX(${(1 - lift * 0.35).toFixed(3)})`;
      sh.style.opacity = String((0.55 - lift * 0.25).toFixed(3));
      setSide(rot > 90 ? 1 : 0);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  const texts = [
    { k: "Devant", t: "L’emblème LACHOR, sobre, au centre de la poitrine." },
    { k: "Dos", t: "Le grand visuel « Lachor » encadré, et la devise Consistency over excuses." },
  ];

  return (
    <section
      data-fx-skip
      ref={wrap}
      aria-labelledby="h-piece"
      className={cn("relative bg-night text-white", reduced ? "" : "h-[260svh]")}
    >
      <div className={cn("flex flex-col items-center justify-center overflow-hidden px-5 py-16", reduced ? "" : "sticky top-0 h-svh")}>
        {/* Lumière */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(55%_45%_at_50%_45%,rgba(20,88,61,0.55),transparent_70%)]"
        />

        <h2 id="h-piece" className="title-lg relative text-center">
          La pièce
        </h2>
        <p className="label relative mt-3 text-white/55">{product.name}</p>

        {/* T-shirt en 3D (deux faces) */}
        <div className="relative mt-8 w-[min(72vw,46svh,460px)] [perspective:1200px] md:mt-10">
          <div ref={card} className="relative aspect-square w-full [transform-style:preserve-3d] will-change-transform">
            <div className="absolute inset-0 overflow-hidden bg-surface [backface-visibility:hidden]">
              {front && <ProductImage src={front} alt={`${product.name}, devant`} sizes="460px" />}
            </div>
            <div className="absolute inset-0 overflow-hidden bg-surface [backface-visibility:hidden] [transform:rotateY(180deg)]">
              {back && <ProductImage src={back} alt={`${product.name}, dos`} sizes="460px" />}
            </div>
          </div>
          <div
            ref={shadow}
            aria-hidden="true"
            className="mx-auto mt-6 h-4 w-3/4 rounded-[50%] bg-black opacity-50 blur-md"
          />
        </div>

        {/* Texte qui change avec la face visible */}
        <div className="relative mt-6 grid min-h-[5.5rem] w-full max-w-md place-items-center text-center">
          {texts.map((x, i) => (
            <div
              key={x.k}
              className={cn(
                "col-start-1 row-start-1 transition-all duration-500",
                side === i ? "translate-y-0 opacity-100" : i === 0 ? "-translate-y-3 opacity-0" : "translate-y-3 opacity-0",
              )}
              aria-hidden={side !== i}
            >
              <p className="title-sm text-forest-bright">{x.k}</p>
              <p className="mt-2 text-sm leading-relaxed text-white/75">{x.t}</p>
            </div>
          ))}
        </div>

        <div className="relative mt-4 flex items-center gap-5">
          <span className="text-sm text-white/70">{formatPrice(product.price)}</span>
          <Link href={`/produit/${product.slug}`} className="btn btn-white">
            Voir le t-shirt
          </Link>
        </div>
      </div>
    </section>
  );
}
