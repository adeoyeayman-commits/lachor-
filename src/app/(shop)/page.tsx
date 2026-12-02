import Link from "next/link";
import { Emblem } from "@/components/brand/Emblem";
import { BrandFilm } from "@/components/shop/BrandFilm";
import { Hero } from "@/components/shop/Hero";
import { ProductImage } from "@/components/shop/ProductImage";
import { Reveal } from "@/components/shop/Reveal";
import { Ribbons } from "@/components/shop/Ribbons";
import { ScrollTee } from "@/components/shop/ScrollTee";
import { StoryText } from "@/components/shop/StoryText";
import { TiltCard } from "@/components/shop/TiltCard";
import { getProducts, getSettings } from "@/lib/data";
import { formatDropDate, formatPrice } from "@/lib/format";
import { galleryImages } from "@/lib/product-utils";

export const revalidate = 60;

export default async function HomePage() {
  const [settings, products] = await Promise.all([getSettings(), getProducts()]);
  const story = (settings.history_text || settings.brand_story).trim();
  const featured = products.slice(0, 3);
  const showcase = products.find((p) => galleryImages(p).length >= 2);

  return (
    <>
      <Hero settings={settings} />

      <Ribbons
        items={[settings.slogan, `${settings.brand_name} Bénin`, settings.drop_label, "Discipline", "Constance", "Les légendes ne meurent jamais"]}
      />

      {/* Film de marque */}
      <BrandFilm />

      {/* Notre histoire : halo vert et emblème en filigrane */}
      <div className="story-glow relative overflow-hidden">
      <Emblem className="pointer-events-none absolute left-1/2 top-[18%] h-[70vmin] w-auto -translate-x-1/2 text-forest opacity-[0.04]" />
      <section aria-labelledby="h-histoire" className="relative mx-auto max-w-[1400px] px-5 pb-24 pt-10 md:px-10 md:pb-32 md:pt-14">
        <div className="mx-auto flex max-w-2xl flex-col items-center text-center">
          <h2 id="h-histoire" className="title-xl">
            Notre histoire
          </h2>
          <span aria-hidden="true" className="mt-8 h-10 w-px bg-forest" />
          <Reveal className="mt-8">
            <StoryText text={story} />
          </Reveal>
          <Link href="/a-propos" className="btn btn-ghost mt-12">
            En savoir plus
          </Link>
        </div>
      </section>
      </div>

      {showcase && <ScrollTee product={showcase} />}

      {/* Le drop */}
      <section aria-labelledby="h-drop" className="grain bg-forest text-white">
        <div className="relative mx-auto max-w-[1400px] px-5 py-24 md:px-10 md:py-32">
          <Reveal className="flex flex-col items-center text-center">
            <h2 id="h-drop" className="title-xl">
              {settings.drop_label}
            </h2>
            <p className="mt-5 max-w-lg text-sm leading-relaxed text-white/75">
              Lancement le {formatDropDate(settings.launch_date)}. Chaque pièce est payée à la livraison.
            </p>
          </Reveal>

          {featured.length > 0 ? (
            <ul
              className={`mx-auto mt-14 grid max-w-5xl gap-x-6 gap-y-14 md:mt-20 ${featured.length === 1 ? "max-w-md" : featured.length === 2 ? "sm:grid-cols-2" : "sm:grid-cols-2 lg:grid-cols-3"}`}
            >
              {featured.map((p, i) => (
                <li key={p.id}>
                  <Reveal delay={i * 140} className="flex flex-col items-center text-center">
                  <TiltCard className="w-full">
                    <Link href={`/produit/${p.slug}`} data-cursor="view" className="relative block aspect-square w-full overflow-hidden bg-bg">
                      <ProductImage src={galleryImages(p)[0]} alt={p.name} sizes="(min-width: 640px) 45vw, 100vw" priority={i < 2} />
                    </Link>
                  </TiltCard>
                  <h3 className="title-sm mt-6">{p.name}</h3>
                  <p className="mt-2 text-sm text-white/75">{formatPrice(p.price)}</p>
                  <Link href={`/produit/${p.slug}`} className="btn btn-white mt-6">
                    Voir le t-shirt
                  </Link>
                  </Reveal>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-14 text-center text-white/75">Les pièces du drop arrivent bientôt.</p>
          )}

          <div className="mt-16 flex justify-center">
            <Link href="/produits" className="label border-b border-white pb-1 [margin-right:-0.24em]">
              Toute la collection
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
