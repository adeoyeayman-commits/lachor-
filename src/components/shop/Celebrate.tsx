"use client";

import { useEffect, useRef } from "react";
import { Emblem } from "@/components/brand/Emblem";

/**
 * Célébration de la commande confirmée : l'emblème se retourne en grand,
 * une onde verte s'élargit et une pluie de petits losanges LACHOR tombe quelques secondes.
 */
export function Celebrate() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const resize = () => {
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
    };
    resize();
    window.addEventListener("resize", resize);

    const colors = ["#0b3d2a", "#43a077", "#0a0a0a", "#ffffff", "#17603f"];
    const W = () => canvas.width;
    const H = () => canvas.height;
    // Une gerbe qui jaillit de l'emblème, puis une pluie qui tombe du haut de l'écran
    const pieces = Array.from({ length: 160 }, (_, i) => {
      const burst = i < 70;
      return {
        x: burst ? W() / 2 + (Math.random() - 0.5) * 40 * dpr : Math.random() * W(),
        y: burst ? H() * 0.3 : -Math.random() * H() * 0.8,
        vx: (burst ? (Math.random() - 0.5) * 16 : (Math.random() - 0.5) * 2) * dpr,
        vy: (burst ? -Math.random() * 12 - 3 : Math.random() * 2) * dpr,
      s: (5 + Math.random() * 7) * dpr,
      r: Math.random() * Math.PI,
      vr: (Math.random() - 0.5) * 0.3,
      flip: Math.random() * Math.PI * 2,
      c: colors[Math.floor(Math.random() * colors.length)],
      };
    });

    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = now - start;
      ctx.clearRect(0, 0, W(), H());
      const fade = t > 3800 ? Math.max(0, 1 - (t - 3800) / 900) : 1;
      for (const p of pieces) {
        p.vy += 0.16 * dpr;
        p.vx *= 0.985;
        p.vy = Math.min(p.vy * 0.99, 4.5 * dpr); // chute plafonnée : effet « flottant »
        p.x += p.vx;
        p.y += p.vy;
        p.r += p.vr;
        p.flip += 0.12;
        ctx.save();
        ctx.globalAlpha = fade;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.r);
        ctx.scale(Math.cos(p.flip), 1);
        ctx.fillStyle = p.c;
        ctx.strokeStyle = "rgba(10,10,10,0.15)";
        ctx.beginPath(); // petit losange, comme l'emblème
        ctx.moveTo(0, -p.s);
        ctx.lineTo(p.s * 0.8, 0);
        ctx.lineTo(0, p.s);
        ctx.lineTo(-p.s * 0.8, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      if (t < 4800) raf = requestAnimationFrame(tick);
      else ctx.clearRect(0, 0, W(), H());
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <>
      <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none fixed inset-0 z-[80] h-full w-full" />
      <div aria-hidden="true" className="relative mx-auto mb-10 flex h-36 w-36 items-center justify-center md:h-44 md:w-44">
        <span className="celebrate-ring absolute inset-0 rounded-full border-2 border-forest-bright" />
        <span className="celebrate-ring absolute inset-0 rounded-full border border-forest [animation-delay:0.25s]" />
        <span className="absolute inset-3 rounded-full bg-[radial-gradient(closest-side,#17603f,var(--color-forest)_60%,var(--color-forest-dark))] shadow-[0_30px_60px_-20px_rgba(6,36,25,0.7)]" />
        <Emblem className="celebrate-emblem relative h-20 w-auto text-white md:h-24" />
      </div>
    </>
  );
}
