import type { Metadata } from "next";
import Link from "next/link";
import { AdminHeading } from "@/components/admin/AdminHeading";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { requireAdmin } from "@/lib/admin";
import { cn, formatDateTime, formatPrice, STATUS_LABELS, STATUS_ORDER } from "@/lib/format";
import type { Order, OrderStatus } from "@/lib/types";

export const metadata: Metadata = { title: "Commandes" };

const PAGE_SIZE = 25;

type Props = { searchParams: Promise<{ statut?: string; q?: string; page?: string }> };

export default async function OrdersPage({ searchParams }: Props) {
  const { supabase } = await requireAdmin();
  const sp = await searchParams;
  const status = STATUS_ORDER.includes(sp.statut as OrderStatus) ? (sp.statut as OrderStatus) : null;
  const q = (sp.q ?? "").trim().slice(0, 60);
  const page = Math.max(1, Number.parseInt(sp.page ?? "1", 10) || 1);

  let query = supabase
    .from("orders")
    .select("id, order_number, customer_name, phone, city, district, total, status, created_at", { count: "exact" })
    .order("created_at", { ascending: false })
    .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);

  if (status) query = query.eq("status", status);
  if (q) {
    // Recherche par numéro de commande, nom ou téléphone (caractères spéciaux neutralisés)
    const safe = q.replace(/[%,()*\\]/g, " ");
    query = query.or(`order_number.ilike.%${safe}%,customer_name.ilike.%${safe}%,phone.ilike.%${safe}%`);
  }

  const { data, count, error } = await query;
  const orders = (data ?? []) as Order[];
  const pages = Math.max(1, Math.ceil((count ?? 0) / PAGE_SIZE));

  const link = (next: { statut?: string | null; page?: number }) => {
    const p = new URLSearchParams();
    const st = next.statut === undefined ? status : next.statut;
    if (st) p.set("statut", st);
    if (q) p.set("q", q);
    if (next.page && next.page > 1) p.set("page", String(next.page));
    const s = p.toString();
    return `/admin/commandes${s ? `?${s}` : ""}`;
  };

  return (
    <>
      <AdminHeading title="Commandes">
        <form className="flex w-full gap-2 md:w-auto" role="search">
          {status && <input type="hidden" name="statut" value={status} />}
          <label htmlFor="q" className="sr-only">
            Rechercher
          </label>
          <input id="q" name="q" defaultValue={q} placeholder="N°, nom ou téléphone" className="field min-h-11 md:w-72" />
          <button type="submit" className="btn btn-ghost min-h-11 px-4">
            Chercher
          </button>
        </form>
      </AdminHeading>

      <nav aria-label="Filtrer par statut" className="-mx-1 mb-6 flex gap-1 overflow-x-auto pb-1">
        {[null, ...STATUS_ORDER].map((s) => (
          <Link
            key={s ?? "all"}
            href={link({ statut: s, page: 1 })}
            aria-current={status === s ? "page" : undefined}
            className={cn(
              "whitespace-nowrap border px-3 py-2 text-sm",
              status === s ? "border-fg bg-fg text-bg" : "border-line text-muted hover:text-fg",
            )}
          >
            {s ? STATUS_LABELS[s] : "Toutes"}
          </Link>
        ))}
      </nav>

      {error && <p className="text-danger">Impossible de charger les commandes.</p>}

      {orders.length === 0 ? (
        <p className="border border-line p-8 text-center text-muted">
          {q || status ? "Aucune commande ne correspond à ce filtre." : "Aucune commande pour le moment."}
        </p>
      ) : (
        <div className="overflow-x-auto border border-line">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="border-b border-line text-muted">
              <tr>
                <th className="px-4 py-3 font-medium">Commande</th>
                <th className="px-4 py-3 font-medium">Client</th>
                <th className="px-4 py-3 font-medium">Livraison</th>
                <th className="px-4 py-3 font-medium">Total</th>
                <th className="px-4 py-3 font-medium">Statut</th>
                <th className="px-4 py-3 font-medium">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {orders.map((o) => (
                <tr key={o.id} className="hover:bg-surface">
                  <td className="px-4 py-3">
                    <Link href={`/admin/commandes/${o.id}`} className="font-medium underline-offset-4 hover:underline">
                      {o.order_number}
                    </Link>
                  </td>
                  <td className="px-4 py-3">
                    {o.customer_name}
                    <span className="block text-xs text-muted">{o.phone}</span>
                  </td>
                  <td className="px-4 py-3 text-muted">
                    {o.district}, {o.city}
                  </td>
                  <td className="px-4 py-3 tabular-nums">{formatPrice(o.total)}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={o.status} />
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-muted">{formatDateTime(o.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {pages > 1 && (
        <nav aria-label="Pagination" className="mt-6 flex items-center justify-between text-sm">
          {page > 1 ? (
            <Link href={link({ page: page - 1 })} className="btn btn-ghost min-h-10 px-4">
              Précédent
            </Link>
          ) : (
            <span />
          )}
          <span className="text-muted">
            Page {page} sur {pages}
          </span>
          {page < pages ? (
            <Link href={link({ page: page + 1 })} className="btn btn-ghost min-h-10 px-4">
              Suivant
            </Link>
          ) : (
            <span />
          )}
        </nav>
      )}
    </>
  );
}
