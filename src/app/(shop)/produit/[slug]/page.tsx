import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProductView } from "@/components/shop/ProductView";
import { getProductBySlug, getSettings } from "@/lib/data";
import { SITE_URL } from "@/lib/env";
import { galleryImages, totalStock } from "@/lib/product-utils";

export const revalidate = 30;

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ couleur?: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) return { title: "Produit introuvable" };
  const image = galleryImages(product)[0];
  const description = product.description.slice(0, 155) || `${product.name}, T-shirt LACHOR.`;
  return {
    title: product.name,
    description,
    alternates: { canonical: `/produit/${product.slug}` },
    openGraph: {
      title: `${product.name} — LACHOR`,
      description,
      images: image && !image.endsWith(".svg") ? [{ url: image }] : undefined,
    },
  };
}

export default async function ProductPage({ params, searchParams }: Props) {
  const [{ slug }, { couleur }] = await Promise.all([params, searchParams]);
  const [product, settings] = await Promise.all([getProductBySlug(slug), getSettings()]);
  if (!product) notFound();

  // Données structurées pour Google
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.description,
    brand: { "@type": "Brand", name: settings.brand_name },
    image: galleryImages(product).map((src) => (src.startsWith("/") ? `${SITE_URL}${src}` : src)),
    offers: {
      "@type": "Offer",
      priceCurrency: "XOF",
      price: product.price,
      availability: totalStock(product) > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      url: `${SITE_URL}/produit/${product.slug}`,
    },
  };

  return (
    <div className="mx-auto max-w-[1600px] px-5 pb-24 pt-24 md:px-10 md:pb-32 md:pt-32">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <ProductView
        product={product}
        initialColor={couleur}
        settings={{
          delivery_fee: settings.delivery_fee,
          delivery_info: settings.delivery_info,
          orders_open: settings.orders_open,
          launch_date: settings.launch_date,
        }}
      />
    </div>
  );
}
