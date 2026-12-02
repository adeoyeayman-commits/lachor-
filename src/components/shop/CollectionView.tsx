"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useMemo } from "react";
import { cn } from "@/lib/format";
import { collectColors, gridEntries } from "@/lib/product-utils";
import type { Product } from "@/lib/types";
import { ProductCard } from "./ProductCard";

export function CollectionView({ products }: { products: Product[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const colors = useMemo(() => collectColors(products), [products]);

  const requested = params.get("couleur");
  const active = colors.find((c) => c.name.toLowerCase() === requested?.toLowerCase())?.name ?? null;

  const visible = active
    ? products.filter((p) => p.colors.some((c) => c.name.toLowerCase() === active.toLowerCase()))
    : products;

  const select = (name: string | null) => {
    const next = new URLSearchParams(params.toString());
    if (name) next.set("couleur", name);
    else next.delete("couleur");
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  return (
    <div>
      <div className="flex flex-wrap items-center justify-center gap-4 border-y border-line py-4 sm:justify-between">
        <div role="group" aria-label="Filtrer par couleur" className="-mx-1 flex flex-wrap gap-1">
          <FilterChip active={!active} onClick={() => select(null)}>
            Toutes
          </FilterChip>
          {colors.map((c) => (
            <FilterChip key={c.name} active={active === c.name} onClick={() => select(c.name)}>
              <span
                aria-hidden="true"
                className="h-3 w-3 rounded-full border border-black/30"
                style={{ backgroundColor: c.hex }}
              />
              {c.name}
            </FilterChip>
          ))}
        </div>
        <p className="text-sm text-muted" aria-live="polite">
          {visible.length} modèle{visible.length > 1 ? "s" : ""}
        </p>
      </div>

      {visible.length === 0 ? (
        <div className="py-24 text-center">
          <p className="text-muted">Aucun modèle dans cette couleur pour le moment.</p>
          <button type="button" onClick={() => select(null)} className="btn btn-ghost mt-6">
            Voir tous les modèles
          </button>
        </div>
      ) : (
        <div
          className={cn(
            "mt-10 grid grid-cols-2 gap-x-3 gap-y-14 md:mt-14 md:gap-x-6",
            gridEntries(visible, active).length <= 2 ? "mx-auto max-w-3xl" : "lg:grid-cols-3",
          )}
        >
          {gridEntries(visible, active).map(({ product, color }, i) => (
            <ProductCard key={`${product.id}-${color ?? "all"}`} product={product} initialColor={color} priority={i < 2} />
          ))}
        </div>
      )}
    </div>
  );
}

function FilterChip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "label flex min-h-10 items-center gap-2 border px-4 transition-colors",
        active ? "border-forest bg-forest text-white" : "border-line text-muted hover:border-fg hover:text-fg",
      )}
    >
      {children}
    </button>
  );
}
