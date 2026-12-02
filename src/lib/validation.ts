import { z } from "zod";

const trimmed = (min: number, max: number, minMsg: string, maxMsg?: string) =>
  z
    .string({ required_error: minMsg, invalid_type_error: minMsg })
    .trim()
    .min(min, minMsg)
    .max(max, maxMsg ?? `${max} caractères maximum.`);

/** Numéros béninois (8 ou 10 chiffres, avec ou sans +229) et internationaux */
export const phoneSchema = z
  .string({ required_error: "Indiquez votre numéro de téléphone." })
  .trim()
  .transform((v) => v.replace(/[\s.\-()]/g, ""))
  .refine((v) => /^(\+|00)?\d{8,15}$/.test(v), {
    message: "Numéro invalide. Exemple : 01 97 00 00 00 ou +229 01 97 00 00 00.",
  })
  .transform((v) => (v.startsWith("00") ? `+${v.slice(2)}` : v));

export const checkoutSchema = z.object({
  name: trimmed(2, 100, "Indiquez votre nom complet."),
  phone: phoneSchema,
  city: trimmed(2, 80, "Indiquez votre ville."),
  district: trimmed(2, 80, "Indiquez votre quartier."),
  address: trimmed(5, 300, "Décrivez l’adresse de livraison (rue, repère, maison…)."),
  notes: z.string().trim().max(500, "500 caractères maximum.").optional().default(""),
  confirm: z.literal("on", {
    errorMap: () => ({ message: "Cochez la case pour confirmer vos informations." }),
  }),
});

export type CheckoutInput = z.infer<typeof checkoutSchema>;

export const contactSchema = z
  .object({
    name: trimmed(2, 100, "Indiquez votre nom."),
    phone: z
      .string()
      .trim()
      .transform((v) => v.replace(/[\s.\-()]/g, ""))
      .refine((v) => v === "" || /^(\+|00)?\d{8,15}$/.test(v), { message: "Numéro invalide." }),
    email: z.union([z.literal(""), z.string().trim().email("Adresse e-mail invalide.")]),
    message: trimmed(5, 3000, "Écrivez votre message (5 caractères minimum)."),
  })
  .refine((v) => v.phone !== "" || v.email !== "", {
    path: ["phone"],
    message: "Indiquez un téléphone ou un e-mail pour que nous puissions vous répondre.",
  });

export const cartLineSchema = z.object({
  productId: z.string().uuid(),
  color: z.string().trim().min(1).max(60),
  size: z.string().trim().min(1).max(20),
  quantity: z.number().int().min(1).max(10),
});

export const cartSchema = z.array(cartLineSchema).min(1, "Votre panier est vide.").max(30);

const hex = z
  .string()
  .trim()
  .regex(/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/, "Couleur hexadécimale invalide (ex : #0B3D2A).");

const imageUrl = z
  .string()
  .trim()
  .refine((v) => v.startsWith("/") || /^https:\/\//.test(v), "Lien de photo ou de vidéo invalide.");

export const productSchema = z
  .object({
    name: trimmed(1, 120, "Le nom est obligatoire."),
    slug: z
      .string()
      .trim()
      .min(1, "L’adresse (slug) est obligatoire.")
      .max(80)
      .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Utilisez uniquement des minuscules, chiffres et tirets."),
    description: z.string().trim().max(3000).default(""),
    price: z.coerce.number().int("Le prix doit être un nombre entier.").min(0).max(10_000_000),
    images: z.array(imageUrl).max(12, "12 photos maximum."),
    colors: z
      .array(
        z.object({
          name: trimmed(1, 40, "Nom de couleur manquant."),
          hex,
          image: z.union([imageUrl, z.literal("")]).optional(),
        }),
      )
      .min(1, "Ajoutez au moins une couleur.")
      .max(12),
    sizes: z.array(trimmed(1, 20, "Taille invalide.")).min(1, "Ajoutez au moins une taille.").max(12),
    is_active: z.boolean(),
    sort_order: z.coerce.number().int().min(-1000).max(1000),
    stock: z.array(
      z.object({
        color: z.string(),
        size: z.string(),
        stock: z.coerce.number().int("Stock entier attendu.").min(0, "Le stock ne peut pas être négatif.").max(100000),
      }),
    ),
  })
  .superRefine((p, ctx) => {
    const names = p.colors.map((c) => c.name.toLowerCase());
    if (new Set(names).size !== names.length) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["colors"], message: "Deux couleurs portent le même nom." });
    }
    const sizes = p.sizes.map((s) => s.toLowerCase());
    if (new Set(sizes).size !== sizes.length) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["sizes"], message: "Une taille est en double." });
    }
  });

export type ProductInput = z.infer<typeof productSchema>;

const optionalUrl = z
  .string()
  .trim()
  .max(300)
  .refine((v) => v === "" || /^https:\/\//.test(v), "Le lien doit commencer par https://");

export const settingsSchema = z.object({
  brand_name: trimmed(1, 60, "Le nom de la boutique est obligatoire."),
  slogan: trimmed(1, 120, "Le slogan est obligatoire."),
  drop_label: trimmed(1, 40, "Le nom du drop est obligatoire."),
  launch_date: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/, "Date de lancement invalide."),
  orders_open: z.boolean(),
  delivery_fee: z.coerce.number().int("Montant entier attendu.").min(0).max(1_000_000),
  delivery_info: z.string().trim().max(1000),
  brand_story: z.string().trim().max(3000),
  history_text: z.string().trim().max(8000),
  hero_image_url: z
    .string()
    .trim()
    .max(500)
    .refine((v) => v === "" || v.startsWith("/") || /^https:\/\//.test(v), "Lien de photo ou de vidéo invalide."),
  contact_phone: z.string().trim().max(40),
  contact_whatsapp: z.string().trim().max(40),
  contact_email: z.union([z.literal(""), z.string().trim().email("Adresse e-mail invalide.")]),
  contact_address: z.string().trim().max(200),
  instagram_url: optionalUrl,
  tiktok_url: optionalUrl,
});

export type SettingsInput = z.infer<typeof settingsSchema>;

/** Transforme les erreurs Zod en { champ: message } */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "_form";
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}
