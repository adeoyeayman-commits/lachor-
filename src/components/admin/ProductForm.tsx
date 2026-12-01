"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { saveProduct } from "@/actions/admin";
import { DEFAULT_SIZES } from "@/lib/defaults";
import { cn, slugify } from "@/lib/format";
import type { Product } from "@/lib/types";
import { DeleteProductButton } from "./DeleteProductButton";
import { ImageUploader } from "./ImageUploader";

type ColorRow = { uid: string; name: string; hex: string; image: string };

let uidCounter = 0;
const uid = () => `c${Date.now().toString(36)}${(uidCounter++).toString(36)}`;

export function ProductForm({ product }: { product?: Product }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const isNew = !product;

  const [name, setName] = useState(product?.name ?? "");
  const [slug, setSlug] = useState(product?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(!isNew);
  const [description, setDescription] = useState(product?.description ?? "");
  const [price, setPrice] = useState(String(product?.price ?? 15000));
  const [isActive, setIsActive] = useState(product?.is_active ?? true);
  const [sortOrder, setSortOrder] = useState(String(product?.sort_order ?? 0));
  const [images, setImages] = useState<string[]>(product?.images ?? []);
  const [colors, setColors] = useState<ColorRow[]>(
    product?.colors.map((c) => ({ uid: uid(), name: c.name, hex: c.hex, image: c.image ?? "" })) ?? [
      { uid: uid(), name: "Noir", hex: "#000000", image: "" },
    ],
  );
  const [sizes, setSizes] = useState<string[]>(product?.sizes ?? DEFAULT_SIZES);
  const [customSize, setCustomSize] = useState("");
  // Stock indexé par identifiant interne de couleur (résiste aux renommages)
  const [stock, setStock] = useState<Record<string, string>>(() => {
    const map: Record<string, string> = {};
    if (product) {
      for (const row of colors) {
        for (const s of product.sizes) {
          const v = product.variants.find((x) => x.color === row.name && x.size === s);
          map[`${row.uid}|${s}`] = String(v?.stock ?? 0);
        }
      }
    }
    return map;
  });
  const [fillValue, setFillValue] = useState("10");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const folder = useMemo(() => (product?.id ? `products/${product.id}` : `products/new-${Date.now()}`), [product?.id]);

  const updateColor = (u: string, patch: Partial<ColorRow>) =>
    setColors((rows) => rows.map((r) => (r.uid === u ? { ...r, ...patch } : r)));

  const toggleSize = (s: string) =>
    setSizes((list) => (list.includes(s) ? list.filter((x) => x !== s) : sortSizes([...list, s])));

  const addCustomSize = () => {
    const s = customSize.trim().toUpperCase();
    if (!s || sizes.includes(s)) return;
    setSizes((list) => [...list, s]);
    setCustomSize("");
  };

  const fillAll = () => {
    const n = Math.max(0, Number.parseInt(fillValue, 10) || 0);
    const next: Record<string, string> = {};
    colors.forEach((c) => sizes.forEach((s) => (next[`${c.uid}|${s}`] = String(n))));
    setStock(next);
  };

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    const payload = {
      name,
      slug,
      description,
      price,
      images,
      is_active: isActive,
      sort_order: sortOrder,
      colors: colors.map((c) => ({ name: c.name.trim(), hex: c.hex, image: c.image })),
      sizes,
      stock: colors.flatMap((c) =>
        sizes.map((s) => ({ color: c.name.trim(), size: s, stock: stock[`${c.uid}|${s}`] ?? "0" })),
      ),
    };
    start(async () => {
      const res = await saveProduct(product?.id ?? null, payload);
      setErrors(res.fields ?? {});
      setMessage({ ok: res.ok, text: res.message ?? (res.ok ? "Enregistré." : "Erreur.") });
      if (res.ok && isNew && res.id) {
        router.replace(`/admin/produits/${res.id}?cree=1`);
      } else if (res.ok) {
        router.refresh();
      } else {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    });
  };

  const err = (key: string) => errors[key];
  const errorList = Object.entries(errors);

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-10 pb-28">
      {message && (
        <p role="status" className={cn("border p-3 text-sm", message.ok ? "border-emerald-400/40 text-emerald-300" : "border-danger/40 text-danger")}>
          {message.text}
          {!message.ok && errorList.length > 0 && (
            <span className="mt-1 block text-xs">{errorList.map(([, m]) => m).slice(0, 4).join(" ")}</span>
          )}
        </p>
      )}

      <Section title="Informations">
        <div className="grid gap-5 md:grid-cols-2">
          <Field label="Nom du produit" error={err("name")}>
            <input
              className="field"
              value={name}
              maxLength={120}
              onChange={(e) => {
                setName(e.target.value);
                if (!slugTouched) setSlug(slugify(e.target.value));
              }}
              aria-invalid={err("name") ? true : undefined}
            />
          </Field>
          <Field label="Adresse de la page (slug)" hint={`/produit/${slug || "…"}`} error={err("slug")}>
            <input
              className="field"
              value={slug}
              maxLength={80}
              onChange={(e) => {
                setSlugTouched(true);
                setSlug(slugify(e.target.value));
              }}
              aria-invalid={err("slug") ? true : undefined}
            />
          </Field>
          <Field label="Prix (FCFA)" error={err("price")}>
            <input
              className="field"
              inputMode="numeric"
              value={price}
              onChange={(e) => setPrice(e.target.value.replace(/[^\d]/g, ""))}
              aria-invalid={err("price") ? true : undefined}
            />
          </Field>
          <Field label="Ordre d’affichage" hint="Les plus petits nombres s’affichent en premier." error={err("sort_order")}>
            <input className="field" inputMode="numeric" value={sortOrder} onChange={(e) => setSortOrder(e.target.value.replace(/[^\d-]/g, ""))} />
          </Field>
          <div className="md:col-span-2">
            <Field label="Description" error={err("description")}>
              <textarea className="field" rows={5} maxLength={3000} value={description} onChange={(e) => setDescription(e.target.value)} />
            </Field>
          </div>
          <label className="flex cursor-pointer items-center gap-3 text-sm md:col-span-2">
            <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} className="h-5 w-5 accent-forest" />
            Visible sur la boutique
          </label>
        </div>
      </Section>

      <Section title="Photos" hint="La première photo est l’image principale.">
        <ImageUploader images={images} onChange={setImages} folder={folder} error={err("images")} />
      </Section>

      <Section title="Couleurs" hint="Associez une photo à chaque couleur pour qu’elle s’affiche quand le client la choisit.">
        <ul className="space-y-3">
          {colors.map((c, i) => (
            <li key={c.uid} className="grid gap-3 border border-line p-3 sm:grid-cols-[1fr_auto_1fr_auto] sm:items-end">
              <Field label="Nom" error={err(`colors.${i}.name`)}>
                <input className="field" value={c.name} maxLength={40} onChange={(e) => updateColor(c.uid, { name: e.target.value })} />
              </Field>
              <Field label="Teinte" error={err(`colors.${i}.hex`)}>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={/^#[0-9a-fA-F]{6}$/.test(c.hex) ? c.hex : "#000000"}
                    onChange={(e) => updateColor(c.uid, { hex: e.target.value.toUpperCase() })}
                    className="h-[3.25rem] w-14 cursor-pointer border border-line bg-surface p-1"
                    aria-label={`Teinte de ${c.name || "la couleur"}`}
                  />
                  <input className="field w-28" value={c.hex} maxLength={7} onChange={(e) => updateColor(c.uid, { hex: e.target.value })} aria-label="Code hexadécimal" />
                </div>
              </Field>
              <Field label="Photo associée">
                <select className="field" value={c.image} onChange={(e) => updateColor(c.uid, { image: e.target.value })}>
                  <option value="">Aucune</option>
                  {images.map((src, k) => (
                    <option key={src} value={src}>
                      Photo {k + 1}
                    </option>
                  ))}
                  {c.image && !images.includes(c.image) && <option value={c.image}>Photo actuelle</option>}
                </select>
              </Field>
              <button
                type="button"
                onClick={() => setColors((rows) => rows.filter((r) => r.uid !== c.uid))}
                disabled={colors.length === 1}
                className="min-h-[3.25rem] px-3 text-sm text-danger disabled:opacity-30"
              >
                Retirer
              </button>
            </li>
          ))}
        </ul>
        {err("colors") && <p className="mt-2 text-sm text-danger">{err("colors")}</p>}
        <button
          type="button"
          onClick={() => setColors((rows) => [...rows, { uid: uid(), name: "", hex: "#FFFFFF", image: "" }])}
          className="btn btn-ghost mt-4 min-h-11 px-4 text-[0.72rem]"
        >
          Ajouter une couleur
        </button>
      </Section>

      <Section title="Tailles">
        <div className="flex flex-wrap gap-2">
          {sortSizes([...new Set([...DEFAULT_SIZES, ...sizes])]).map((s) => (
            <button
              key={s}
              type="button"
              aria-pressed={sizes.includes(s)}
              onClick={() => toggleSize(s)}
              className={cn(
                "min-h-11 min-w-12 border px-3 text-sm font-semibold",
                sizes.includes(s) ? "border-paper bg-paper text-ink" : "border-line text-fog hover:text-paper",
              )}
            >
              {s}
            </button>
          ))}
        </div>
        <div className="mt-4 flex max-w-xs gap-2">
          <input
            className="field min-h-11"
            placeholder="Autre taille (ex : XS, 3XL)"
            value={customSize}
            maxLength={20}
            onChange={(e) => setCustomSize(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addCustomSize();
              }
            }}
            aria-label="Ajouter une taille"
          />
          <button type="button" onClick={addCustomSize} className="btn btn-ghost min-h-11 px-4 text-[0.72rem]">
            Ajouter
          </button>
        </div>
        {err("sizes") && <p className="mt-2 text-sm text-danger">{err("sizes")}</p>}
      </Section>

      <Section title="Stocks" hint="Nombre de pièces disponibles pour chaque couleur et taille. Le stock baisse automatiquement à chaque commande et remonte si une commande est annulée.">
        {colors.length === 0 || sizes.length === 0 ? (
          <p className="text-sm text-fog">Ajoutez au moins une couleur et une taille.</p>
        ) : (
          <>
            <div className="mb-4 flex max-w-sm items-end gap-2">
              <Field label="Remplir toutes les cases avec">
                <input className="field min-h-11" inputMode="numeric" value={fillValue} onChange={(e) => setFillValue(e.target.value.replace(/[^\d]/g, ""))} />
              </Field>
              <button type="button" onClick={fillAll} className="btn btn-ghost min-h-11 px-4 text-[0.72rem]">
                Appliquer
              </button>
            </div>
            <div className="overflow-x-auto border border-line">
              <table className="text-sm">
                <thead>
                  <tr className="border-b border-line text-fog">
                    <th className="px-3 py-2 text-left font-medium">Couleur</th>
                    {sizes.map((s) => (
                      <th key={s} className="px-2 py-2 font-medium">
                        {s}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {colors.map((c) => (
                    <tr key={c.uid}>
                      <th scope="row" className="whitespace-nowrap px-3 py-2 text-left font-normal">
                        <span className="mr-2 inline-block h-3 w-3 rounded-full border border-white/30 align-middle" style={{ backgroundColor: c.hex }} />
                        {c.name || "Sans nom"}
                      </th>
                      {sizes.map((s) => (
                        <td key={s} className="px-1 py-1">
                          <input
                            inputMode="numeric"
                            className="field min-h-10 w-16 px-2 text-center"
                            value={stock[`${c.uid}|${s}`] ?? "0"}
                            onChange={(e) => setStock((m) => ({ ...m, [`${c.uid}|${s}`]: e.target.value.replace(/[^\d]/g, "") }))}
                            aria-label={`Stock ${c.name} ${s}`}
                          />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </Section>

      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-ink/95 px-5 py-3 backdrop-blur md:left-60 md:px-10">
        <div className="flex flex-wrap items-center justify-end gap-3">
          {product && <DeleteProductButton id={product.id} name={product.name} redirectTo="/admin/produits" />}
          <button type="submit" disabled={pending} className="btn btn-primary min-h-11">
            {pending ? "Enregistrement…" : isNew ? "Créer le produit" : "Enregistrer les modifications"}
          </button>
        </div>
      </div>
    </form>
  );
}

const SIZE_ORDER = ["XXS", "XS", "S", "M", "L", "XL", "XXL", "2XL", "3XL", "XXXL", "4XL"];
function sortSizes(list: string[]): string[] {
  return [...list].sort((a, b) => {
    const ia = SIZE_ORDER.indexOf(a);
    const ib = SIZE_ORDER.indexOf(b);
    if (ia === -1 && ib === -1) return a.localeCompare(b, "fr", { numeric: true });
    if (ia === -1) return 1;
    if (ib === -1) return -1;
    return ia - ib;
  });
}

function Section({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="border-t border-line pt-8">
      <h2 className="text-lg font-semibold">{title}</h2>
      {hint && <p className="mt-1 max-w-2xl text-sm text-fog">{hint}</p>}
      <div className="mt-5">{children}</div>
    </section>
  );
}

function Field({ label, hint, error, children }: { label: string; hint?: string; error?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-medium">{label}</span>
      {children}
      {hint && !error && <span className="mt-1.5 block text-xs text-smoke">{hint}</span>}
      {error && <span className="mt-1.5 block text-sm text-danger">{error}</span>}
    </label>
  );
}
