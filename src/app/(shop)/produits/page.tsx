import type { Metadata } from "next";
import { Suspense } from "react";
import { CollectionView } from "@/components/shop/CollectionView";
import { PageHeading } from "@/components/shop/PageHeading";
import { Runway, type RunwayLook } from "@/components/shop/Runway";
import { getProducts, getSettings } from "@/lib/data";
import { LOOKS } from "@/lib/looks";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Produits",
  description: "La collection LACHOR : le défilé des looks et tous les T-shirts du DROP 01. Paiement à la livraison.",
  alternates: { canonical: "/produits" },
};

export default async function ProductsPage() {
  const [products, settings] = await Promise.all([getProducts(), getSettings()]);
  const looks: RunwayLook[] = LOOKS.flatMap((l) => {
    const product = products.find((p) => p.slug === l.productSlug);
    return product ? [{ image: l.image, alt: l.alt, view: l.view, product }] : [];
  });

  return (
    <div className="mx-auto max-w-[1400px] px-5 pb-24 md:px-10 md:pb-32">
      <PageHeading
        title="Collection"
        intro={`${settings.drop_label}. Faites défiler les looks, puis choisissez votre pièce et votre taille.`}
      />

      {looks.length >= 2 && (
        <section aria-labelledby="h-looks" className="mb-24 md:mb-32">
          <h2 id="h-looks" className="sr-only">
            Le défilé
          </h2>
          <Runway looks={looks} />
        </section>
      )}

      <section aria-labelledby="h-pieces">
        <h2 id="h-pieces" className="title-lg mb-8 text-center">
          Les pièces
        </h2>
        <Suspense fallback={<div className="min-h-[50vh]" />}>
          <CollectionView products={products} />
        </Suspense>
      </section>
    </div>
  );
}
