import "server-only";
import { redirect } from "next/navigation";
import { isSupabaseConfigured } from "./env";
import { createSessionClient } from "./supabase/server";

/**
 * Vérifie que l'utilisateur est connecté ET inscrit dans admin_users.
 * À appeler dans chaque page et action de l'administration.
 */
export async function requireAdmin() {
  if (!isSupabaseConfigured) redirect("/admin/login");
  const supabase = await createSessionClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/admin/login");

  const { data: isAdmin, error } = await supabase.rpc("is_admin");
  if (error || !isAdmin) redirect("/admin/login?erreur=acces");

  return { supabase, user };
}

/** Variante pour les actions serveur : renvoie null au lieu de rediriger */
export async function getAdminOrNull() {
  if (!isSupabaseConfigured) return null;
  const supabase = await createSessionClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: isAdmin } = await supabase.rpc("is_admin");
  return isAdmin ? { supabase, user } : null;
}
