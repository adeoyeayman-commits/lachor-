import Image from "next/image";
import Link from "next/link";
import { Emblem } from "@/components/brand/Emblem";
import { Logo } from "@/components/brand/Logo";
import { formatDropDate } from "@/lib/format";
import type { Settings } from "@/lib/types";
import { Countdown } from "./Countdown";

export function Hero({ settings }: { settings: Settings }) {
  const dropDate = formatDropDate(settings.launch_date);

  return (
    <section aria-label="Lancement" className="grain relative flex min-h-[100svh] flex-col overflow-hidden bg-ink md:h-[100svh] md:min-h-[640px]">
      {/* Visuel : photo éditoriale (Admin > Paramètres) ou composition provisoire */}
      {settings.hero_image_url ? (
        <Image
          src={settings.hero_image_url}
          alt=""
          fill
          priority
          sizes="100vw"
          unoptimized={settings.hero_image_url.endsWith(".svg")}
          className="animate-fade object-cover object-center"
        />
      ) : (
        <div
          aria-hidden="true"
          className="animate-fade absolute inset-0 bg-[radial-gradient(120%_80%_at_78%_18%,#0b3d2a_0%,#06221a_28%,#000_68%)]"
        />
      )}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-b from-ink/60 via-ink/10 to-ink"
      />

      <div className="relative mx-auto flex w-full max-w-[1600px] flex-1 flex-col justify-end px-5 pb-6 pt-20 md:px-10 md:pb-10">
        {/* Emblème de la marque : occupe l'espace libre au-dessus du slogan */}
        <div className="flex flex-1 items-center justify-center py-6 md:absolute md:right-[8%] md:top-[13%] md:flex-none md:py-0">
          <div className="relative">
            <div
              aria-hidden="true"
              className="absolute inset-[-30%] rounded-full bg-[radial-gradient(closest-side,rgba(29,90,65,0.55),transparent)] blur-2xl"
            />
            <Emblem
              title={`Emblème ${settings.brand_name}`}
              className="animate-emblem relative aspect-square h-[clamp(150px,30svh,320px)] w-auto text-paper md:h-[clamp(160px,34svh,380px)]"
            />
          </div>
        </div>

        <div className="animate-fade grid gap-8 md:grid-cols-12 md:items-end">
          <div className="md:col-span-7">
            <p className="text-[0.8rem] font-semibold tracking-[0.2em] text-fog">
              {settings.drop_label} — {dropDate}
            </p>
            <h1 className="mt-4 max-w-[14ch] font-display text-[clamp(2.4rem,7.4vw,6.5rem)] uppercase leading-[0.9]">
              {settings.slogan}.
            </h1>
          </div>
          <div className="flex flex-col gap-5 md:col-span-5 md:items-end md:text-right">
            <p className="text-sm text-fog">
              Ouverture du drop
              <Countdown target={settings.launch_date} className="mt-1 block text-base font-semibold text-paper" />
            </p>
            <Link href="/collection" className="btn btn-primary w-full md:w-auto">
              Découvrir la collection
            </Link>
          </div>
        </div>

        {/* Le mot-symbole occupe toute la largeur : c'est l'élément fort de la page */}
        <div className="mt-10 overflow-hidden md:mt-14">
          <div className="animate-rise">
            <Logo className="w-full text-paper" title={settings.brand_name} />
          </div>
        </div>
      </div>
    </section>
  );
}
