import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ClearCart } from "@/components/cart/ClearCart";
import { Celebrate } from "@/components/shop/Celebrate";
import { ProductImage } from "@/components/shop/ProductImage";
import { getSettings } from "@/lib/data";
import { isSupabaseConfigured } from "@/lib/env";
import { formatDateTime, formatPrice, whatsappLink } from "@/lib/format";
import { createPublicClient } from "@/lib/supabase/public";
import type { OrderWithItems } from "@/lib/types";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Commande confirmée",
  robots: { index: false, follow: false },
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function ConfirmationPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const secret = process.env.ORDER_SERVER_SECRET;
  if (!UUID.test(token) || !isSupabaseConfigured || !secret) notFound();

  // Le jeton secret de la commande (et non son numéro) protège l'accès à cette page
  const { data } = await createPublicClient().rpc("get_order_by_token", { p_secret: secret, p_token: token });
  if (!data) notFound();

  const order = data as OrderWithItems;
  const settings = await getSettings();

  return (
    <div className="mx-auto max-w-[1100px] px-5 pb-24 pt-14 md:px-10 md:pb-32 md:pt-20">
      <ClearCart />
      <div className="text-center">
        <Celebrate />
        <p className="text-sm text-muted">Merci {order.customer_name.split(" ")[0]}.</p>
        <h1 className="title-xl mt-3">Commande confirmée</h1>
      </div>

      <div className="mt-10 grid gap-px border border-line bg-line md:grid-cols-3">
        <div className="bg-bg p-6">
          <p className="text-sm text-muted">Numéro de commande</p>
          <p className="mt-2 text-lg font-medium tracking-[0.12em]">{order.order_number}</p>
        </div>
        <div className="bg-bg p-6">
          <p className="text-sm text-muted">À payer à la livraison</p>
          <p className="mt-2 text-lg font-medium">{formatPrice(order.total)}</p>
        </div>
        <div className="bg-bg p-6">
          <p className="text-sm text-muted">Passée le</p>
          <p className="mt-2 text-lg font-medium">{formatDateTime(order.created_at)}</p>
        </div>
      </div>

      <div className="mt-6 border border-forest-line bg-forest-soft p-5 md:p-6">
        <p className="font-semibold">Paiement à la livraison</p>
        <p className="mt-2 text-muted">
          Vous ne payez rien maintenant. Nous vous appelons au {order.phone} pour confirmer la livraison, puis vous
          réglez {formatPrice(order.total)} au livreur à la réception.
        </p>
      </div>

      <div className="mt-14 grid gap-12 md:grid-cols-5">
        <section aria-labelledby="h-items" className="md:col-span-3">
          <h2 id="h-items" className="text-lg font-semibold">
            Articles
          </h2>
          <ul className="mt-4 divide-y divide-line border-y border-line">
            {order.order_items.map((i) => (
              <li key={i.id} className="flex gap-4 py-4">
                <div className="relative aspect-square w-16 shrink-0 overflow-hidden bg-surface">
                  {i.image && <ProductImage src={i.image} alt="" sizes="64px" />}
                </div>
                <div className="min-w-0 flex-1 text-sm">
                  <p className="font-semibold uppercase">{i.product_name}</p>
                  <p className="text-muted">
                    {i.color}, taille {i.size}, quantité {i.quantity}
                  </p>
                </div>
                <p className="text-sm tabular-nums">{formatPrice(i.line_total)}</p>
              </li>
            ))}
          </ul>
          <dl className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-muted">Total des produits</dt>
              <dd>{formatPrice(order.subtotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted">Frais de livraison</dt>
              <dd>{formatPrice(order.delivery_fee)}</dd>
            </div>
            <div className="flex justify-between border-t border-line pt-3 text-base font-semibold">
              <dt>Total à payer</dt>
              <dd>{formatPrice(order.total)}</dd>
            </div>
          </dl>
        </section>

        <section aria-labelledby="h-addr" className="md:col-span-2">
          <h2 id="h-addr" className="text-lg font-semibold">
            Livraison
          </h2>
          <address className="mt-4 space-y-1 text-sm not-italic text-muted">
            <p className="text-fg">{order.customer_name}</p>
            <p>{order.phone}</p>
            <p>
              {order.district}, {order.city}
            </p>
            <p className="whitespace-pre-line">{order.address}</p>
            {order.notes && <p className="whitespace-pre-line pt-2">Note : {order.notes}</p>}
          </address>
          {settings.contact_whatsapp && (
            <a
              href={whatsappLink(settings.contact_whatsapp, `Bonjour, je vous contacte au sujet de ma commande ${order.order_number}.`)}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-ghost mt-8 w-full"
            >
              Nous écrire sur WhatsApp
            </a>
          )}
        </section>
      </div>

      <div className="mt-16 flex flex-col gap-3 sm:flex-row">
        <Link href="/produits" className="btn btn-primary">
          Continuer mes achats
        </Link>
        <Link href="/" className="btn btn-ghost">
          Retour à l’accueil
        </Link>
      </div>
      <p className="mt-6 text-xs text-faint">Conservez cette page ou notez votre numéro de commande.</p>
    </div>
  );
}
