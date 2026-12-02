"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { CloseIcon } from "@/components/ui/Icons";
import { useCart } from "./CartProvider";

/** Confirmation d'ajout au panier, en bas de l'écran (facile à atteindre au pouce) */
export function AddedToast() {
  const { lastAdded, dismissLastAdded } = useCart();
  const pathname = usePathname();

  useEffect(() => {
    if (!lastAdded) return;
    const id = window.setTimeout(dismissLastAdded, 6000);
    return () => window.clearTimeout(id);
  }, [lastAdded, dismissLastAdded]);

  useEffect(() => {
    dismissLastAdded();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  if (!lastAdded) return null;

  return (
    <div
      role="status"
      className="fixed inset-x-3 bottom-3 z-50 border border-line bg-bg p-4 shadow-[0_20px_60px_rgba(0,0,0,0.12)] md:inset-x-auto md:right-6 md:bottom-6 md:w-[380px]"
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-semibold">Ajouté au panier</p>
          <p className="mt-1 text-sm text-muted">
            {lastAdded.name}, {lastAdded.color}, taille {lastAdded.size} × {lastAdded.quantity}
          </p>
        </div>
        <button
          type="button"
          onClick={dismissLastAdded}
          aria-label="Fermer"
          className="-m-2 flex h-10 w-10 items-center justify-center text-muted hover:text-fg"
        >
          <CloseIcon className="h-5 w-5" />
        </button>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-2">
        <button type="button" onClick={dismissLastAdded} className="btn btn-ghost min-h-11 px-3 text-[0.7rem]">
          Continuer
        </button>
        <Link href="/panier" className="btn btn-primary min-h-11 px-3 text-[0.7rem]">
          Voir le panier
        </Link>
      </div>
    </div>
  );
}
