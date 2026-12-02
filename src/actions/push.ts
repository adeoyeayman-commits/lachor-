"use server";

import { z } from "zod";
import { getAdminOrNull } from "@/lib/admin";
import { notifyTest } from "@/lib/notify";
import { isPushConfigured } from "@/lib/webpush";

const subscriptionSchema = z.object({
  endpoint: z.string().url().startsWith("https://").max(1000),
  keys: z.object({
    p256dh: z.string().min(20).max(200),
    auth: z.string().min(8).max(100),
  }),
  device: z.string().max(200).optional(),
});

export type PushActionResult = { ok: boolean; message: string };

/** Enregistre cet appareil pour recevoir les notifications de commande */
export async function savePushSubscription(input: unknown): Promise<PushActionResult> {
  const admin = await getAdminOrNull();
  if (!admin) return { ok: false, message: "Session expirée. Reconnectez-vous." };
  if (!isPushConfigured()) return { ok: false, message: "Les notifications ne sont pas encore configurées sur le serveur." };
  const parsed = subscriptionSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Abonnement invalide. Réessayez." };

  const { endpoint, keys, device } = parsed.data;
  const { error } = await admin.supabase.from("push_subscriptions").upsert(
    { endpoint, p256dh: keys.p256dh, auth: keys.auth, device: device ?? null, user_id: admin.user.id },
    { onConflict: "endpoint" },
  );
  if (error) {
    console.error("[push] save", error.message);
    return { ok: false, message: "Impossible d’enregistrer cet appareil. Réessayez." };
  }
  return { ok: true, message: "Cet appareil recevra une notification à chaque commande." };
}

export async function removePushSubscription(endpoint: string): Promise<PushActionResult> {
  const admin = await getAdminOrNull();
  if (!admin) return { ok: false, message: "Session expirée. Reconnectez-vous." };
  await admin.supabase.from("push_subscriptions").delete().eq("endpoint", String(endpoint).slice(0, 1000));
  return { ok: true, message: "Notifications désactivées sur cet appareil." };
}

export async function sendTestPush(): Promise<PushActionResult> {
  const admin = await getAdminOrNull();
  if (!admin) return { ok: false, message: "Session expirée. Reconnectez-vous." };
  const sent = await notifyTest();
  return sent > 0
    ? { ok: true, message: `Notification de test envoyée à ${sent} appareil${sent > 1 ? "s" : ""}.` }
    : { ok: false, message: "Aucun appareil n’a reçu le test. Désactivez puis réactivez les notifications." };
}

export async function countPushDevices(): Promise<number> {
  const admin = await getAdminOrNull();
  if (!admin) return 0;
  const { count } = await admin.supabase.from("push_subscriptions").select("id", { count: "exact", head: true });
  return count ?? 0;
}
