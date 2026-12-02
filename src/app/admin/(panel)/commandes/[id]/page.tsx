import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminHeading } from "@/components/admin/AdminHeading";
import { OrderStatusForm } from "@/components/admin/OrderStatusForm";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { requireAdmin } from "@/lib/admin";
import { formatDateTime, formatPrice, STATUS_LABELS, whatsappLink } from "@/lib/format";
import type { OrderHistoryEntry, OrderWithItems } from "@/lib/types";

export const metadata: Metadata = { title: "Commande" };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function OrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const { supabase } = await requireAdmin();

  const [{ data }, { data: history }] = await Promise.all([
    supabase.from("orders").select("*, order_items(*)").eq("id", id).maybeSingle(),
    supabase.from("order_status_history").select("id, status, note, created_at").eq("order_id", id).order("created_at", { ascending: false }),
  ]);
  if (!data) notFound();
  const order = data as OrderWithItems;

  return (
    <>
      <Link href="/admin/commandes" className="text-sm text-muted underline underline-offset-4 hover:text-fg">
        Toutes les commandes
      </Link>
      <div className="mt-4">
        <AdminHeading title={order.order_number}>
          <StatusBadge status={order.status} />
        </AdminHeading>
      </div>

      <div className="grid gap-10 xl:grid-cols-3">
        <div className="space-y-10 xl:col-span-2">
          <section aria-labelledby="h-client" className="border border-line p-5">
            <h2 id="h-client" className="font-semibold">
              Client
            </h2>
            <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-muted">Nom</dt>
                <dd className="mt-1">{order.customer_name}</dd>
              </div>
              <div>
                <dt className="text-muted">Téléphone</dt>
                <dd className="mt-1 flex flex-wrap gap-x-4">
                  <a href={`tel:${order.phone}`} className="underline underline-offset-4">
                    {order.phone}
                  </a>
                  <a
                    href={whatsappLink(order.phone, `Bonjour ${order.customer_name}, c’est LACHOR au sujet de votre commande ${order.order_number}.`)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-muted underline underline-offset-4 hover:text-fg"
                  >
                    WhatsApp
                  </a>
                </dd>
              </div>
              <div>
                <dt className="text-muted">Ville, quartier</dt>
                <dd className="mt-1">
                  {order.city}, {order.district}
                </dd>
              </div>
              <div>
                <dt className="text-muted">Passée le</dt>
                <dd className="mt-1">{formatDateTime(order.created_at)}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-muted">Adresse précise</dt>
                <dd className="mt-1 whitespace-pre-line">{order.address}</dd>
              </div>
              {order.notes && (
                <div className="sm:col-span-2">
                  <dt className="text-muted">Instructions du client</dt>
                  <dd className="mt-1 whitespace-pre-line">{order.notes}</dd>
                </div>
              )}
            </dl>
          </section>

          <section aria-labelledby="h-items">
            <h2 id="h-items" className="font-semibold">
              Produits commandés
            </h2>
            <div className="mt-4 overflow-x-auto border border-line">
              <table className="w-full min-w-[520px] text-left text-sm">
                <thead className="border-b border-line text-muted">
                  <tr>
                    <th className="px-4 py-3 font-medium">Produit</th>
                    <th className="px-4 py-3 font-medium">Couleur</th>
                    <th className="px-4 py-3 font-medium">Taille</th>
                    <th className="px-4 py-3 font-medium">Qté</th>
                    <th className="px-4 py-3 text-right font-medium">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {order.order_items.map((i) => (
                    <tr key={i.id}>
                      <td className="px-4 py-3">
                        {i.product_name}
                        <span className="block text-xs text-muted">{formatPrice(i.unit_price)} l’unité</span>
                      </td>
                      <td className="px-4 py-3">{i.color}</td>
                      <td className="px-4 py-3">{i.size}</td>
                      <td className="px-4 py-3 tabular-nums">{i.quantity}</td>
                      <td className="px-4 py-3 text-right tabular-nums">{formatPrice(i.line_total)}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="border-t border-line">
                  <tr>
                    <td colSpan={4} className="px-4 py-2 text-muted">
                      Produits
                    </td>
                    <td className="px-4 py-2 text-right tabular-nums">{formatPrice(order.subtotal)}</td>
                  </tr>
                  <tr>
                    <td colSpan={4} className="px-4 py-2 text-muted">
                      Livraison
                    </td>
                    <td className="px-4 py-2 text-right tabular-nums">{formatPrice(order.delivery_fee)}</td>
                  </tr>
                  <tr className="font-semibold">
                    <td colSpan={4} className="px-4 py-3">
                      À encaisser à la livraison
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">{formatPrice(order.total)}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </section>
        </div>

        <div className="space-y-10">
          <section aria-labelledby="h-status" className="border border-line p-5">
            <h2 id="h-status" className="mb-4 font-semibold">
              Modifier le statut
            </h2>
            <OrderStatusForm orderId={order.id} current={order.status} />
          </section>

          <section aria-labelledby="h-history">
            <h2 id="h-history" className="font-semibold">
              Historique
            </h2>
            <ol className="mt-4 space-y-4 border-l border-line pl-5 text-sm">
              {((history ?? []) as OrderHistoryEntry[]).map((h) => (
                <li key={h.id}>
                  <p className="font-medium">{STATUS_LABELS[h.status]}</p>
                  <p className="text-xs text-faint">{formatDateTime(h.created_at)}</p>
                  {h.note && <p className="mt-1 text-muted">{h.note}</p>}
                </li>
              ))}
            </ol>
          </section>
        </div>
      </div>
    </>
  );
}
