"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getAdminOrNull } from "@/lib/admin";
import { isSupabaseConfigured } from "@/lib/env";
import { createSessionClient } from "@/lib/supabase/server";
import type { OrderStatus } from "@/lib/types";
import { fieldErrors, productSchema, settingsSchema } from "@/lib/validation";

export type ActionResult = {
  ok: boolean;
  message?: string;
  fields?: Record<string, string>;
};

const FORBIDDEN: ActionResult = { ok: false, message: "Session expirée ou accès refusé. Reconnectez-vous." };

function refreshShop() {
  revalidatePath("/", "layout");
}

/* ------------------------------------------------------------------ */
/* Connexion                                                           */
/* ------------------------------------------------------------------ */

const loginSchema = z.object({
  email: z.string().trim().email("Adresse e-mail invalide."),
  password: z.string().min(1, "Mot de passe requis."),
});

export async function signIn(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  if (!isSupabaseConfigured) {
    return { ok: false, message: "Supabase n’est pas configuré (variables d’environnement manquantes)." };
  }
  const parsed = loginSchema.safeParse({ email: formData.get("email"), password: formData.get("password") });
  if (!parsed.success) return { ok: false, fields: fieldErrors(parsed.error) };

  const supabase = await createSessionClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) {
    // Message volontairement générique
    return { ok: false, message: "Identifiants incorrects." };
  }
  const { data: isAdmin } = await supabase.rpc("is_admin");
  if (!isAdmin) {
    await supabase.auth.signOut();
    return { ok: false, message: "Ce compte n’a pas accès à l’administration." };
  }
  redirect("/admin");
}

export async function signOut() {
  if (isSupabaseConfigured) {
    const supabase = await createSessionClient();
    await supabase.auth.signOut();
  }
  redirect("/admin/login");
}

/* ------------------------------------------------------------------ */
/* Produits                                                            */
/* ------------------------------------------------------------------ */

export async function saveProduct(productId: string | null, input: unknown): Promise<ActionResult & { id?: string }> {
  const admin = await getAdminOrNull();
  if (!admin) return FORBIDDEN;

  const parsed = productSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: "Certains champs sont à corriger.", fields: fieldErrors(parsed.error) };
  }
  const { stock, ...data } = parsed.data;
  const colors = data.colors.map((c) => ({ name: c.name, hex: c.hex.toUpperCase(), ...(c.image ? { image: c.image } : {}) }));

  const { data: id, error } = await admin.supabase.rpc("admin_save_product", {
    p_id: productId,
    p_data: { ...data, colors },
    p_stock: stock,
  });

  if (error) {
    if (error.code === "23505") {
      return { ok: false, message: "Cette adresse (slug) est déjà utilisée par un autre produit.", fields: { slug: "Déjà utilisée." } };
    }
    console.error("[saveProduct]", error.message);
    return { ok: false, message: "Enregistrement impossible. Réessayez." };
  }

  refreshShop();
  revalidatePath("/admin/produits");
  return { ok: true, id: id as string, message: "Produit enregistré." };
}

export async function deleteProduct(productId: string): Promise<ActionResult> {
  const admin = await getAdminOrNull();
  if (!admin) return FORBIDDEN;
  if (!z.string().uuid().safeParse(productId).success) return { ok: false, message: "Produit inconnu." };

  const { error } = await admin.supabase.from("products").delete().eq("id", productId);
  if (error) {
    console.error("[deleteProduct]", error.message);
    return { ok: false, message: "Suppression impossible." };
  }
  refreshShop();
  revalidatePath("/admin/produits");
  return { ok: true, message: "Produit supprimé." };
}

/* ------------------------------------------------------------------ */
/* Commandes                                                           */
/* ------------------------------------------------------------------ */

const STATUSES = ["pending", "confirmed", "shipped", "delivered", "cancelled"] as const;

export async function setOrderStatus(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const admin = await getAdminOrNull();
  if (!admin) return FORBIDDEN;

  const parsed = z
    .object({
      orderId: z.string().uuid(),
      status: z.enum(STATUSES),
      note: z.string().trim().max(500).optional().default(""),
    })
    .safeParse({
      orderId: formData.get("orderId"),
      status: formData.get("status"),
      note: formData.get("note") ?? "",
    });
  if (!parsed.success) return { ok: false, message: "Statut invalide." };

  const { error } = await admin.supabase.rpc("admin_set_order_status", {
    p_order_id: parsed.data.orderId,
    p_status: parsed.data.status as OrderStatus,
    p_note: parsed.data.note || null,
  });

  if (error) {
    if (error.message.includes("ORDER_ALREADY_CANCELLED")) {
      return { ok: false, message: "Cette commande est annulée : son statut ne peut plus changer." };
    }
    console.error("[setOrderStatus]", error.message);
    return { ok: false, message: "Mise à jour impossible." };
  }

  revalidatePath(`/admin/commandes/${parsed.data.orderId}`);
  revalidatePath("/admin/commandes");
  revalidatePath("/admin");
  // Une annulation remet du stock en vente
  if (parsed.data.status === "cancelled") refreshShop();
  return { ok: true, message: "Statut mis à jour." };
}

/* ------------------------------------------------------------------ */
/* Paramètres                                                          */
/* ------------------------------------------------------------------ */

export async function saveSettings(input: unknown): Promise<ActionResult> {
  const admin = await getAdminOrNull();
  if (!admin) return FORBIDDEN;

  const parsed = settingsSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: "Certains champs sont à corriger.", fields: fieldErrors(parsed.error) };
  }

  // La date saisie (AAAA-MM-JJTHH:MM) est interprétée à l'heure du Bénin (UTC+1)
  const launch = new Date(`${parsed.data.launch_date}:00+01:00`);
  if (Number.isNaN(launch.getTime())) return { ok: false, fields: { launch_date: "Date invalide." } };

  const values: Record<string, unknown> = { ...parsed.data, launch_date: launch.toISOString() };
  let { error } = await admin.supabase.from("settings").update(values).eq("id", 1);
  let note = "";
  // Base pas encore mise à jour : on enregistre le reste sans le texte « Notre histoire »
  if (error && error.message.includes("history_text")) {
    delete values.history_text;
    ({ error } = await admin.supabase.from("settings").update(values).eq("id", 1));
    note = " (le texte « Notre histoire » sera enregistrable après la mise à jour de la base)";
  }

  if (error) {
    console.error("[saveSettings]", error.message);
    return { ok: false, message: "Enregistrement impossible." };
  }
  refreshShop();
  return { ok: true, message: `Paramètres enregistrés${note}.` };
}

/* ------------------------------------------------------------------ */
/* Messages de contact                                                 */
/* ------------------------------------------------------------------ */

export async function setMessageHandled(id: string, handled: boolean): Promise<ActionResult> {
  const admin = await getAdminOrNull();
  if (!admin) return FORBIDDEN;
  if (!z.string().uuid().safeParse(id).success) return { ok: false, message: "Message inconnu." };
  const { error } = await admin.supabase.from("contact_messages").update({ handled }).eq("id", id);
  if (error) return { ok: false, message: "Mise à jour impossible." };
  revalidatePath("/admin/messages");
  revalidatePath("/admin");
  return { ok: true };
}
