import type { Metadata } from "next";
import { Suspense } from "react";
import { CollectionView } from "@/components/shop/CollectionView";
import { PageHeading } from "@/components/shop/PageHeading";
import { getProducts, getSettings } from "@/lib/data";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Collection",
  description: "Tous les T-shirts LACHOR du DROP 01. Paiement à la livraison.",
  alternates: { canonical: "/collection" },
};

export default async function CollectionPage() {
  const [products, settings] = await Promise.all([getProducts(), getSettings()]);
  return (
    <div className="mx-auto max-w-[1600px] px-5 pb-24 md:px-10 md:pb-32">
      <PageHeading title="Collection" intro={`${settings.drop_label}. Choisissez votre coloris, puis votre taille sur la page du modèle.`} />
      <Suspense fallback={<div className="min-h-[50vh]" />}>
        <CollectionView products={products} />
      </Suspense>
    </div>
  );
}
