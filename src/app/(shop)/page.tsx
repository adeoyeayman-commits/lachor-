import Link from "next/link";
import { BrandStory } from "@/components/shop/BrandStory";
import { Hero } from "@/components/shop/Hero";
import { ProductCard } from "@/components/shop/ProductCard";
import { SloganWall } from "@/components/shop/SloganWall";
import { getProducts, getSettings } from "@/lib/data";
import { formatPrice } from "@/lib/format";
import { gridEntries } from "@/lib/product-utils";

export const revalidate = 60;

export default async function HomePage() {
  const [settings, products] = await Promise.all([getSettings(), getProducts()]);
  const featured = products.slice(0, 6);
  const prices = [...new Set(products.map((p) => p.price))];

  return (
    <>
      <Hero settings={settings} />

      <section id="drop" aria-labelledby="h-drop" className="mx-auto max-w-[1600px] px-5 py-24 md:px-10 md:py-32">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <h2 id="h-drop" className="font-display text-[clamp(2.75rem,8vw,7rem)] uppercase leading-[0.9]">
            The first drop.
          </h2>
          <p className="max-w-sm text-fog">
            {settings.drop_label}.{" "}
            {prices.length === 1 ? `Chaque T-shirt à ${formatPrice(prices[0])}. ` : ""}
            Paiement à la livraison.
          </p>
        </div>

        {featured.length === 0 ? (
          <p className="mt-16 text-fog">Les modèles du drop arrivent bientôt.</p>
        ) : (
          <div className="mt-12 grid grid-cols-2 gap-x-3 gap-y-12 md:mt-16 md:gap-x-6 lg:grid-cols-3">
            {gridEntries(featured).map(({ product, color }, i) => (
              <ProductCard key={`${product.id}-${color ?? ""}`} product={product} initialColor={color} priority={i < 2} />
            ))}
          </div>
        )}

        <div className="mt-16 flex justify-center">
          <Link href="/collection" className="btn btn-ghost">
            Voir toute la collection
          </Link>
        </div>
      </section>

      <BrandStory text={settings.brand_story} />

      <SloganWall slogan={settings.slogan} />
    </>
  );
}
