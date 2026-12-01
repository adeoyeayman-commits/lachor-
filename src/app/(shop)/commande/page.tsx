import type { Metadata } from "next";
import { CheckoutForm } from "@/components/cart/CheckoutForm";
import { PageHeading } from "@/components/shop/PageHeading";
import { getSettings } from "@/lib/data";
import { formatDropDate } from "@/lib/format";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Commande",
  robots: { index: false },
};

export default async function CheckoutPage() {
  const settings = await getSettings();
  return (
    <div className="mx-auto max-w-[1600px] px-5 pb-24 md:px-10 md:pb-32">
      <PageHeading title="Commande" intro="Paiement à la livraison. Remplissez vos coordonnées, nous vous appelons pour confirmer." />
      <CheckoutForm
        deliveryFee={settings.delivery_fee}
        ordersOpen={settings.orders_open}
        closedMessage={`Les commandes ne sont pas encore ouvertes. Rendez-vous le ${formatDropDate(settings.launch_date)} pour le ${settings.drop_label}.`}
      />
    </div>
  );
}
