"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Lockup } from "@/components/brand/Lockup";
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
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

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

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href) || (href === "/produits" && pathname.startsWith("/produit/"));
  const cartLabel = hydrated && count > 0 ? `Panier (${count})` : "Panier";

  return (
    <>
      <header
        className={cn(
          "sticky top-0 z-50 border-b bg-night text-white transition-colors duration-300",
          scrolled ? "border-forest" : "border-transparent",
        )}
      >
        <div className="relative mx-auto max-w-[1400px] px-5 md:px-10">
          {/* Ligne 1 : signature centrée, panier à droite */}
          <div className={cn("flex items-center justify-center transition-[padding] duration-300", scrolled ? "py-3 md:py-4" : "py-4 md:py-6")}>
            <button
              ref={menuButton}
              type="button"
              className="absolute left-3 flex h-11 w-11 items-center justify-center md:hidden"
              aria-expanded={open}
              aria-controls="menu-mobile"
              aria-label={open ? "Fermer le menu" : "Ouvrir le menu"}
              onClick={() => setOpen((o) => !o)}
            >
              {open ? <CloseIcon className="h-5 w-5" /> : <MenuIcon className="h-5 w-5" />}
            </button>

            <Link href="/" aria-label="LACHOR Bénin, accueil" className="py-1">
              <Lockup
                size="md"
                className={cn(
                  "transition-transform duration-300 [&_svg]:text-forest-bright [&>span:last-child]:text-white/60",
                  scrolled && "md:scale-90",
                )}
              />
            </Link>

            <Link
              href="/panier"
              aria-label={hydrated && count > 0 ? `Panier, ${count} article${count > 1 ? "s" : ""}` : "Panier"}
              className="absolute right-3 flex h-11 items-center gap-2 px-2 md:right-10"
            >
              <span className="label hidden md:inline">
                Panier
                {hydrated && count > 0 && (
                  <span className="ml-2 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-forest-bright px-1.5 text-[0.62rem] tracking-normal text-night">
                    {count}
                  </span>
                )}
              </span>
              <span className="relative md:hidden">
                <BagIcon className="h-5 w-5" />
                {hydrated && count > 0 && (
                  <span className="absolute -right-2 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-forest-bright px-1 text-[0.6rem] font-semibold text-night">
                    {count}
                  </span>
                )}
              </span>
            </Link>
          </div>

          {/* Ligne 2 : navigation centrée */}
          <nav aria-label="Navigation principale" className="hidden pb-4 md:block">
            <ul className="flex items-center justify-center gap-12">
              {NAV_LINKS.map((l) => (
                <li key={l.href}>
                  <Link
                    href={l.href}
                    aria-current={isActive(l.href) ? "page" : undefined}
                    className={cn(
                      "label relative py-1 transition-colors",
                      isActive(l.href) ? "text-white" : "text-white/60 hover:text-white",
                    )}
                  >
                    {l.label}
                    <span
                      aria-hidden="true"
                      className={cn(
                        "absolute inset-x-0 -bottom-1 h-0.5 origin-center bg-forest-bright transition-transform duration-300",
                        isActive(l.href) ? "scale-x-100" : "scale-x-0",
                      )}
                    />
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </header>

      {/* Menu mobile plein écran */}
      <div
        id="menu-mobile"
        className={cn(
          "fixed inset-0 z-40 bg-night pt-28 text-white transition-[opacity,visibility] duration-300 md:hidden",
          open ? "visible opacity-100" : "invisible opacity-0",
        )}
      >
        <nav aria-label="Menu mobile" className="flex h-full flex-col items-center px-5 pb-10">
          <ul className="flex flex-col items-center gap-7">
            {[...NAV_LINKS, { href: "/panier", label: cartLabel }].map((l, i) => (
              <li key={l.href}>
                <Link
                  ref={i === 0 ? firstLink : undefined}
                  href={l.href}
                  tabIndex={open ? 0 : -1}
                  aria-current={isActive(l.href) ? "page" : undefined}
                  className={cn("title-lg block", isActive(l.href) ? "text-forest-bright" : "text-white/70")}
                >
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-auto text-center text-xs text-white/55">Paiement à la livraison</p>
        </nav>
      </div>
    </>
  );
}
