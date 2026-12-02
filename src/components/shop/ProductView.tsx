"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { useCart } from "@/components/cart/CartProvider";
import { MinusIcon, PlusIcon, TruckIcon } from "@/components/ui/Icons";
import { MAX_QTY_PER_LINE } from "@/lib/cart";
import { cn, formatDropDate, formatPrice } from "@/lib/format";
import { galleryImages, imageForColor, LOW_STOCK_THRESHOLD, stockFor, stockForColor } from "@/lib/product-utils";
import type { Product, Settings } from "@/lib/types";
import { ProductImage } from "./ProductImage";
import { Tee3D } from "./Tee3D";
import { TiltCard } from "./TiltCard";
import { viewer3DFor } from "@/lib/viewer3d";

type Props = {
  product: Product;
  settings: Pick<Settings, "delivery_fee" | "delivery_info" | "orders_open" | "launch_date">;
  initialColor?: string;
};

export function ProductView({ product, settings, initialColor }: Props) {
  const { add } = useCart();
  const images = useMemo(() => galleryImages(product), [product]);
  const viewer = useMemo(() => viewer3DFor(product.slug), [product.slug]);
  // Vue affichée : la 3D par défaut quand elle existe, sinon les photos
  const [show3D, setShow3D] = useState(viewer !== null);

  const startColor =
    initialColor && product.colors.some((c) => c.name === initialColor)
      ? initialColor
      : product.colors.length === 1
        ? product.colors[0].name
        : null;

  const [color, setColor] = useState<string | null>(startColor);
  const [size, setSize] = useState<string | null>(product.sizes.length === 1 ? product.sizes[0] : null);
  const [qty, setQty] = useState(1);
  const [imageIndex, setImageIndex] = useState(() => {
    const i = images.indexOf(imageForColor(product, startColor));
    return i >= 0 ? i : 0;
  });
  const [errors, setErrors] = useState<{ color?: string; size?: string }>({});
  const colorGroup = useRef<HTMLFieldSetElement>(null);
  const sizeGroup = useRef<HTMLFieldSetElement>(null);

  const stock = color && size ? stockFor(product, color, size) : null;
  const maxQty = Math.max(1, Math.min(MAX_QTY_PER_LINE, stock ?? MAX_QTY_PER_LINE));

  const chooseColor = (name: string) => {
    setColor(name);
    setErrors((e) => ({ ...e, color: undefined }));
    const i = images.indexOf(imageForColor(product, name));
    if (i >= 0) setImageIndex(i);
    // Si la taille choisie est épuisée dans la nouvelle couleur, on la désélectionne
    if (size && stockFor(product, name, size) === 0) setSize(null);
    setQty(1);
  };

  const chooseSize = (s: string) => {
    setSize(s);
    setErrors((e) => ({ ...e, size: undefined }));
    setQty(1);
  };

  const onAdd = () => {
    const next: typeof errors = {};
    if (!color) next.color = "Choisissez une couleur.";
    if (!size) next.size = "Choisissez une taille.";
    setErrors(next);
    if (next.color) return colorGroup.current?.querySelector<HTMLInputElement>("input")?.focus();
    if (next.size) return sizeGroup.current?.querySelector<HTMLInputElement>("input:not(:disabled)")?.focus();
    if (!color || !size || !stock) return;

    add(
      {
        productId: product.id,
        slug: product.slug,
        name: product.name,
        image: imageForColor(product, color),
        color,
        size,
        quantity: qty,
        unitPrice: product.price,
      },
      stock,
    );
  };

  const outOfStock = stock === 0;

  return (
    <div className="grid gap-10 lg:grid-cols-12 lg:gap-16">
      {/* Galerie */}
      <div className="lg:col-span-7">
        {viewer && show3D ? (
          <Tee3D {...viewer} name={product.name} />
        ) : (
          <TiltCard max={6}>
            <div className="relative aspect-square overflow-hidden bg-surface [perspective:1400px]">
              {/* Retournement 3D à chaque changement de photo (devant / dos) */}
              <div key={images[imageIndex]} className="animate-flip absolute inset-0">
                <ProductImage
                  src={images[imageIndex]}
                  alt={`${product.name}${color ? `, coloris ${color}` : ""}`}
                  sizes="(min-width: 1024px) 58vw, 100vw"
                  priority={!viewer}
                />
              </div>
            </div>
          </TiltCard>
        )}
        {(images.length > 1 || viewer) && (
          <div className="mt-3 grid grid-cols-5 gap-2 md:grid-cols-6" role="group" aria-label="Vues du produit">
            {viewer && (
              <button
                type="button"
                onClick={() => setShow3D(true)}
                aria-label="Vue 3D"
                aria-pressed={show3D}
                className={cn(
                  "relative flex aspect-square items-center justify-center overflow-hidden outline-offset-2 transition-opacity",
                  viewer.stage === "dark" ? "tee3d-dark" : "tee3d-light",
                  show3D ? "opacity-100 ring-1 ring-fg" : "opacity-60 hover:opacity-100",
                )}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={viewer.front} alt="" width={900} height={900} className="h-[86%] w-[86%] object-contain" />
                <span
                  className={cn(
                    "absolute bottom-1 right-1 px-1.5 py-0.5 text-[0.6rem] font-semibold tracking-[0.12em]",
                    viewer.stage === "dark" ? "bg-white text-night" : "bg-night text-white",
                  )}
                >
                  3D
                </span>
              </button>
            )}
            {images.map((src, i) => {
              const active = !(viewer && show3D) && i === imageIndex;
              return (
                <button
                  key={src}
                  type="button"
                  onClick={() => {
                    setImageIndex(i);
                    setShow3D(false);
                  }}
                  aria-label={`Photo ${i + 1} sur ${images.length}`}
                  aria-pressed={active}
                  className={cn(
                    "relative aspect-square overflow-hidden bg-surface outline-offset-2 transition-opacity",
                    active ? "opacity-100 ring-1 ring-fg" : "opacity-50 hover:opacity-100",
                  )}
                >
                  <ProductImage src={src} alt="" sizes="120px" />
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Informations et achat */}
      <div className="lg:col-span-5">
        <div className="lg:sticky lg:top-28">
          <h1 className="title-lg">{product.name}</h1>
          <p className="mt-4 text-lg font-light">{formatPrice(product.price)}</p>

          {/* Couleur */}
          <fieldset ref={colorGroup} className="mt-10" aria-describedby={errors.color ? "err-color" : undefined}>
            <legend className="flex w-full justify-between text-sm">
              <span className="label">Couleur</span>
              <span className="text-muted">{color ?? "À choisir"}</span>
            </legend>
            <div className="mt-3 flex flex-wrap gap-2">
              {product.colors.map((c) => {
                const none = stockForColor(product, c.name) === 0;
                return (
                  <label
                    key={c.name}
                    className={cn(
                      "relative flex min-h-12 cursor-pointer items-center gap-3 border px-4 text-sm transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-fg",
                      color === c.name ? "border-fg" : "border-line hover:border-fg/60",
                      none && "text-faint",
                    )}
                  >
                    <input
                      type="radio"
                      name="color"
                      value={c.name}
                      checked={color === c.name}
                      onChange={() => chooseColor(c.name)}
                      className="sr-only"
                    />
                    <span
                      aria-hidden="true"
                      className="h-4 w-4 rounded-full border border-black/40"
                      style={{ backgroundColor: c.hex }}
                    />
                    {c.name}
                    {none && <span className="text-xs">(épuisé)</span>}
                  </label>
                );
              })}
            </div>
            {errors.color && (
              <p id="err-color" role="alert" className="mt-2 text-sm text-danger">
                {errors.color}
              </p>
            )}
          </fieldset>

          {/* Taille */}
          <fieldset ref={sizeGroup} className="mt-8" aria-describedby={errors.size ? "err-size" : undefined}>
            <legend className="flex w-full justify-between text-sm">
              <span className="label">Taille</span>
              <span className="text-muted">{size ?? "À choisir"}</span>
            </legend>
            <div className="mt-3 grid grid-cols-5 gap-2">
              {product.sizes.map((s) => {
                const soldOut = color ? stockFor(product, color, s) === 0 : false;
                return (
                  <label
                    key={s}
                    className={cn(
                      "relative flex min-h-12 items-center justify-center border text-xs font-medium tracking-[0.1em] transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-fg",
                      soldOut
                        ? "cursor-not-allowed border-line text-faint line-through"
                        : size === s
                          ? "cursor-pointer border-forest bg-forest text-white"
                          : "cursor-pointer border-line hover:border-fg/60",
                    )}
                  >
                    <input
                      type="radio"
                      name="size"
                      value={s}
                      checked={size === s}
                      disabled={soldOut}
                      onChange={() => chooseSize(s)}
                      className="sr-only"
                      aria-label={soldOut ? `${s}, épuisé` : s}
                    />
                    {s}
                  </label>
                );
              })}
            </div>
            {errors.size && (
              <p id="err-size" role="alert" className="mt-2 text-sm text-danger">
                {errors.size}
              </p>
            )}
          </fieldset>

          {/* Disponibilité */}
          <p className="mt-6 flex items-center gap-2 text-sm" aria-live="polite">
            <span
              aria-hidden="true"
              className={cn(
                "h-2 w-2 rounded-full",
                stock === null ? "bg-faint" : stock === 0 ? "bg-danger" : stock <= LOW_STOCK_THRESHOLD ? "bg-amber-300" : "bg-emerald-400",
              )}
            />
            {stock === null
              ? "Choisissez une couleur et une taille pour voir la disponibilité."
              : stock === 0
                ? "Épuisé dans cette couleur et cette taille."
                : stock <= LOW_STOCK_THRESHOLD
                  ? `Plus que ${stock} en stock.`
                  : "En stock."}
          </p>

          {/* Quantité + ajout */}
          <div className="mt-6 flex gap-3">
            <div className="flex items-center border border-line" role="group" aria-label="Quantité">
              <button
                type="button"
                className="flex h-[3.25rem] w-11 items-center justify-center disabled:opacity-30"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                disabled={qty <= 1}
                aria-label="Diminuer la quantité"
              >
                <MinusIcon className="h-4 w-4" />
              </button>
              <output className="w-8 text-center tabular-nums" aria-live="polite">
                {qty}
              </output>
              <button
                type="button"
                className="flex h-[3.25rem] w-11 items-center justify-center disabled:opacity-30"
                onClick={() => setQty((q) => Math.min(maxQty, q + 1))}
                disabled={qty >= maxQty}
                aria-label="Augmenter la quantité"
              >
                <PlusIcon className="h-4 w-4" />
              </button>
            </div>
            <button
              type="button"
              onClick={onAdd}
              disabled={outOfStock}
              className="btn btn-primary flex-1 px-4"
            >
              {outOfStock ? "Épuisé" : "Ajouter au panier"}
            </button>
          </div>
          {!settings.orders_open && (
            <p className="mt-3 text-sm text-muted">
              Les commandes ouvrent le {formatDropDate(settings.launch_date)}. Vous pouvez déjà préparer votre panier.
            </p>
          )}

          {product.description && (
            <div className="mt-10 border-t border-line pt-8">
              <h2 className="label">Description</h2>
              <p className="mt-3 whitespace-pre-line text-[0.95rem] text-muted">{product.description}</p>
            </div>
          )}

          <div className="mt-8 border-t border-line pt-8">
            <h2 className="label flex items-center gap-2">
              <TruckIcon className="h-5 w-5" />
              Livraison et paiement
            </h2>
            <ul className="mt-3 space-y-2 text-[0.95rem] text-muted">
              <li>Paiement à la livraison, rien à payer en ligne.</li>
              <li>Frais de livraison : {formatPrice(settings.delivery_fee)}.</li>
              {settings.delivery_info && <li className="whitespace-pre-line">{settings.delivery_info}</li>}
            </ul>
            <Link href="/produits" className="mt-6 inline-block text-sm text-fg underline underline-offset-4 hover:text-muted">
              Retour aux produits
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
