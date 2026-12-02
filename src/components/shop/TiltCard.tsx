"use client";

import { useRef } from "react";
import { cn } from "@/lib/format";

/**
 * Carte inclinable en 3D avec reflet de lumière (souris uniquement ;
 * sur téléphone la carte reste à plat pour ne pas gêner le défilement).
 */
export function TiltCard({ children, className, max = 9 }: { children: React.ReactNode; className?: string; max?: number }) {
  const ref = useRef<HTMLDivElement>(null);

  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el || e.pointerType !== "mouse") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width;
    const py = (e.clientY - r.top) / r.height;
    el.style.setProperty("--rx", `${((0.5 - py) * max).toFixed(2)}deg`);
    el.style.setProperty("--ry", `${((px - 0.5) * max).toFixed(2)}deg`);
    el.style.setProperty("--gx", `${(px * 100).toFixed(1)}%`);
    el.style.setProperty("--gy", `${(py * 100).toFixed(1)}%`);
    el.dataset.tilt = "on";
  };
  const onLeave = () => {
    const el = ref.current;
    if (!el) return;
    el.style.setProperty("--rx", "0deg");
    el.style.setProperty("--ry", "0deg");
    el.dataset.tilt = "off";
  };

  return (
    <div className={cn("[perspective:1000px]", className)}>
      <div ref={ref} onPointerMove={onMove} onPointerLeave={onLeave} data-tilt="off" className="tilt-card relative w-full">
        {children}
        <span aria-hidden="true" className="tilt-glare pointer-events-none absolute inset-0" />
      </div>
    </div>
  );
}
