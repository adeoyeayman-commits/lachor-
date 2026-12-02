/** En-tête centré des pages intérieures (titre en capitales fines) */
export function PageHeading({ title, intro }: { title: string; intro?: string }) {
  return (
    <div className="flex flex-col items-center pb-12 pt-14 text-center md:pb-16 md:pt-20">
      <h1 className="title-xl">{title}</h1>
      {intro && <p className="mt-5 max-w-xl text-sm leading-relaxed text-muted">{intro}</p>}
    </div>
  );
}
