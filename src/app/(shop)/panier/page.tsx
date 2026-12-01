import type { Metadata } from "next";
import { CartView } from "@/components/cart/CartView";
import { PageHeading } from "@/components/shop/PageHeading";
import { getSettings } from "@/lib/data";

export const metadata: Metadata = {
  title: "Panier",
  robots: { index: false },
};

export default async function CartPage() {
  const settings = await getSettings();
  return (
    <div className="mx-auto max-w-[1600px] px-5 pb-24 md:px-10 md:pb-32">
      <PageHeading title="Panier" />
      <CartView deliveryFee={settings.delivery_fee} />
    </div>
  );
}
