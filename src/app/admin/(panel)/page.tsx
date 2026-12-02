import Link from "next/link";
import { AdminHeading } from "@/components/admin/AdminHeading";
import { PushSetup } from "@/components/admin/PushSetup";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { vapidPublicKey } from "@/lib/webpush";
import { requireAdmin } from "@/lib/admin";
import { formatDateTime, formatPrice } from "@/lib/format";
import type { Order } from "@/lib/types";

type Stats = {
  total: number;
  pending: number;
  confirmed: number;
  shipped: number;
  delivered: number;
  cancelled: number;
  revenue: number;
  revenue_products: number;
};

export default async function DashboardPage() {
  const { supabase } = await requireAdmin();
  const [{ data: stats }, { data: recent }, { data: lowStock }, { count: newMessages }, { count: pushDevices }] = await Promise.all([
    supabase.rpc("admin_stats"),
    supabase
      .from("orders")
      .select("id, order_number, customer_name, city, total, status, created_at")
      .order("created_at", { ascending: false })
      .limit(8),
    supabase
      .from("product_variants")
      .select("color, size, stock, products(name, id)")
      .lte("stock", 3)
      .order("stock", { ascending: true })
      .limit(10),
    supabase.from("contact_messages").select("id", { count: "exact", head: true }).eq("handled", false),
    supabase.from("push_subscriptions").select("id", { count: "exact", head: true }),
  ]);

  const s = (stats ?? {}) as Partial<Stats>;
  const cards = [
    { label: "Commandes au total", value: s.total ?? 0, href: "/admin/commandes" },
    { label: "En attente", value: s.pending ?? 0, href: "/admin/commandes?statut=pending" },
    { label: "Confirmées", value: s.confirmed ?? 0, href: "/admin/commandes?statut=confirmed" },
    { label: "Expédiées", value: s.shipped ?? 0, href: "/admin/commandes?statut=shipped" },
    { label: "Livrées", value: s.delivered ?? 0, href: "/admin/commandes?statut=delivered" },
  ];

  const low = (lowStock ?? []) as unknown as { color: string; size: string; stock: number; products: { name: string; id: string } | null }[];

  return (
    <>
      <AdminHeading title="Tableau de bord" />

      <PushSetup publicKey={vapidPublicKey()} devices={pushDevices ?? 0} />

      {(newMessages ?? 0) > 0 && (
        <Link href="/admin/messages" className="mb-4 block border border-fg/30 p-4 text-sm hover:bg-surface">
          {newMessages} message{(newMessages ?? 0) > 1 ? "s" : ""} de contact à traiter
        </Link>
      )}

      <section aria-label="Chiffre d’affaires" className="border border-forest-line bg-forest-soft p-6">
        <p className="text-sm text-fg/70">Chiffre d’affaires des commandes livrées</p>
        <p className="mt-2 text-4xl font-semibold tabular-nums">{formatPrice(s.revenue ?? 0)}</p>
        <p className="mt-2 text-sm text-fg/60">
          Dont produits : {formatPrice(s.revenue_products ?? 0)}, frais de livraison :{" "}
          {formatPrice((s.revenue ?? 0) - (s.revenue_products ?? 0))}
        </p>
      </section>

      <section aria-label="Commandes par statut" className="mt-4 grid grid-cols-2 gap-px border border-line bg-line md:grid-cols-5">
        {cards.map((c) => (
          <Link key={c.label} href={c.href} className="bg-bg p-5 transition-colors hover:bg-surface">
            <p className="text-sm text-muted">{c.label}</p>
            <p className="mt-2 text-3xl font-semibold tabular-nums">{c.value}</p>
          </Link>
        ))}
      </section>

      <div className="mt-12 grid gap-12 xl:grid-cols-3">
        <section aria-labelledby="h-recent" className="xl:col-span-2">
          <div className="flex items-center justify-between">
            <h2 id="h-recent" className="text-lg font-semibold">
              Dernières commandes
            </h2>
            <Link href="/admin/commandes" className="text-sm text-muted underline underline-offset-4 hover:text-fg">
              Toutes les commandes
            </Link>
          </div>
          {(recent ?? []).length === 0 ? (
            <p className="mt-4 border border-line p-6 text-sm text-muted">Aucune commande pour le moment.</p>
          ) : (
            <ul className="mt-4 divide-y divide-line border-y border-line">
              {(recent as Order[]).map((o) => (
                <li key={o.id}>
                  <Link href={`/admin/commandes/${o.id}`} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3 hover:bg-surface md:px-2">
                    <span className="font-medium tabular-nums">{o.order_number}</span>
                    <span className="flex-1 truncate text-sm text-muted">
                      {o.customer_name}, {o.city}
                    </span>
                    <span className="text-sm tabular-nums">{formatPrice(o.total)}</span>
                    <StatusBadge status={o.status} />
                    <span className="w-full text-xs text-faint md:w-auto">{formatDateTime(o.created_at)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section aria-labelledby="h-low">
          <h2 id="h-low" className="text-lg font-semibold">
            Stocks faibles (3 ou moins)
          </h2>
          {low.length === 0 ? (
            <p className="mt-4 border border-line p-6 text-sm text-muted">Aucun stock faible.</p>
          ) : (
            <ul className="mt-4 divide-y divide-line border-y border-line text-sm">
              {low.map((v, i) => (
                <li key={i} className="flex items-center justify-between gap-3 py-3">
                  <Link href={`/admin/produits/${v.products?.id}`} className="truncate hover:text-muted">
                    {v.products?.name} <span className="text-muted">({v.color}, {v.size})</span>
                  </Link>
                  <span className={v.stock === 0 ? "text-danger" : "text-amber-800"}>{v.stock}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
