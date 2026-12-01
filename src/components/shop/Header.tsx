"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Logo } from "@/components/brand/Logo";
import { useCart } from "@/components/cart/CartProvider";
import { BagIcon, CloseIcon, MenuIcon } from "@/components/ui/Icons";
import { cn } from "@/lib/format";
import { NAV_LINKS } from "./nav";


export function Header() {
  const pathname = usePathname();
  const { count, hydrated } = useCart();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const firstLink = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Ferme le menu à chaque changement de page
  useEffect(() => setOpen(false), [pathname]);

  // Menu mobile : bloque le défilement, Échap pour fermer, focus géré
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    firstLink.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        menuButton.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));
  const solid = scrolled || open;

  return (
    <>
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-50 transition-[background-color,border-color] duration-300",
        solid ? "border-b border-line bg-ink/92 backdrop-blur-md" : "border-b border-transparent bg-transparent",
      )}
    >
      <div className="mx-auto flex h-16 max-w-[1600px] items-center justify-between px-5 md:h-20 md:px-10">
        <Link href="/" aria-label="LACHOR, accueil" className="relative z-10 -my-2 py-2">
          <Logo className="w-[104px] md:w-[124px]" />
        </Link>

        <nav aria-label="Navigation principale" className="hidden md:block">
          <ul className="flex items-center gap-10">
            {NAV_LINKS.map((l) => (
              <li key={l.href}>
                <Link
                  href={l.href}
                  aria-current={isActive(l.href) ? "page" : undefined}
                  className={cn(
                    "text-[0.78rem] font-semibold uppercase tracking-[0.16em] transition-colors",
                    isActive(l.href) ? "text-paper" : "text-fog hover:text-paper",
                  )}
                >
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="relative z-10 flex items-center gap-1">
          <Link
            href="/panier"
            className="relative flex h-11 w-11 items-center justify-center"
            aria-label={hydrated && count > 0 ? `Panier, ${count} article${count > 1 ? "s" : ""}` : "Panier"}
          >
            <BagIcon className="h-6 w-6" />
            {hydrated && count > 0 && (
              <span className="absolute right-0.5 top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-paper px-1 text-[0.68rem] font-bold leading-none text-ink">
                {count}
              </span>
            )}
          </Link>
          <button
            ref={menuButton}
            type="button"
            className="flex h-11 w-11 items-center justify-center md:hidden"
            aria-expanded={open}
            aria-controls="menu-mobile"
            aria-label={open ? "Fermer le menu" : "Ouvrir le menu"}
            onClick={() => setOpen((o) => !o)}
          >
            {open ? <CloseIcon className="h-6 w-6" /> : <MenuIcon className="h-6 w-6" />}
          </button>
        </div>
      </div>

    </header>

      {/* Menu mobile plein écran (hors du header : le flou du header piégerait un élément fixe) */}
      <div
        id="menu-mobile"
        className={cn(
          "fixed inset-x-0 bottom-0 top-16 z-40 bg-ink transition-[opacity,visibility] duration-300 md:hidden",
          open ? "visible opacity-100" : "invisible opacity-0",
        )}
      >
        <nav aria-label="Menu mobile" className="flex h-full flex-col justify-between px-5 pb-10 pt-8">
          <ul className="space-y-2">
            {NAV_LINKS.map((l, i) => (
              <li key={l.href}>
                <Link
                  ref={i === 0 ? firstLink : undefined}
                  href={l.href}
                  tabIndex={open ? 0 : -1}
                  aria-current={isActive(l.href) ? "page" : undefined}
                  className={cn(
                    "block py-2 font-display text-[2.75rem] uppercase leading-none",
                    isActive(l.href) ? "text-paper" : "text-paper/45",
                  )}
                >
                  {l.label}
                </Link>
              </li>
            ))}
            <li>
              <Link
                href="/panier"
                tabIndex={open ? 0 : -1}
                className="block py-2 font-display text-[2.75rem] uppercase leading-none text-paper/45"
              >
                Panier{hydrated && count > 0 ? ` (${count})` : ""}
              </Link>
            </li>
          </ul>
          <p className="text-sm text-fog">Paiement à la livraison partout où nous livrons.</p>
        </nav>
      </div>
    </>
  );
}
