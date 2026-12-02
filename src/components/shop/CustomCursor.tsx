"use client";

import { useEffect, useRef } from "react";

/**
 * Curseur LACHOR (ordinateur uniquement) : point + anneau qui suit avec inertie.
 * - liens et boutons : l'anneau grossit et passe au vert
 * - [data-cursor="view"] : affiche « Voir » ; [data-cursor="drag"] : affiche « Glisser »
 */
export function CustomCursor() {
  const dot = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const fine = window.matchMedia("(pointer: fine)").matches;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!fine || reduced || !dot.current || !ring.current || !label.current) return;
    const d = dot.current;
    const r = ring.current;
    const l = label.current;
    document.documentElement.classList.add("has-cursor");

    let x = -100;
    let y = -100;
    let rx = -100;
    let ry = -100;
    let raf = 0;
    let shown = false;

    const tick = () => {
      rx += (x - rx) * 0.18;
      ry += (y - ry) * 0.18;
      d.style.transform = `translate3d(${x}px,${y}px,0)`;
      r.style.transform = `translate3d(${rx}px,${ry}px,0)`;
      raf = Math.abs(x - rx) + Math.abs(y - ry) > 0.2 ? requestAnimationFrame(tick) : 0;
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      x = e.clientX;
      y = e.clientY;
      if (!shown) {
        shown = true;
        rx = x;
        ry = y;
        r.dataset.visible = "true";
        d.dataset.visible = "true";
      }
      if (!raf) raf = requestAnimationFrame(tick);
    };
    const onOver = (e: Event) => {
      const t = e.target as HTMLElement | null;
      const tagged = t?.closest<HTMLElement>("[data-cursor]");
      const interactive = t?.closest("a, button, label, select, [role='button']");
      const mode = tagged?.dataset.cursor ?? (interactive ? "link" : "");
      r.dataset.mode = mode;
      l.textContent = mode === "view" ? "Voir" : mode === "drag" ? "Glisser" : "";
    };
    const onLeaveWindow = () => {
      r.dataset.visible = "false";
      d.dataset.visible = "false";
      shown = false;
    };
    const onDown = () => (r.dataset.pressed = "true");
    const onUp = () => (r.dataset.pressed = "false");

    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerover", onOver, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeaveWindow);
    window.addEventListener("pointerdown", onDown, { passive: true });
    window.addEventListener("pointerup", onUp, { passive: true });
    return () => {
      document.documentElement.classList.remove("has-cursor");
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerover", onOver);
      document.documentElement.removeEventListener("pointerleave", onLeaveWindow);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[90] hidden [@media(pointer:fine)]:block">
      <div ref={ring} className="cursor-ring">
        <span ref={label} className="cursor-label" />
      </div>
      <div ref={dot} className="cursor-dot" />
    </div>
  );
}
