import { Emblem } from "@/components/brand/Emblem";

/** Bandeau de texte qui défile en continu (s'arrête si l'utilisateur limite les animations) */
export function Marquee({ items }: { items: string[] }) {
  const row = (hidden: boolean) => (
    <div className="flex shrink-0 items-center" aria-hidden={hidden || undefined}>
      {items.map((t, i) => (
        <span key={i} className="flex items-center">
          <span className="whitespace-nowrap px-6 font-display text-[clamp(1.5rem,4.2vw,3.25rem)] uppercase leading-none md:px-10">
            {t}
          </span>
          <Emblem className="h-[clamp(1.25rem,3vw,2.25rem)] w-auto shrink-0 text-forest-line" />
        </span>
      ))}
    </div>
  );

  return (
    <section aria-label={items.join(", ")} className="overflow-hidden border-y border-line bg-ink py-6 md:py-8">
      <div className="animate-marquee flex w-max">
        {row(false)}
        {row(true)}
      </div>
    </section>
  );
}
