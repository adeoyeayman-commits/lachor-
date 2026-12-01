import Link from "next/link";
import { RevealWords } from "./RevealWords";

/** Bloc "état d'esprit" sur fond vert LACHOR */
export function BrandStory({ text, withLink = true }: { text: string; withLink?: boolean }) {
  const sentences = text.split(/(?<=[.!?])\s+/).filter(Boolean);
  const [first, ...rest] = sentences;

  return (
    <section aria-labelledby="h-story" className="grain bg-forest-deep">
      <div className="relative mx-auto grid max-w-[1600px] gap-10 px-5 py-24 md:grid-cols-12 md:px-10 md:py-36">
        <h2 id="h-story" className="text-sm text-paper/60 md:col-span-3">
          L’état d’esprit
        </h2>
        <div className="md:col-span-9">
          <RevealWords
            text={first ?? ""}
            className="max-w-[22ch] font-display text-[clamp(2rem,4.6vw,4.25rem)] uppercase leading-[0.98]"
          />
          {rest.length > 0 && (
            <p className="mt-10 max-w-[46ch] text-lg leading-relaxed text-paper/80 md:text-xl">{rest.join(" ")}</p>
          )}
          {withLink && (
            <Link href="/a-propos" className="btn btn-ghost mt-12">
              Lire notre histoire
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}
