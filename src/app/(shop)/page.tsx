import Link from "next/link";
import { BrandStory } from "@/components/shop/BrandStory";
import { DropPicker } from "@/components/shop/DropPicker";
import { Hero } from "@/components/shop/Hero";
import { Marquee } from "@/components/shop/Marquee";
import { ProductCard } from "@/components/shop/ProductCard";
import { Runway, type RunwayLook } from "@/components/shop/Runway";
import { SloganWall } from "@/components/shop/SloganWall";
import { getProducts, getSettings } from "@/lib/data";
import { formatDropDate, formatPrice } from "@/lib/format";
import { LOOKS } from "@/lib/looks";
import { gridEntries } from "@/lib/product-utils";

export const revalidate = 60;

export default async function HomePage() {
  const [settings, products] = await Promise.all([getSettings(), getProducts()]);
  const featured = products.slice(0, 6);
  const prices = [...new Set(products.map((p) => p.price))];
  const intro = `${settings.drop_label}. ${prices.length === 1 ? `Chaque T-shirt à ${formatPrice(prices[0])}. ` : ""}Paiement à la livraison.`;
  // Avec 2 à 4 modèles, le drop se présente dans l'arche ; au-delà, en grille
  const usePicker = featured.length >= 2 && featured.length <= 4;
  const looks: RunwayLook[] = LOOKS.flatMap((l) => {
    const product = products.find((p) => p.slug === l.productSlug);
    return product ? [{ image: l.image, alt: l.alt, view: l.view, product }] : [];
  });

  return (
    <>
      <Hero settings={settings} />

      <Marquee
        items={[
          settings.slogan,
          "Discipline",
          "Constance",
          `${settings.drop_label} — ${formatDropDate(settings.launch_date)}`,
          "Détermination",
          "Confiance",
        ]}
      />

      {looks.length >= 2 && (
        <section aria-labelledby="h-looks" className="mx-auto max-w-[1600px] px-5 pt-24 md:px-10 md:pt-32">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4 md:mb-4">
            <h2 id="h-looks" className="font-display text-[clamp(2.25rem,6vw,5rem)] uppercase leading-[0.9]">
              Le défilé.
            </h2>
            <p className="max-w-xs text-sm text-fog">
              Faites défiler les looks, choisissez votre taille et ajoutez la pièce au panier.
            </p>
          </div>
          <Runway looks={looks} />
        </section>
      )}

      <section id="drop" aria-labelledby="h-drop" className="mx-auto max-w-[1600px] px-5 py-24 md:px-10 md:py-32">
        <h2 id="h-drop" className="font-display text-[clamp(2.75rem,8vw,7rem)] uppercase leading-[0.9]">
          The first drop.
        </h2>

        {featured.length === 0 ? (
          <p className="mt-16 text-fog">Les modèles du drop arrivent bientôt.</p>
        ) : usePicker ? (
          <div className="mt-12 md:mt-16">
            <DropPicker products={featured} intro={intro} />
          </div>
        ) : (
          <>
            <p className="mt-6 max-w-sm text-fog">{intro}</p>
            <div className="mt-12 grid grid-cols-2 gap-x-3 gap-y-12 md:mt-16 md:gap-x-6 lg:grid-cols-3">
              {gridEntries(featured).map(({ product, color }, i) => (
                <ProductCard key={`${product.id}-${color ?? ""}`} product={product} initialColor={color} priority={i < 2} />
              ))}
            </div>
            <div className="mt-16 flex justify-center">
              <Link href="/collection" className="btn btn-ghost">
                Voir toute la collection
              </Link>
            </div>
          </>
        )}
      </section>

      <BrandStory text={settings.brand_story} />

      <SloganWall slogan={settings.slogan} />
    </>
  );
}
