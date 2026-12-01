"use client";

import { useRef, useState } from "react";
import { ProductImage } from "@/components/shop/ProductImage";
import { createBrowserSupabase } from "@/lib/supabase/browser";

const BUCKET = "product-images";
const MAX_SIZE = 8 * 1024 * 1024; // 8 Mo
const ACCEPTED = ["image/jpeg", "image/png", "image/webp", "image/avif"];

/** Envoie un fichier vers Supabase Storage et renvoie son URL publique */
export async function uploadImage(file: File, folder: string): Promise<string> {
  if (!ACCEPTED.includes(file.type)) throw new Error(`${file.name} : format non accepté (JPG, PNG, WebP ou AVIF).`);
  if (file.size > MAX_SIZE) throw new Error(`${file.name} : fichier trop lourd (8 Mo maximum).`);
  const supabase = createBrowserSupabase();
  const ext = file.name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
  const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const { error } = await supabase.storage.from(BUCKET).upload(path, file, {
    cacheControl: "31536000",
    contentType: file.type,
    upsert: false,
  });
  if (error) throw new Error(`${file.name} : envoi impossible (${error.message}).`);
  return supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
}

type Props = {
  images: string[];
  onChange: (images: string[]) => void;
  folder: string;
  max?: number;
  error?: string;
};

export function ImageUploader({ images, onChange, folder, max = 12, error }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const onFiles = async (files: FileList | null) => {
    if (!files?.length) return;
    setBusy(true);
    setMessage(null);
    const added: string[] = [];
    const errors: string[] = [];
    for (const file of Array.from(files).slice(0, max - images.length)) {
      try {
        added.push(await uploadImage(file, folder));
      } catch (e) {
        errors.push((e as Error).message);
      }
    }
    onChange([...images, ...added]);
    setBusy(false);
    if (errors.length) setMessage(errors.join(" "));
    if (input.current) input.current.value = "";
  };

  const move = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= images.length) return;
    const next = [...images];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };

  return (
    <div>
      {images.length > 0 && (
        <ul className="mb-4 grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-6">
          {images.map((src, i) => (
            <li key={src} className="border border-line">
              <div className="relative aspect-[4/5] bg-surface">
                <ProductImage src={src} alt={`Photo ${i + 1}`} sizes="160px" />
                {i === 0 && <span className="absolute left-1 top-1 bg-ink px-1.5 py-0.5 text-[0.65rem]">Principale</span>}
              </div>
              <div className="grid grid-cols-3 text-xs">
                <button type="button" onClick={() => move(i, -1)} disabled={i === 0} className="py-2 hover:bg-surface disabled:opacity-30" aria-label={`Déplacer la photo ${i + 1} vers la gauche`}>
                  ←
                </button>
                <button type="button" onClick={() => move(i, 1)} disabled={i === images.length - 1} className="py-2 hover:bg-surface disabled:opacity-30" aria-label={`Déplacer la photo ${i + 1} vers la droite`}>
                  →
                </button>
                <button type="button" onClick={() => onChange(images.filter((_, k) => k !== i))} className="py-2 text-danger hover:bg-surface" aria-label={`Retirer la photo ${i + 1}`}>
                  ✕
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
      <input
        ref={input}
        type="file"
        accept={ACCEPTED.join(",")}
        multiple
        className="sr-only"
        id={`upload-${folder}`}
        onChange={(e) => onFiles(e.target.files)}
        disabled={busy || images.length >= max}
      />
      <label
        htmlFor={`upload-${folder}`}
        className="btn btn-ghost min-h-11 cursor-pointer px-4 text-[0.72rem]"
        aria-disabled={busy || images.length >= max}
      >
        {busy ? "Envoi en cours…" : "Ajouter des photos"}
      </label>
      <p className="mt-2 text-xs text-smoke">JPG, PNG, WebP ou AVIF, 8 Mo maximum. Format vertical 4:5 conseillé (ex : 1600 × 2000 px).</p>
      {(message || error) && <p className="mt-2 text-sm text-danger">{message ?? error}</p>}
    </div>
  );
}
