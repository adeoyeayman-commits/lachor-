/** En-tête centré des pages intérieures (titre en capitales fines) */
export function PageHeading({ title, intro }: { title: string; intro?: string }) {
  return (
    <div className="flex flex-col items-center pb-12 pt-14 text-center md:pb-16 md:pt-20">
      <h1 className="title-xl">{title}</h1>
      <span aria-hidden="true" className="mt-6 h-0.5 w-10 bg-forest" />
      {intro && <p className="mt-6 max-w-xl text-sm leading-relaxed text-muted">{intro}</p>}
    </div>
  );
}
