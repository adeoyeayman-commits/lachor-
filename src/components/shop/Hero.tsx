import Image from "next/image";
import Link from "next/link";
import { Emblem3D } from "./Emblem3D";
import { Parallax } from "./Parallax";
import { formatDropDate, isVideoUrl } from "@/lib/format";
import type { Settings } from "@/lib/types";
import { Countdown } from "./Countdown";
import { HeroVideo } from "./HeroVideo";

/** Bannière d'accueil : noire, centrée, emblème + slogan en capitales fines */
export function Hero({ settings }: { settings: Settings }) {
  const words = settings.slogan.trim().split(/\s+/);
  const mid = Math.ceil(words.length / 2);
  const lines = words.length > 2 ? [words.slice(0, 1).join(" "), words.slice(1).join(" ")] : [words.slice(0, mid).join(" "), words.slice(mid).join(" ")];

  return (
    <section data-fx-skip aria-label="Lancement" className="grain relative flex min-h-[82svh] touch-pan-y items-center justify-center overflow-hidden bg-night text-white">
      {settings.hero_image_url && isVideoUrl(settings.hero_image_url) ? (
        <HeroVideo src={settings.hero_image_url} />
      ) : settings.hero_image_url ? (
        <>
          <Image
            src={settings.hero_image_url}
            alt=""
            fill
            priority
            sizes="100vw"
            unoptimized={settings.hero_image_url.endsWith(".svg")}
            className="animate-fade object-cover"
          />
          <div aria-hidden="true" className="absolute inset-0 bg-night/60" />
        </>
      ) : (
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[radial-gradient(75%_65%_at_50%_35%,#14583d_0%,#0b3d2a_32%,#062419_58%,#0a0a0a_100%)]"
        />
      )}

      <div className="relative flex flex-col items-center px-5 py-20 text-center">
        <Parallax speed={180}>
          <Emblem3D title={`Emblème ${settings.brand_name}`} className="animate-emblem aspect-square h-[clamp(96px,17svh,170px)]" />
        </Parallax>
        <Parallax speed={90} fade={1.3} className="flex flex-col items-center">

        <h1 className="animate-fade-up mt-10 font-light uppercase leading-[1.25] tracking-[0.3em] [margin-right:-0.3em] text-[clamp(1.55rem,5.2vw,3.6rem)]">
          {lines.map((l, i) => (
            <span key={i} className="block">
              {l}
            </span>
          ))}
        </h1>

        <p className="animate-fade-up label mt-6 text-white/70 [margin-right:-0.24em]">
          {settings.brand_name} · Bénin
        </p>

        <div className="animate-fade-up mt-10 flex flex-col items-center gap-5">
          <Link href="/produits" className="btn btn-white">
            Découvrir la collection
          </Link>
          <p className="text-xs text-white/60">
            {settings.drop_label} — {formatDropDate(settings.launch_date)}
            <Countdown target={settings.launch_date} className="ml-1.5 text-white/85" />
          </p>
        </div>
        </Parallax>
      </div>
      {/* Indication de défilement */}
      <div aria-hidden="true" className="absolute bottom-6 left-1/2 flex -translate-x-1/2 flex-col items-center gap-2 text-white/50">
        <span className="label text-[0.55rem]">Défiler</span>
        <span className="scroll-cue h-10 w-px bg-white/40" />
      </div>
    </section>
  );
}
