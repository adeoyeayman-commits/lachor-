"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/format";

/**
 * Couche qui se décale au défilement (vitesse différente du reste) et s'estompe.
 * speed : pixels de décalage pour une hauteur d'écran défilée.
 */
export function Parallax({
  children,
  className,
  speed = 120,
  fade = 0,
}: {
  children: React.ReactNode;
  className?: string;
  speed?: number;
  fade?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      const p = Math.min(1.5, Math.max(0, window.scrollY / window.innerHeight));
      el.style.transform = `translate3d(0,${(p * speed).toFixed(1)}px,0)`;
      if (fade) el.style.opacity = String(Math.max(0, 1 - p * fade).toFixed(3));
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [speed, fade]);

  return (
    <div ref={ref} className={cn("will-change-transform", className)}>
      {children}
    </div>
  );
}
