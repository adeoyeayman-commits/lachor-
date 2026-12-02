import Link from "next/link";
import { Hero } from "@/components/shop/Hero";
import { ProductImage } from "@/components/shop/ProductImage";
import { getProducts, getSettings } from "@/lib/data";
import { formatDropDate, formatPrice } from "@/lib/format";
import { galleryImages } from "@/lib/product-utils";

export const revalidate = 60;

export default async function HomePage() {
  const [settings, products] = await Promise.all([getSettings(), getProducts()]);
  const story = (settings.history_text || settings.brand_story).trim();
  const paragraphs = story.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  const featured = products.slice(0, 3);

  return (
    <>
      <Hero settings={settings} />

      {/* Notre histoire */}
      <section aria-labelledby="h-histoire" className="mx-auto max-w-[1400px] px-5 py-24 md:px-10 md:py-32">
        <div className="mx-auto flex max-w-2xl flex-col items-center text-center">
          <h2 id="h-histoire" className="title-xl">
            Notre histoire
          </h2>
          <span aria-hidden="true" className="mt-8 h-10 w-px bg-line" />
          <div className="mt-8 space-y-6 text-[0.98rem] leading-[1.9] text-muted">
            {paragraphs.map((p, i) => (
              <p key={i} className="whitespace-pre-line">
                {p}
              </p>
            ))}
          </div>
          <Link href="/a-propos" className="btn btn-ghost mt-12">
            En savoir plus
          </Link>
        </div>
      </section>

      {/* Le drop */}
      <section aria-labelledby="h-drop" className="border-t border-line bg-surface">
        <div className="mx-auto max-w-[1400px] px-5 py-24 md:px-10 md:py-32">
          <div className="flex flex-col items-center text-center">
            <h2 id="h-drop" className="title-xl">
              {settings.drop_label}
            </h2>
            <p className="mt-5 max-w-lg text-sm leading-relaxed text-muted">
              Lancement le {formatDropDate(settings.launch_date)}. Chaque pièce est payée à la livraison.
            </p>
          </div>

          {featured.length > 0 ? (
            <ul
              className={`mx-auto mt-14 grid max-w-5xl gap-x-6 gap-y-14 md:mt-20 ${featured.length === 1 ? "max-w-md" : featured.length === 2 ? "sm:grid-cols-2" : "sm:grid-cols-2 lg:grid-cols-3"}`}
            >
              {featured.map((p, i) => (
                <li key={p.id} className="flex flex-col items-center text-center">
                  <Link href={`/produit/${p.slug}`} className="group relative block aspect-square w-full overflow-hidden bg-bg">
                    <ProductImage
                      src={galleryImages(p)[0]}
                      alt={p.name}
                      sizes="(min-width: 640px) 45vw, 100vw"
                      priority={i < 2}
                      className="transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                    />
                  </Link>
                  <h3 className="title-sm mt-6">{p.name}</h3>
                  <p className="mt-2 text-sm text-muted">{formatPrice(p.price)}</p>
                  <Link href={`/produit/${p.slug}`} className="btn btn-primary mt-6">
                    Voir le t-shirt
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-14 text-center text-muted">Les pièces du drop arrivent bientôt.</p>
          )}

          <div className="mt-16 flex justify-center">
            <Link href="/produits" className="label border-b border-fg pb-1 [margin-right:-0.24em]">
              Toute la collection
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
