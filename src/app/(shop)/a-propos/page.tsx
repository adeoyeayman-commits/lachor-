import type { Metadata } from "next";
import Link from "next/link";
import { BrandStory } from "@/components/shop/BrandStory";
import { PageHeading } from "@/components/shop/PageHeading";
import { getSettings } from "@/lib/data";
import { formatDropDate } from "@/lib/format";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "À propos",
  description: "LACHOR n’est pas simplement une marque de vêtements. C’est un état d’esprit : la discipline avant les excuses.",
  alternates: { canonical: "/a-propos" },
};

const VALUES = [
  { title: "Discipline", text: "Faire ce qui doit être fait, même quand personne ne regarde." },
  { title: "Constance", text: "Revenir chaque jour. Les résultats suivent la répétition." },
  { title: "Détermination", text: "Avancer malgré les obstacles, sans chercher d’excuses." },
  { title: "Confiance", text: "Porter ce que l’on construit, avec assurance." },
];

export default async function AboutPage() {
  const settings = await getSettings();
  return (
    <>
      <div className="mx-auto max-w-[1600px] px-5 md:px-10">
        <PageHeading title="À propos" intro={`${settings.brand_name}. Streetwear premium, pensé au Bénin pour l’Afrique.`} />
      </div>

      <BrandStory text={settings.brand_story} withLink={false} />

      <section aria-labelledby="h-values" className="mx-auto max-w-[1600px] px-5 py-24 md:px-10 md:py-32">
        <h2 id="h-values" className="font-display text-[clamp(2.25rem,6vw,4.5rem)] uppercase leading-[0.92]">
          Ce que chaque pièce représente.
        </h2>
        <dl className="mt-14 grid gap-px border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
          {VALUES.map((v) => (
            <div key={v.title} className="bg-ink p-6 md:p-8">
              <dt className="font-display text-2xl uppercase">{v.title}</dt>
              <dd className="mt-3 text-fog">{v.text}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="border-t border-line">
        <div className="mx-auto flex max-w-[1600px] flex-col gap-8 px-5 py-20 md:flex-row md:items-center md:justify-between md:px-10">
          <p className="font-display text-[clamp(1.75rem,4vw,3rem)] uppercase leading-none">
            {settings.drop_label} — {formatDropDate(settings.launch_date)}
          </p>
          <Link href="/collection" className="btn btn-primary">
            Découvrir la collection
          </Link>
        </div>
      </section>
    </>
  );
}
