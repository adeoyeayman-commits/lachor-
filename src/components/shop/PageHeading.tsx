/** En-tête des pages intérieures */
export function PageHeading({ title, intro }: { title: string; intro?: string }) {
  return (
    <div className="pb-10 pt-28 md:pb-14 md:pt-40">
      <h1 className="font-display text-[clamp(2.75rem,9vw,7.5rem)] uppercase leading-[0.9]">{title}</h1>
      {intro && <p className="mt-5 max-w-xl text-fog">{intro}</p>}
    </div>
  );
}
