"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { cn } from "@/lib/format";
import type { Viewer3DConfig } from "@/lib/viewer3d";
import { createTeeRenderer, type TeeRenderer } from "./tee3d-gl";

type Props = Viewer3DConfig & {
  /** Nom du produit, pour l'accessibilité */
  name: string;
};

const SLICES = 5; // version CSS de secours : couches qui donnent l'épaisseur du tissu
const X_LIMIT = 60; // inclinaison avant / arrière maximale (degrés)
const REST_X = -7; // légère plongée au repos : on voit le T-shirt « posé dans l'air »
const AUTO_SPEED = 22; // rotation automatique avant la première interaction (degrés / s)

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/**
 * T-shirt en lévitation, que l'on fait tourner dans tous les sens.
 * Deux détourages (devant / dos) montés dos à dos, avec une tranche en relief
 * (rendu WebGL, ou version CSS si WebGL n'est pas disponible),
 * une ombre au sol qui suit la hauteur et l'angle, et un éclairage qui varie avec la rotation.
 * Souris, doigt ou clavier (flèches). Respecte « réduire les animations ».
 */
export function Tee3D({ front, back, contour, edge, stage, name }: Props) {
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const glRef = useRef<TeeRenderer | null>(null);
  const [mode, setMode] = useState<"gl" | "css">("gl");
  const floatRef = useRef<HTMLDivElement>(null);
  const objRef = useRef<HTMLDivElement>(null);
  const shadowRef = useRef<HTMLDivElement>(null);
  const shadeF = useRef<HTMLDivElement>(null);
  const shadeB = useRef<HTMLDivElement>(null);
  const glossF = useRef<HTMLDivElement>(null);
  const glossB = useRef<HTMLDivElement>(null);

  const [thickness, setThickness] = useState(16);
  const [side, setSide] = useState<"front" | "back">("front");
  const [touched, setTouched] = useState(false);
  const [ready, setReady] = useState(false);

  // État physique, hors React pour rester fluide
  const s = useRef({
    ry: -28,
    rx: REST_X,
    vy: 0,
    vx: 0,
    target: null as number | null,
    dragging: false,
    touched: false,
    reduced: false,
    lastX: 0,
    lastY: 0,
    lastT: 0,
    side: "front" as "front" | "back",
    kick: () => {},
  });

  // Épaisseur proportionnelle à la taille affichée
  useEffect(() => {
    const el = floatRef.current;
    if (mode !== "css" || !el) return;
    const ro = new ResizeObserver(([e]) => setThickness(Math.max(6, Math.round(e.contentRect.width * 0.018))));
    ro.observe(el);
    return () => ro.disconnect();
  }, [mode]);

  // Rendu WebGL ; en cas d'échec (ancien appareil, contexte perdu), version CSS
  useEffect(() => {
    const canvas = canvasRef.current;
    if (mode !== "gl" || !canvas) return;
    let cancelled = false;
    let ro: ResizeObserver | null = null;
    const onLost = (e: Event) => {
      e.preventDefault();
      glRef.current = null;
      setMode("css");
    };
    canvas.addEventListener("webglcontextlost", onLost);
    createTeeRenderer(canvas, { front, back, contour, edge, dark: stage === "dark" })
      .then((r) => {
        if (cancelled) return r.destroy();
        glRef.current = r;
        ro = new ResizeObserver(() => {
          r.resize();
          s.current.kick();
        });
        ro.observe(canvas);
        setReady(true);
        s.current.kick();
      })
      .catch(() => {
        if (!cancelled) setMode("css");
      });
    return () => {
      cancelled = true;
      ro?.disconnect();
      canvas.removeEventListener("webglcontextlost", onLost);
      glRef.current?.destroy();
      glRef.current = null;
    };
  }, [mode, front, back, contour, edge, stage]);

  // Boucle d'animation (active seulement quand la visionneuse est à l'écran)
  useEffect(() => {
    const st = s.current;
    st.reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const stageEl = stageRef.current;
    if (!stageEl) return;

    let raf = 0;
    let visible = true;
    let prev = performance.now();

    const render = (now: number) => {
      const sh = shadowRef.current;
      if (!sh) return;

      // Lévitation : flottement lent et léger balancement
      const bob = st.reduced ? 0 : Math.sin(now * 0.0017);
      const sway = st.reduced ? 0 : Math.sin(now * 0.0011 + 1.3);
      const r = glRef.current;
      if (r) {
        r.render({ ry: st.ry, rx: st.rx, bob, sway });
      } else {
        const f = floatRef.current;
        const o = objRef.current;
        if (f && o) {
          f.style.transform = `translate3d(0, ${(bob * 2.2).toFixed(3)}%, 0) rotateZ(${(sway * 1.4).toFixed(2)}deg)`;
          o.style.transform = `rotateX(${st.rx.toFixed(2)}deg) rotateY(${st.ry.toFixed(2)}deg)`;
        }
      }

      // Ombre : plus petite et plus claire quand le T-shirt monte, plus étroite vu de profil
      const rad = (st.ry * Math.PI) / 180;
      const facing = Math.abs(Math.cos(rad));
      const sx = (0.42 + 0.58 * facing) * (1 - bob * 0.06);
      sh.style.transform = `translateX(-50%) scale(${sx.toFixed(3)}, ${(1 - bob * 0.08).toFixed(3)})`;
      sh.style.opacity = (0.85 - bob * 0.12).toFixed(3);

      // Lumière : la face s'assombrit en tournant, un reflet glisse sur le tissu
      const c = Math.cos(rad);
      if (shadeF.current) shadeF.current.style.opacity = clamp((1 - c) * 0.32, 0, 0.5).toFixed(3);
      if (shadeB.current) shadeB.current.style.opacity = clamp((1 + c) * 0.32, 0, 0.5).toFixed(3);
      const sweep = (((st.ry % 360) + 360) % 360) / 360; // 0 → 1 sur un tour
      if (glossF.current) glossF.current.style.backgroundPosition = `${(sweep * 300 - 100).toFixed(1)}% 0`;
      if (glossB.current) glossB.current.style.backgroundPosition = `${(200 - sweep * 300).toFixed(1)}% 0`;

      const nextSide = c >= 0 ? "front" : "back";
      if (nextSide !== st.side) {
        st.side = nextSide;
        setSide(nextSide);
      }
    };

    const tick = (now: number) => {
      raf = 0;
      const dt = Math.min(0.05, (now - prev) / 1000);
      prev = now;

      if (!st.dragging) {
        if (st.target !== null) {
          // Ressort vers l'angle demandé (boutons Devant / Dos, clavier)
          const ay = (st.target - st.ry) * 90 - st.vy * 17;
          st.vy += ay * dt;
          st.ry += st.vy * dt;
          st.rx += (REST_X - st.rx) * (1 - Math.exp(-6 * dt));
          if (Math.abs(st.target - st.ry) < 0.05 && Math.abs(st.vy) < 0.5) {
            st.ry = st.target;
            st.vy = 0;
            st.target = null;
          }
        } else {
          // Inertie après un lancer, puis retour doux de l'inclinaison
          st.ry += st.vy * dt;
          st.vy *= Math.exp(-2.6 * dt);
          st.rx = clamp(st.rx + st.vx * dt, -X_LIMIT, X_LIMIT);
          st.vx *= Math.exp(-4 * dt);
          if (Math.abs(st.vx) < 20) st.rx += (REST_X - st.rx) * (1 - Math.exp(-0.9 * dt));
          if (!st.touched && !st.reduced) st.ry += AUTO_SPEED * dt;
        }
      }

      render(now);
      if (visible && !document.hidden) raf = requestAnimationFrame(tick);
    };

    const start = () => {
      if (!raf && visible && !document.hidden) {
        prev = performance.now();
        raf = requestAnimationFrame(tick);
      }
    };
    st.kick = start;

    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) start();
    });
    io.observe(stageEl);
    const onVis = () => start();
    document.addEventListener("visibilitychange", onVis);
    render(performance.now());
    start();

    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  const markTouched = () => {
    const st = s.current;
    if (!st.touched) {
      st.touched = true;
      setTouched(true);
    }
  };

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest("button")) return;
    const st = s.current;
    e.currentTarget.setPointerCapture(e.pointerId);
    st.dragging = true;
    st.target = null;
    st.vy = 0;
    st.vx = 0;
    st.lastX = e.clientX;
    st.lastY = e.clientY;
    st.lastT = performance.now();
    markTouched();
    st.kick();
  };

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const st = s.current;
    if (!st.dragging) return;
    const now = performance.now();
    const dt = Math.max(1, now - st.lastT) / 1000;
    const dx = e.clientX - st.lastX;
    const dy = e.clientY - st.lastY;
    const w = stageRef.current?.clientWidth ?? 500;
    const k = 300 / w; // un glissé de la largeur ≈ 300°
    const dRy = dx * k;
    const dRx = -dy * k * 0.7;
    st.ry += dRy;
    st.rx = clamp(st.rx + dRx, -X_LIMIT, X_LIMIT);
    // Vitesse lissée, pour un lancer naturel au relâchement
    st.vy = st.vy * 0.6 + (dRy / dt) * 0.4;
    st.vx = st.vx * 0.6 + (dRx / dt) * 0.4;
    st.lastX = e.clientX;
    st.lastY = e.clientY;
    st.lastT = now;
    st.kick();
  };

  const onPointerUp = () => {
    const st = s.current;
    if (!st.dragging) return;
    st.dragging = false;
    // Un relâchement après une pause ne relance pas le T-shirt
    if (performance.now() - st.lastT > 80) {
      st.vy = 0;
      st.vx = 0;
    }
    st.vy = clamp(st.vy, -900, 900);
    st.vx = clamp(st.vx, -400, 400);
    if (st.reduced) {
      st.vy = 0;
      st.vx = 0;
    }
    st.kick();
  };

  /** Amène la face voulue vers soi par le chemin le plus court */
  const goTo = useCallback((deg: number) => {
    const st = s.current;
    markTouched();
    const target = deg + 360 * Math.round((st.ry - deg) / 360);
    if (st.reduced) {
      st.ry = target;
      st.rx = REST_X;
      st.vy = 0;
      st.target = null;
    } else {
      st.target = target;
    }
    st.kick();
  }, []);

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const st = s.current;
    const step = e.shiftKey ? 90 : 30;
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault();
      markTouched();
      const base = st.target ?? st.ry;
      const t = base + (e.key === "ArrowRight" ? step : -step);
      if (st.reduced) {
        st.ry = t;
      } else {
        st.target = t;
      }
      st.kick();
    } else if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      e.preventDefault();
      markTouched();
      st.vx = 0;
      st.rx = clamp(st.rx + (e.key === "ArrowUp" ? 15 : -15), -X_LIMIT, X_LIMIT);
      st.kick();
    } else if (e.key === "Home") {
      e.preventDefault();
      goTo(0);
    } else if (e.key === "End") {
      e.preventDefault();
      goTo(180);
    }
  };

  const dark = stage === "dark";
  const half = thickness / 2;
  const mask = (src: string): CSSProperties => ({
    WebkitMaskImage: `url(${src})`,
    maskImage: `url(${src})`,
    WebkitMaskSize: "100% 100%",
    maskSize: "100% 100%",
    WebkitMaskRepeat: "no-repeat",
    maskRepeat: "no-repeat",
  });
  const gloss = dark
    ? "linear-gradient(100deg, transparent 38%, rgba(255,255,255,0.22) 50%, transparent 62%)"
    : "linear-gradient(100deg, transparent 38%, rgba(255,255,255,0.16) 50%, transparent 62%)";

  return (
    <div
      ref={stageRef}
      role="group"
      aria-roledescription="visionneuse 3D"
      aria-label={`${name} en 3D. Faites glisser, ou utilisez les flèches du clavier, pour le tourner.`}
      tabIndex={0}
      data-cursor="drag"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onKeyDown={onKeyDown}
      className={cn(
        "tee3d relative aspect-square cursor-grab touch-none overflow-hidden select-none outline-offset-4 active:cursor-grabbing",
        dark ? "tee3d-dark text-white" : "tee3d-light text-fg",
      )}
    >
      {/* Ombre au sol */}
      <div
        ref={shadowRef}
        aria-hidden="true"
        className="tee3d-shadow pointer-events-none absolute bottom-[9%] left-1/2 h-[7%] w-[62%] origin-center"
      />

      {mode === "gl" ? (
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className={cn("absolute inset-0 h-full w-full transition-opacity duration-700", ready ? "opacity-100" : "opacity-0")}
        />
      ) : (
        <>
          {/* Scène en perspective */}
          <div className="absolute inset-0 flex items-center justify-center [perspective:1500px]" aria-hidden="true">
            <div
              ref={floatRef}
              className={cn(
                "relative -mt-[6%] aspect-square w-[84%] transition-opacity duration-700 [transform-style:preserve-3d] will-change-transform",
                ready ? "opacity-100" : "opacity-0",
              )}
            >
              <div ref={objRef} className="absolute inset-0 [transform-style:preserve-3d] will-change-transform">
                {/* Épaisseur du tissu */}
                {Array.from({ length: SLICES }, (_, i) => {
                  const z = -half + ((i + 1) * thickness) / (SLICES + 1);
                  const shade = 1 - Math.abs(i - (SLICES - 1) / 2) / SLICES; // centre un peu plus clair
                  return (
                    <div
                      key={i}
                      className="absolute inset-0"
                      style={{
                        ...mask(front),
                        backgroundColor: edge,
                        filter: `brightness(${(0.78 + shade * 0.22).toFixed(2)})`,
                        transform: `translateZ(${z.toFixed(2)}px) scale(0.996)`,
                      }}
                    />
                  );
                })}

                {/* Devant */}
                <div
                  className="absolute inset-0 [backface-visibility:hidden]"
                  style={{ transform: `translateZ(${half}px)` }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={front}
                    alt=""
                    width={900}
                    height={900}
                    draggable={false}
                    fetchPriority="high"
                    onLoad={() => setReady(true)}
                    className="absolute inset-0 h-full w-full"
                  />
                  <div ref={glossF} className="absolute inset-0 bg-[length:300%_100%]" style={{ ...mask(front), backgroundImage: gloss }} />
                  <div ref={shadeF} className="absolute inset-0 bg-black opacity-0" style={mask(front)} />
                </div>

                {/* Dos */}
                <div
                  className="absolute inset-0 [backface-visibility:hidden]"
                  style={{ transform: `rotateY(180deg) translateZ(${half}px)` }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={back}
                    alt=""
                    width={900}
                    height={900}
                    draggable={false}
                    loading="eager"
                    className="absolute inset-0 h-full w-full"
                  />
                  <div ref={glossB} className="absolute inset-0 bg-[length:300%_100%]" style={{ ...mask(back), backgroundImage: gloss }} />
                  <div ref={shadeB} className="absolute inset-0 bg-black opacity-0" style={mask(back)} />
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Indication et commandes */}
      <p
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute left-1/2 top-5 -translate-x-1/2 whitespace-nowrap text-[0.7rem] font-medium uppercase tracking-[0.22em] transition-opacity duration-500",
          dark ? "text-white/70" : "text-fg/55",
          touched ? "opacity-0" : "opacity-100",
        )}
      >
        Glissez pour tourner
      </p>

      <div className="absolute bottom-4 left-1/2 flex -translate-x-1/2 gap-1" role="group" aria-label="Choisir une face">
        {(
          [
            ["front", "Devant", 0],
            ["back", "Dos", 180],
          ] as const
        ).map(([key, label, deg]) => (
          <button
            key={key}
            type="button"
            data-cursor="link"
            onClick={() => goTo(deg)}
            aria-pressed={side === key}
            className={cn(
              "min-h-10 min-w-20 px-4 text-[0.7rem] font-medium uppercase tracking-[0.18em] backdrop-blur transition-colors",
              dark
                ? side === key
                  ? "bg-white text-night"
                  : "bg-white/10 text-white hover:bg-white/20"
                : side === key
                  ? "bg-night text-white"
                  : "bg-white/70 text-fg hover:bg-white",
            )}
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}
