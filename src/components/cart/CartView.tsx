"use client";

import Link from "next/link";
import { ProductImage } from "@/components/shop/ProductImage";
import { QtyStepper } from "@/components/ui/QtyStepper";
import { MAX_QTY_PER_LINE } from "@/lib/cart";
import { formatPrice } from "@/lib/format";
import { useCart } from "./CartProvider";
import { useCartQuote } from "./useCartQuote";

export function CartView({ deliveryFee }: { deliveryFee: number }) {
  const { items, hydrated, subtotal, setQty, remove } = useCart();
  const { issues } = useCartQuote();
  const blocking = Object.keys(issues).length > 0;

  if (!hydrated) {
    return <div className="min-h-[40vh]" aria-busy="true" />;
  }

  if (items.length === 0) {
    return (
      <div className="border-t border-line py-24 text-center">
        <p className="text-lg">Votre panier est vide.</p>
        <p className="mt-2 text-fog">Les pièces du drop vous attendent.</p>
        <Link href="/collection" className="btn btn-primary mt-8">
          Découvrir la collection
        </Link>
      </div>
    );
  }

  return (
    <div className="grid gap-12 lg:grid-cols-12">
      <ul className="divide-y divide-line border-y border-line lg:col-span-8">
        {items.map((item) => (
          <li key={item.key} className="flex gap-4 py-6 md:gap-6">
            <Link
              href={`/produit/${item.slug}?couleur=${encodeURIComponent(item.color)}`}
              className="relative aspect-square w-24 shrink-0 overflow-hidden bg-surface md:w-32"
            >
              <ProductImage src={item.image} alt={item.name} sizes="128px" />
            </Link>
            <div className="flex min-w-0 flex-1 flex-col">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="truncate font-semibold uppercase tracking-[0.05em]">
                    <Link href={`/produit/${item.slug}`} className="hover:text-fog">
                      {item.name}
                    </Link>
                  </h2>
                  <p className="mt-1 text-sm text-fog">
                    {item.color}, taille {item.size}
                  </p>
                  <p className="mt-1 text-sm text-fog">{formatPrice(item.unitPrice)} l’unité</p>
                </div>
                <p className="shrink-0 text-right font-semibold tabular-nums">
                  {formatPrice(item.unitPrice * item.quantity)}
                </p>
              </div>
              {issues[item.key] && (
                <p role="alert" className="mt-2 text-sm text-danger">
                  {issues[item.key]}
                </p>
              )}
              <div className="mt-auto flex items-center justify-between pt-4">
                <QtyStepper
                  value={item.quantity}
                  max={MAX_QTY_PER_LINE}
                  onChange={(n) => setQty(item.key, n)}
                  label={`Quantité pour ${item.name}`}
                />
                <button
                  type="button"
                  onClick={() => remove(item.key)}
                  className="min-h-11 px-2 text-sm text-fog underline underline-offset-4 hover:text-paper"
                >
                  Supprimer
                </button>
              </div>
            </div>
          </li>
        ))}
      </ul>

      <aside className="lg:col-span-4" aria-label="Récapitulatif">
        <div className="border border-line p-6 lg:sticky lg:top-28">
          <dl className="space-y-3 text-sm">
            <div className="flex justify-between">
              <dt className="text-fog">Sous-total</dt>
              <dd className="tabular-nums">{formatPrice(subtotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-fog">Livraison</dt>
              <dd className="tabular-nums">{formatPrice(deliveryFee)}</dd>
            </div>
            <div className="flex justify-between border-t border-line pt-4 text-base font-semibold">
              <dt>Total</dt>
              <dd className="tabular-nums">{formatPrice(subtotal + deliveryFee)}</dd>
            </div>
          </dl>
          <p className="mt-4 text-sm text-fog">Vous payez à la livraison. Rien à régler en ligne.</p>
          {blocking ? (
            <p className="mt-6 text-sm text-danger">Corrigez les articles signalés pour passer la commande.</p>
          ) : null}
          <div className="mt-6 grid gap-3">
            {blocking ? (
              <button type="button" disabled className="btn btn-primary w-full">
                Passer la commande
              </button>
            ) : (
              <Link href="/commande" className="btn btn-primary w-full">
                Passer la commande
              </Link>
            )}
            <Link href="/collection" className="btn btn-ghost w-full">
              Continuer mes achats
            </Link>
          </div>
        </div>
      </aside>
    </div>
  );
}
