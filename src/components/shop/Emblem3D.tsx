"use client";

import { useEffect, useRef } from "react";
import { Emblem } from "@/components/brand/Emblem";
import { cn } from "@/lib/format";

const LAYERS = 12; // épaisseur du relief
const PARTICLES = [
  // x %, y %, profondeur (px), taille (px), opacité
  [12, 22, 140, 3, 0.5], [84, 18, 90, 2, 0.45], [70, 70, 160, 3, 0.4], [22, 76, 60, 2, 0.5],
  [50, 12, 200, 2, 0.35], [92, 52, 120, 4, 0.3], [6, 50, 180, 3, 0.35], [38, 88, 100, 2, 0.4],
  [62, 32, -80, 2, 0.3], [30, 40, -120, 3, 0.25], [76, 86, -60, 2, 0.3], [56, 58, 240, 2, 0.45],
] as const;

/**
 * Emblème en relief 3D : suit la souris (ordinateur) ou le glissement du doigt (téléphone),
 * flotte doucement au repos. Les particules, sur plusieurs plans, créent la profondeur.
 */
export function Emblem3D({ title, className }: { title?: string; className?: string }) {
  const sceneRef = useRef<HTMLDivElement>(null);
  const objRef = useRef<HTMLDivElement>(null);
  const dustRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const scene = sceneRef.current;
    const obj = objRef.current;
    const dust = dustRef.current;
    if (!scene || !obj || !dust) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const hero = scene.closest("section") ?? scene;
    let rx = 0;
    let ry = 0;
    let tx = 0;
    let ty = 0;
    let lastInput = 0;
    let drag: { x: number; y: number; ry: number; rx: number } | null = null;
    let raf = 0;
    let visible = true;

    const onMouse = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      tx = -((e.clientY / window.innerHeight) - 0.5) * 34;
      ty = ((e.clientX / window.innerWidth) - 0.5) * 46;
      lastInput = performance.now();
    };
    const onDown = (e: PointerEvent) => {
      if (e.pointerType === "mouse") return;
      drag = { x: e.clientX, y: e.clientY, ry: ty, rx: tx };
    };
    const onMove = (e: PointerEvent) => {
      if (!drag) return;
      ty = Math.max(-55, Math.min(55, drag.ry + (e.clientX - drag.x) * 0.45));
      tx = Math.max(-35, Math.min(35, drag.rx - (e.clientY - drag.y) * 0.3));
      lastInput = performance.now();
    };
    const onUp = () => {
      drag = null;
    };

    const tick = (now: number) => {
      raf = 0;
      // Au repos : léger flottement
      if (!drag && now - lastInput > 2200) {
        tx = Math.sin(now / 2600) * 9;
        ty = Math.sin(now / 1900) * 16;
      }
      rx += (tx - rx) * 0.07;
      ry += (ty - ry) * 0.07;
      obj.style.transform = `rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
      dust.style.transform = `rotateX(${(rx * 0.45).toFixed(2)}deg) rotateY(${(ry * 0.45).toFixed(2)}deg)`;
      if (visible) raf = requestAnimationFrame(tick);
    };

    // N'anime que lorsque la bannière est visible (économie de batterie)
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !raf) raf = requestAnimationFrame(tick);
    });
    io.observe(hero);

    window.addEventListener("pointermove", onMouse, { passive: true });
    hero.addEventListener("pointerdown", onDown as EventListener, { passive: true });
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerup", onUp, { passive: true });
    window.addEventListener("pointercancel", onUp, { passive: true });
    raf = requestAnimationFrame(tick);

    return () => {
      io.disconnect();
      window.removeEventListener("pointermove", onMouse);
      hero.removeEventListener("pointerdown", onDown as EventListener);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div ref={sceneRef} className={cn("relative [perspective:900px]", className)}>
      {/* Particules lumineuses sur plusieurs plans */}
      <div
        ref={dustRef}
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 h-[260%] w-[320%] -translate-x-1/2 -translate-y-1/2 [transform-style:preserve-3d]"
      >
        {PARTICLES.map(([x, y, z, s, o], i) => (
          <span
            key={i}
            className="absolute rounded-full bg-[#9fe3c2] shadow-[0_0_12px_rgba(159,227,194,0.9)]"
            style={{
              left: `${x}%`,
              top: `${y}%`,
              width: s,
              height: s,
              opacity: o,
              transform: `translateZ(${z}px)`,
            }}
          />
        ))}
      </div>

      {/* Emblème en relief */}
      <div ref={objRef} className="relative h-full w-full [transform-style:preserve-3d] will-change-transform">
        {Array.from({ length: LAYERS }).map((_, i) => {
          const back = LAYERS - 1 - i; // du fond vers l'avant
          const shade = Math.round(18 + (i / (LAYERS - 1)) * 40);
          return (
            <Emblem
              key={i}
              className="absolute inset-0 h-full w-full"
              // couches vertes de plus en plus claires vers l'avant
              style={{ transform: `translateZ(${-back * 1.6}px)`, color: `hsl(155 55% ${shade * 0.5}%)` }}
            />
          );
        })}
        <Emblem
          title={title}
          className="absolute inset-0 h-full w-full text-white drop-shadow-[0_0_18px_rgba(159,227,194,0.35)]"
          style={{ transform: "translateZ(1px)" }}
        />
      </div>
    </div>
  );
}
