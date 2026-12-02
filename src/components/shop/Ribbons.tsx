import { Emblem } from "@/components/brand/Emblem";
import { cn } from "@/lib/format";

/** Deux rubans croisés qui défilent en sens inverse (vert et noir) */
export function Ribbons({ items, className }: { items: string[]; className?: string }) {
  const row = (tone: "green" | "black", hidden: boolean) => (
    <div className="flex shrink-0 items-center" aria-hidden={hidden || undefined}>
      {items.map((t, i) => (
        <span key={i} className="flex items-center">
          <span className="whitespace-nowrap px-7 text-[clamp(0.8rem,1.6vw,1.05rem)] font-normal uppercase tracking-[0.32em] md:px-10">
            {t}
          </span>
          <Emblem className={cn("h-4 w-auto shrink-0 md:h-5", tone === "green" ? "text-white/80" : "text-forest-bright")} />
        </span>
      ))}
    </div>
  );

  return (
    <section data-fx-skip aria-label={items.join(", ")} className={cn("relative overflow-hidden py-14 md:py-20", className)}>
      <div className="relative z-10 -mx-[5%] rotate-[-3deg] bg-forest py-4 text-white shadow-[0_20px_40px_-20px_rgba(0,0,0,0.5)] md:py-5">
        <div className="ribbon-left flex w-max">
          {row("green", false)}
          {row("green", true)}
        </div>
      </div>
      <div className="relative -mx-[5%] -mt-3 rotate-[2.5deg] bg-night py-4 text-white md:py-5">
        <div className="ribbon-right flex w-max">
          {row("black", true)}
          {row("black", true)}
        </div>
      </div>
    </section>
  );
}
