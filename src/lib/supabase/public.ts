import { createClient } from "@supabase/supabase-js";
import { SUPABASE_ANON_KEY, SUPABASE_URL } from "@/lib/env";

/**
 * Client en lecture publique (clé anon, sans cookies) : permet la mise en cache des pages boutique.
 * Les règles RLS limitent ce client aux produits actifs, stocks et paramètres.
 */
export function createPublicClient() {
  return createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
