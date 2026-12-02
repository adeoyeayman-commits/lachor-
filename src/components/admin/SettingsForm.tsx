"use client";

import { useState, useTransition } from "react";
import { saveSettings } from "@/actions/admin";
import { cn } from "@/lib/format";
import type { Settings } from "@/lib/types";
import { ImageUploader } from "./ImageUploader";

/** ISO → "AAAA-MM-JJTHH:MM" à l'heure du Bénin (UTC+1) pour le champ datetime-local */
function toLocalInput(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const benin = new Date(d.getTime() + 60 * 60 * 1000);
  return benin.toISOString().slice(0, 16);
}

export function SettingsForm({ settings }: { settings: Settings }) {
  const [values, setValues] = useState({ ...settings, launch_date: toLocalInput(settings.launch_date), delivery_fee: String(settings.delivery_fee) });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();

  const set = <K extends keyof typeof values>(key: K, value: (typeof values)[K]) => setValues((v) => ({ ...v, [key]: value }));

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    start(async () => {
      const res = await saveSettings(values);
      setErrors(res.fields ?? {});
      setMessage({ ok: res.ok, text: res.message ?? "" });
    });
  };

  const text = (key: keyof typeof values, label: string, opts: { hint?: string; placeholder?: string; type?: string; textarea?: boolean } = {}) => (
    <label className="block">
      <span className="mb-2 block text-sm font-medium">{label}</span>
      {opts.textarea ? (
        <textarea
          className="field"
          rows={key === "history_text" ? 10 : 4}
          value={String(values[key] ?? "")}
          onChange={(e) => set(key, e.target.value as never)}
          aria-invalid={errors[key] ? true : undefined}
        />
      ) : (
        <input
          className="field"
          type={opts.type ?? "text"}
          placeholder={opts.placeholder}
          value={String(values[key] ?? "")}
          onChange={(e) => set(key, e.target.value as never)}
          aria-invalid={errors[key] ? true : undefined}
        />
      )}
      {opts.hint && !errors[key] && <span className="mt-1.5 block text-xs text-faint">{opts.hint}</span>}
      {errors[key] && <span className="mt-1.5 block text-sm text-danger">{errors[key]}</span>}
    </label>
  );

  return (
    <form onSubmit={onSubmit} noValidate className="max-w-3xl space-y-10 pb-28">
      {message && (
        <p role="status" className={cn("border p-3 text-sm", message.ok ? "border-emerald-400/40 text-emerald-700" : "border-danger/40 text-danger")}>
          {message.text}
        </p>
      )}

      <Section title="Marque">
        <div className="grid gap-5 md:grid-cols-2">
          {text("brand_name", "Nom de la boutique")}
          {text("slogan", "Slogan")}
          <div className="md:col-span-2">{text("history_text", "Notre histoire (page d’accueil)", { textarea: true, hint: "Le texte qui retrace l’histoire de la marque. Laissez une ligne vide entre deux paragraphes." })}</div>
          <div className="md:col-span-2">{text("brand_story", "Texte « état d’esprit » (page À propos)", { textarea: true })}</div>
        </div>
      </Section>

      <Section title="Lancement">
        <div className="grid gap-5 md:grid-cols-2">
          {text("drop_label", "Nom du drop", { placeholder: "DROP 01" })}
          {text("launch_date", "Date et heure de lancement (heure du Bénin)", { type: "datetime-local" })}
          <label className="flex cursor-pointer items-start gap-3 text-sm md:col-span-2">
            <input type="checkbox" checked={values.orders_open} onChange={(e) => set("orders_open", e.target.checked)} className="mt-0.5 h-5 w-5 accent-forest" />
            <span>
              Commandes ouvertes
              <span className="block text-muted">Décochez pour présenter la collection sans accepter de commandes (avant le drop, rupture…).</span>
            </span>
          </label>
        </div>
      </Section>

      <Section title="Photo ou vidéo d’accueil">
        <p className="mb-4 text-sm text-muted">
          Photo ou vidéo éditoriale plein écran. Format paysage conseillé (au moins 2400 px de large pour une photo, 1920 px pour une vidéo), sujet plutôt en haut ou à droite. La vidéo se lance toute seule, sans le son et en boucle.
        </p>
        <ImageUploader
          images={values.hero_image_url ? [values.hero_image_url] : []}
          onChange={(imgs) => set("hero_image_url", imgs[imgs.length - 1] ?? "")}
          folder="hero"
          max={1}
          allowVideo
          error={errors.hero_image_url}
        />
      </Section>

      <Section title="Livraison">
        <div className="grid gap-5 md:grid-cols-2">
          {text("delivery_fee", "Frais de livraison (FCFA)", { hint: "Ajoutés au total de chaque commande. 0 pour une livraison offerte." })}
          <div className="md:col-span-2">{text("delivery_info", "Informations de livraison (page produit)", { textarea: true })}</div>
        </div>
      </Section>

      <Section title="Contact et réseaux">
        <div className="grid gap-5 md:grid-cols-2">
          {text("contact_phone", "Téléphone", { placeholder: "+229 01 00 00 00 00" })}
          {text("contact_whatsapp", "WhatsApp", { placeholder: "+229 01 00 00 00 00", hint: "Avec l’indicatif pays." })}
          {text("contact_email", "E-mail", { type: "email" })}
          {text("contact_address", "Adresse ou ville")}
          {text("instagram_url", "Lien Instagram", { placeholder: "https://instagram.com/…" })}
          {text("tiktok_url", "Lien TikTok", { placeholder: "https://www.tiktok.com/@…" })}
        </div>
        <p className="mt-3 text-xs text-faint">Les champs vides ne s’affichent pas sur le site.</p>
      </Section>

      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-bg/95 px-5 py-3 backdrop-blur md:left-60 md:px-10">
        <div className="flex justify-end">
          <button type="submit" disabled={pending} className="btn btn-primary min-h-11">
            {pending ? "Enregistrement…" : "Enregistrer les paramètres"}
          </button>
        </div>
      </div>
    </form>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="border-t border-line pt-8">
      <h2 className="mb-5 text-lg font-semibold">{title}</h2>
      {children}
    </section>
  );
}
