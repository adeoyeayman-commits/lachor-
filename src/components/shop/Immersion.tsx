"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { Emblem } from "@/components/brand/Emblem";
import { useCart } from "@/components/cart/CartProvider";

/**
 * Couche d'immersion commune à toute la boutique :
 * - rideau vert entre les pages,
 * - fil de progression de lecture,
 * - halo vert vivant en arrière-plan,
 * - apparition des titres et des blocs au défilement,
 * - boutons « aimantés » à la souris,
 * - la pièce ajoutée s'envole jusqu'au panier.
 * Tout est désactivé si « réduire les animations » est activé.
 */

const COVER_MS = 520;
const FX_SELECTOR = [
  "h1",
  "h2",
  ".title-xl",
  ".title-lg",
  "p",
  "article",
  "form",
  "dl",
  "address",
  "figure",
  "[data-fx-block]",
].join(",");
const FX_SKIP = "[data-fx-skip], .reveal, .tee3d, .intro, [role='status']";

export function Immersion() {
  const pathname = usePathname();
  const router = useRouter();
  const { lastAdded } = useCart();
  const curtainRef = useRef<HTMLDivElement>(null);
  const progressRef = useRef<HTMLDivElement>(null);
  const reduced = useRef(false);
  const leaving = useRef<number | null>(null);
  const lastPress = useRef<DOMRect | null>(null);
  const prevPath = useRef(pathname);
  const firstScan = useRef(true);

  // Préférences et classe d'activation
  useEffect(() => {
    reduced.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!reduced.current) document.documentElement.classList.add("fx-ready");
    return () => document.documentElement.classList.remove("fx-ready");
  }, []);

  // Rideau entre les pages : on couvre, on navigue, on découvre
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (reduced.current || e.defaultPrevented || e.button !== 0) return;
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a");
      if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
      let href = a.getAttribute("href") ?? "";
      if (href.startsWith("#/")) href = href.slice(1); // aperçu local
      if (!href.startsWith("/") || href.startsWith("//")) return;
      const target = href.split("#")[0].split("?")[0];
      if (target === window.location.pathname || target === prevPath.current) return;
      if (href.startsWith("/admin")) return;

      e.preventDefault();
      const el = curtainRef.current;
      if (!el) return router.push(href);
      el.dataset.state = "cover";
      if (leaving.current) window.clearTimeout(leaving.current);
      leaving.current = window.setTimeout(() => {
        router.push(href);
        // Filet de sécurité : si la page tarde, on ne laisse pas le rideau fermé
        leaving.current = window.setTimeout(() => {
          if (el.dataset.state === "cover") el.dataset.state = "reveal";
        }, 6000);
      }, COVER_MS);
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [router]);

  useEffect(() => {
    prevPath.current = pathname;
    const el = curtainRef.current;
    if (el?.dataset.state === "cover") {
      if (leaving.current) window.clearTimeout(leaving.current);
      // Laisse la nouvelle page se peindre sous le rideau
      requestAnimationFrame(() => requestAnimationFrame(() => (el.dataset.state = "reveal")));
    }
  }, [pathname]);

  // Fil de progression
  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const p = max > 0 ? Math.min(1, window.scrollY / max) : 0;
      if (progressRef.current) progressRef.current.style.transform = `scaleX(${p.toFixed(4)})`;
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
  }, [pathname]);

  // Apparitions au défilement (titres, textes, cartes, formulaires)
  useEffect(() => {
    if (reduced.current) return;
    const main = document.getElementById("contenu");
    const footerWord = document.querySelector<HTMLElement>(".footer-word");
    if (!main) return;

    const io = new IntersectionObserver(
      (entries) => {
        const shown = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        shown.forEach((e, i) => {
          const el = e.target as HTMLElement;
          el.style.setProperty("--fx-delay", `${Math.min(i, 6) * 70}ms`);
          el.dataset.inview = "";
          io.unobserve(el);
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 },
    );

    let cancelled = false;
    // Au tout premier affichage, ce qui est déjà à l'écran reste visible (pas de clignotement) ;
    // après un changement de page, le rideau couvre l'écran et tout peut s'animer.
    const initial = firstScan.current;
    firstScan.current = false;
    const scan = () => {
      if (cancelled) return;
      main.querySelectorAll<HTMLElement>(FX_SELECTOR).forEach((el) => {
        if (el.dataset.fx !== undefined || el.closest(FX_SKIP)) return;
        const parent = el.parentElement?.closest("[data-fx]");
        if (parent && parent !== el) return; // le bloc parent s'anime déjà
        el.dataset.fx = el.matches("h1, h2, .title-xl, .title-lg") ? "title" : "rise";
        if (initial && el.getBoundingClientRect().top < window.innerHeight) {
          el.dataset.inview = "";
          return;
        }
        io.observe(el);
      });
    };
    // La page vient d'être rendue : on balaie, puis une seconde fois pour le contenu chargé ensuite
    const t1 = window.setTimeout(scan, 30);
    const t2 = window.setTimeout(scan, 700);

    if (footerWord && footerWord.dataset.inview === undefined) io.observe(footerWord);

    return () => {
      cancelled = true;
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      io.disconnect();
    };
  }, [pathname]);

  // Boutons aimantés (souris uniquement)
  useEffect(() => {
    if (reduced.current || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    let active: HTMLElement | null = null;
    const reset = () => {
      if (active) {
        active.style.removeProperty("--mx");
        active.style.removeProperty("--my");
        active = null;
      }
    };
    const onMove = (e: PointerEvent) => {
      const btn = (e.target as Element | null)?.closest?.<HTMLElement>(".btn");
      if (btn !== active) reset();
      if (!btn || (btn as HTMLButtonElement).disabled) return;
      active = btn;
      const r = btn.getBoundingClientRect();
      const dx = (e.clientX - (r.left + r.width / 2)) / (r.width / 2);
      const dy = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
      btn.style.setProperty("--mx", `${(dx * 6).toFixed(2)}px`);
      btn.style.setProperty("--my", `${(dy * 4).toFixed(2)}px`);
    };
    document.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerleave", reset);
    return () => {
      document.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerleave", reset);
      reset();
    };
  }, []);

  // Mémorise le bouton pressé (point de départ de l'envol vers le panier)
  useEffect(() => {
    const onDown = (e: PointerEvent) => {
      const b = (e.target as Element | null)?.closest?.("button");
      if (b) lastPress.current = b.getBoundingClientRect();
    };
    document.addEventListener("pointerdown", onDown, true);
    return () => document.removeEventListener("pointerdown", onDown, true);
  }, []);

  // La pièce ajoutée s'envole vers le panier, qui « bondit » en la recevant
  useEffect(() => {
    if (!lastAdded || reduced.current) return;
    const targets = Array.from(document.querySelectorAll<HTMLElement>("header a[href='/panier'], header a[href='#/panier']"));
    const cart = targets.find((t) => t.getBoundingClientRect().width > 0);
    const from = lastPress.current;
    if (!cart || !from) return;
    const to = cart.getBoundingClientRect();

    const size = 64;
    const fly = document.createElement("div");
    fly.className = "fly-to-cart";
    fly.style.width = fly.style.height = `${size}px`;
    if (lastAdded.image) {
      const img = document.createElement("img");
      img.src = lastAdded.image;
      img.alt = "";
      fly.appendChild(img);
    }
    document.body.appendChild(fly);

    const sx = from.left + from.width / 2 - size / 2;
    const sy = from.top + from.height / 2 - size / 2;
    const ex = to.left + to.width / 2 - size / 2;
    const ey = to.top + to.height / 2 - size / 2;
    const mx = (sx + ex) / 2;
    const my = Math.min(sy, ey) - 120;
    const anim = fly.animate(
      [
        { transform: `translate(${sx}px, ${sy}px) scale(0.4) rotate(0deg)`, opacity: 0 },
        { transform: `translate(${sx}px, ${sy - 30}px) scale(1.1) rotate(-6deg)`, opacity: 1, offset: 0.15 },
        { transform: `translate(${mx}px, ${my}px) scale(0.9) rotate(8deg)`, opacity: 1, offset: 0.55 },
        { transform: `translate(${ex}px, ${ey}px) scale(0.2) rotate(0deg)`, opacity: 0.4 },
      ],
      { duration: 900, easing: "cubic-bezier(0.5, 0, 0.3, 1)", fill: "forwards" },
    );
    anim.onfinish = () => {
      fly.remove();
      cart.animate(
        [{ transform: "scale(1)" }, { transform: "scale(1.3)" }, { transform: "scale(0.92)" }, { transform: "scale(1)" }],
        { duration: 520, easing: "cubic-bezier(0.34, 1.56, 0.64, 1)" },
      );
    };
    return () => {
      anim.cancel();
      fly.remove();
    };
  }, [lastAdded]);

  return (
    <>
      {/* Halo vert vivant derrière le contenu */}
      <div aria-hidden="true" className="aurora">
        <span className="aurora-a" />
        <span className="aurora-b" />
        <span className="aurora-c" />
      </div>

      {/* Fil de progression de lecture */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-x-0 top-0 z-[70] h-[3px]">
        <div ref={progressRef} className="h-full origin-left scale-x-0 bg-forest-bright" />
      </div>

      {/* Rideau de transition */}
      <div ref={curtainRef} aria-hidden="true" className="page-curtain" data-state="idle">
        <div className="page-curtain-back" />
        <div className="page-curtain-front">
          <Emblem className="page-curtain-emblem h-16 w-auto text-white md:h-20" />
          <span className="page-curtain-word">Lachor</span>
        </div>
      </div>
    </>
  );
}
