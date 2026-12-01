"use client";

import Link from "next/link";
import { startTransition, useActionState, useState } from "react";
import { placeOrder, type CheckoutState } from "@/actions/order";
import { ProductImage } from "@/components/shop/ProductImage";
import { cn, formatPrice } from "@/lib/format";
import { checkoutSchema, fieldErrors } from "@/lib/validation";
import { useCart } from "./CartProvider";
import { useCartQuote } from "./useCartQuote";

const initial: CheckoutState = { status: "idle" };

type Props = { deliveryFee: number; ordersOpen: boolean; closedMessage: string };

export function CheckoutForm({ deliveryFee, ordersOpen, closedMessage }: Props) {
  const { items, hydrated, subtotal } = useCart();
  const { issues } = useCartQuote();
  const [state, formAction, pending] = useActionState(placeOrder, initial);
  const [clientErrors, setClientErrors] = useState<Record<string, string>>({});

  const errors = { ...(state.fields ?? {}), ...clientErrors };
  const blocking = Object.keys(issues).length > 0;

  if (!hydrated) return <div className="min-h-[40vh]" aria-busy="true" />;

  if (items.length === 0) {
    return (
      <div className="border-t border-line py-24 text-center">
        <p className="text-lg">Votre panier est vide.</p>
        <Link href="/collection" className="btn btn-primary mt-8">
          Découvrir la collection
        </Link>
      </div>
    );
  }

  // Envoi manuel : React ne vide pas le formulaire si le serveur renvoie une erreur
  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (pending) return;
    const fd = new FormData(e.currentTarget);
    const res = checkoutSchema.safeParse({
      name: fd.get("name"),
      phone: fd.get("phone"),
      city: fd.get("city"),
      district: fd.get("district"),
      address: fd.get("address"),
      notes: fd.get("notes") ?? "",
      confirm: fd.get("confirm"),
    });
    if (!res.success) {
      const errs = fieldErrors(res.error);
      setClientErrors(errs);
      const first = Object.keys(errs)[0];
      e.currentTarget.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
      return;
    }
    setClientErrors({});
    startTransition(() => formAction(fd));
  };

  const clearError = (name: string) =>
    setClientErrors((prev) => {
      if (!prev[name]) return prev;
      const next = { ...prev };
      delete next[name];
      return next;
    });

  const payload = JSON.stringify(
    items.map((i) => ({ productId: i.productId, color: i.color, size: i.size, quantity: i.quantity })),
  );

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-12 lg:grid-cols-12">
      <input type="hidden" name="items" value={payload} />
      {/* Champ piège anti-robots, invisible pour les clients */}
      <div aria-hidden="true" className="absolute left-[-9999px] h-0 w-0 overflow-hidden">
        <label>
          Site web
          <input type="text" name="website" tabIndex={-1} autoComplete="off" defaultValue="" />
        </label>
      </div>

      <div className="space-y-10 lg:col-span-7">
        <section aria-labelledby="h-contact">
          <h2 id="h-contact" className="text-lg font-semibold">
            Vos coordonnées
          </h2>
          <div className="mt-5 grid gap-5">
            <Field label="Nom complet" name="name" error={errors.name} onInput={clearError} autoComplete="name" />
            <Field
              label="Numéro de téléphone"
              name="phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              placeholder="01 97 00 00 00"
              hint="Nous vous appelons pour confirmer la livraison."
              error={errors.phone}
              onInput={clearError}
            />
          </div>
        </section>

        <section aria-labelledby="h-delivery">
          <h2 id="h-delivery" className="text-lg font-semibold">
            Livraison
          </h2>
          <div className="mt-5 grid gap-5 md:grid-cols-2">
            <Field label="Ville" name="city" error={errors.city} onInput={clearError} autoComplete="address-level2" />
            <Field label="Quartier" name="district" error={errors.district} onInput={clearError} />
            <div className="md:col-span-2">
              <Field
                label="Adresse précise de livraison"
                name="address"
                textarea
                placeholder="Rue, repère, couleur du portail…"
                error={errors.address}
                onInput={clearError}
                autoComplete="street-address"
              />
            </div>
            <div className="md:col-span-2">
              <Field
                label="Instructions supplémentaires (facultatif)"
                name="notes"
                textarea
                placeholder="Horaires de disponibilité, personne à contacter…"
                error={errors.notes}
                onInput={clearError}
                required={false}
              />
            </div>
          </div>
        </section>

        <section aria-labelledby="h-payment" className="border border-forest-line bg-forest-deep p-5">
          <h2 id="h-payment" className="font-semibold">
            Paiement à la livraison
          </h2>
          <p className="mt-2 text-sm text-fog">
            Aucun paiement en ligne. Vous réglez le montant total au livreur, à la réception de votre commande.
          </p>
        </section>
      </div>

      <aside className="lg:col-span-5" aria-label="Récapitulatif de la commande">
        <div className="border border-line p-5 md:p-6 lg:sticky lg:top-28">
          <h2 className="text-lg font-semibold">Récapitulatif</h2>
          <ul className="mt-5 divide-y divide-line">
            {items.map((i) => (
              <li key={i.key} className="flex gap-4 py-4">
                <div className="relative aspect-square w-16 shrink-0 overflow-hidden bg-surface">
                  <ProductImage src={i.image} alt="" sizes="64px" />
                </div>
                <div className="min-w-0 flex-1 text-sm">
                  <p className="truncate font-semibold uppercase">{i.name}</p>
                  <p className="text-fog">
                    {i.color}, taille {i.size}, quantité {i.quantity}
                  </p>
                  {issues[i.key] && <p className="mt-1 text-danger">{issues[i.key]}</p>}
                </div>
                <p className="shrink-0 text-sm tabular-nums">{formatPrice(i.unitPrice * i.quantity)}</p>
              </li>
            ))}
          </ul>
          <dl className="mt-2 space-y-2 border-t border-line pt-4 text-sm">
            <div className="flex justify-between">
              <dt className="text-fog">Total des produits</dt>
              <dd className="tabular-nums">{formatPrice(subtotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-fog">Frais de livraison</dt>
              <dd className="tabular-nums">{formatPrice(deliveryFee)}</dd>
            </div>
            <div className="flex justify-between border-t border-line pt-3 text-base font-semibold">
              <dt>Total à payer à la livraison</dt>
              <dd className="tabular-nums">{formatPrice(subtotal + deliveryFee)}</dd>
            </div>
          </dl>

          <label className="mt-6 flex cursor-pointer items-start gap-3 text-sm">
            <input
              type="checkbox"
              name="confirm"
              onChange={() => clearError("confirm")}
              aria-invalid={errors.confirm ? true : undefined}
              aria-describedby={errors.confirm ? "err-confirm" : undefined}
              className="mt-0.5 h-5 w-5 shrink-0 accent-forest"
            />
            <span>Je confirme que mes informations sont exactes et que je paierai à la livraison.</span>
          </label>
          {errors.confirm && (
            <p id="err-confirm" className="mt-2 text-sm text-danger">
              {errors.confirm}
            </p>
          )}

          {state.status === "error" && state.message && (
            <p role="alert" className="mt-5 border border-danger/40 p-3 text-sm text-danger">
              {state.message}
            </p>
          )}
          {!ordersOpen && (
            <p role="status" className="mt-5 border border-line p-3 text-sm text-fog">
              {closedMessage}
            </p>
          )}

          <button
            type="submit"
            disabled={pending || blocking || !ordersOpen}
            className="btn btn-primary mt-6 w-full"
          >
            {pending ? "Enregistrement…" : "Confirmer ma commande"}
          </button>
          <Link href="/panier" className="mt-4 block text-center text-sm text-fog underline underline-offset-4 hover:text-paper">
            Modifier mon panier
          </Link>
        </div>
      </aside>
    </form>
  );
}

type FieldProps = {
  label: string;
  name: string;
  error?: string;
  hint?: string;
  textarea?: boolean;
  type?: string;
  inputMode?: React.HTMLAttributes<HTMLInputElement>["inputMode"];
  autoComplete?: string;
  placeholder?: string;
  required?: boolean;
  onInput: (name: string) => void;
};

function Field({ label, name, error, hint, textarea, type = "text", required = true, onInput, ...rest }: FieldProps) {
  const id = `f-${name}`;
  const describedBy = [hint && !error && `${id}-hint`, error && `${id}-err`].filter(Boolean).join(" ") || undefined;
  const common = {
    id,
    name,
    required,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": describedBy,
    onInput: () => onInput(name),
    placeholder: rest.placeholder,
    autoComplete: rest.autoComplete,
  };
  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-sm font-medium">
        {label}
      </label>
      {textarea ? (
        <textarea {...common} rows={3} className={cn("field resize-y")} />
      ) : (
        <input {...common} type={type} inputMode={rest.inputMode} className="field" />
      )}
      {hint && !error && (
        <p id={`${id}-hint`} className="mt-2 text-xs text-smoke">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-err`} className="mt-2 text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
