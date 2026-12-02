import type { Metadata } from "next";
import Link from "next/link";
import { Emblem } from "@/components/brand/Emblem";
import { PageHeading } from "@/components/shop/PageHeading";
import { Reveal } from "@/components/shop/Reveal";
import { TiltCard } from "@/components/shop/TiltCard";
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
  const paragraphs = settings.brand_story.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);

  return (
    <div className="mx-auto max-w-[1400px] px-5 pb-24 md:px-10 md:pb-32">
      <PageHeading title="À propos" />

      <section aria-label="L’état d’esprit" className="grid items-center gap-12 md:grid-cols-2 md:gap-20">
        <div className="max-w-xl">
          <h2 className="title-lg">L’état d’esprit</h2>
          <div className="mt-8 space-y-5 leading-[1.9] text-muted">
            {paragraphs.map((p, i) => (
              <p key={i} className="whitespace-pre-line">
                {p}
              </p>
            ))}
          </div>
          <p className="label mt-10 text-forest">{settings.slogan}</p>
        </div>

        <TiltCard max={12}>
          <div className="grain relative flex aspect-square items-center justify-center bg-[radial-gradient(80%_80%_at_50%_40%,#14583d_0%,#0b3d2a_45%,#062419_100%)] [transform-style:preserve-3d]">
            <Emblem
              title={`Emblème ${settings.brand_name}`}
              className="relative h-[42%] w-auto text-white drop-shadow-[0_20px_30px_rgba(0,0,0,0.45)]"
              style={{ transform: "translateZ(60px)" }}
            />
          </div>
        </TiltCard>
      </section>

      <section aria-labelledby="h-values" className="mt-24 border-t border-line pt-20 md:mt-32 md:pt-28">
        <h2 id="h-values" className="title-lg text-center">
          Ce que chaque pièce représente
        </h2>
        <dl className="mt-14 grid gap-12 text-center sm:grid-cols-2 lg:grid-cols-4">
          {VALUES.map((v, i) => (
            <Reveal key={v.title} delay={i * 120}>
              <dt className="title-sm text-forest">{v.title}</dt>
              <dd className="mx-auto mt-3 max-w-[26ch] text-sm leading-relaxed text-muted">{v.text}</dd>
            </Reveal>
          ))}
        </dl>
      </section>

      <section className="mt-24 flex flex-col items-center gap-6 bg-night px-5 py-20 text-center text-white md:mt-32">
        <p className="title-sm">
          {settings.drop_label} — {formatDropDate(settings.launch_date)}
        </p>
        <Link href="/produits" className="btn btn-primary">
          Découvrir la collection
        </Link>
      </section>
    </div>
  );
}
