import { Emblem } from "@/components/brand/Emblem";

/**
 * Titre des pages intérieures : aplat vert pleine largeur, titre blanc en capitales fines,
 * emblème en filigrane.
 */
export function PageHeading({ title, intro }: { title: string; intro?: string }) {
  return (
    <div className="page-band relative mx-[calc(50%-50vw)] mb-14 overflow-hidden text-white md:mb-20">
      <Emblem
        className="pointer-events-none absolute -right-10 top-1/2 h-[180%] w-auto -translate-y-1/2 text-white opacity-[0.05] md:right-[8%]"
      />
      <div className="relative flex flex-col items-center px-5 pb-12 pt-14 text-center md:pb-16 md:pt-20">
        <h1 className="title-xl">{title}</h1>
        <span aria-hidden="true" className="mt-6 h-0.5 w-10 bg-forest-bright" />
        {intro && <p className="mt-6 max-w-xl text-sm leading-relaxed text-white/75">{intro}</p>}
      </div>
    </div>
  );
}
