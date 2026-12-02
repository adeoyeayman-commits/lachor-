import "server-only";
import { isSupabaseConfigured } from "./env";
import { formatPrice } from "./format";
import { createPublicClient } from "./supabase/public";
import { isPushConfigured, sendPush, type PushMessage, type PushTarget } from "./webpush";

/** Envoie un message à tous les appareils des administrateurs ; ne lève jamais d'erreur */
async function broadcast(message: PushMessage): Promise<number> {
  const secret = process.env.ORDER_SERVER_SECRET;
  if (!isPushConfigured() || !isSupabaseConfigured || !secret) return 0;
  const db = createPublicClient();
  const { data, error } = await db.rpc("get_push_subscriptions", { p_secret: secret });
  if (error || !Array.isArray(data) || data.length === 0) return 0;

  const results = await Promise.all((data as PushTarget[]).map((t) => sendPush(t, message)));
  // Appareils désabonnés ou réinstallés : on les oublie
  await Promise.all(
    results.filter((r) => r.gone).map((r) => db.rpc("delete_push_subscription", { p_secret: secret, p_endpoint: r.endpoint })),
  );
  const failed = results.filter((r) => !r.ok && !r.gone);
  if (failed.length) console.error("[push]", failed.map((r) => r.status).join(","));
  return results.filter((r) => r.ok).length;
}

/** Limite le temps d'attente : la notification ne doit jamais retarder le client */
async function withTimeout<T>(p: Promise<T>, ms: number, fallback: T): Promise<T> {
  return Promise.race([p.catch(() => fallback), new Promise<T>((r) => setTimeout(() => r(fallback), ms))]);
}

type OrderSummary = {
  id: string;
  order_number: string;
  customer_name: string;
  city: string;
  district?: string;
  total: number;
  order_items?: { quantity: number; product_name: string; color: string; size: string }[];
};

export async function notifyNewOrder(token: string): Promise<void> {
  const secret = process.env.ORDER_SERVER_SECRET;
  if (!isPushConfigured() || !secret) return;
  await withTimeout(
    (async () => {
      const { data } = await createPublicClient().rpc("get_order_by_token", { p_secret: secret, p_token: token });
      const o = data as OrderSummary | null;
      if (!o) return 0;
      const items = (o.order_items ?? []).map((i) => `${i.quantity}× ${i.product_name} ${i.color} ${i.size}`).join(", ");
      return broadcast({
        title: `Nouvelle commande · ${formatPrice(o.total)}`,
        body: `${o.order_number} — ${o.customer_name}, ${o.city}${o.district ? ` (${o.district})` : ""}\n${items}`,
        url: `/admin/commandes/${o.id}`,
        tag: `order-${o.order_number}`,
      });
    })(),
    6000,
    0,
  );
}

export async function notifyNewMessage(name: string, message: string): Promise<void> {
  await withTimeout(
    broadcast({
      title: "Nouveau message de contact",
      body: `${name} : ${message.length > 120 ? `${message.slice(0, 117)}…` : message}`,
      url: "/admin/messages",
      tag: "contact",
    }),
    5000,
    0,
  );
}

export async function notifyTest(): Promise<number> {
  return withTimeout(
    broadcast({
      title: "Notifications LACHOR activées",
      body: "Vous serez prévenu ici à chaque nouvelle commande.",
      url: "/admin",
      tag: "test",
    }),
    6000,
    0,
  );
}
