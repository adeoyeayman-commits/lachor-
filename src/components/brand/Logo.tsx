import { cn } from "@/lib/format";

/**
 * Logo LACHOR.
 * Par défaut : mot-symbole provisoire dessiné en Archivo Black (vectoriel, couleur = currentColor).
 * Pour utiliser VOTRE logo : déposez-le dans /public/brand/ (SVG ou PNG blanc sur fond transparent)
 * et indiquez son chemin ci-dessous, par exemple "/brand/logo-officiel.svg".
 */
const CUSTOM_LOGO_SRC: string | null = null;

const VIEWBOX = "74 -700 4512 712";
const PATH = "M74 -688H295V-176H648V0H74Z M1192 0 1163 -97H922L893 0H667L918 -688H1175L1426 0ZM968 -251H1117L1045 -496H1041Z M2158 -405H1947Q1947 -465 1915.5 -500.0Q1884 -535 1826 -535Q1759 -535 1727.5 -493.0Q1696 -451 1696 -376V-312Q1696 -238 1727.5 -195.5Q1759 -153 1824 -153Q1888 -153 1921.0 -186.0Q1954 -219 1954 -279H2158Q2158 -138 2071.5 -63.0Q1985 12 1827 12Q1651 12 1560.5 -78.0Q1470 -168 1470 -344Q1470 -520 1560.5 -610.0Q1651 -700 1827 -700Q1980 -700 2069.0 -623.5Q2158 -547 2158 -405Z M2731 0V-261H2488V0H2267V-688H2488V-437H2731V-688H2952V0Z M3804 -344Q3804 -170 3707.0 -79.0Q3610 12 3432 12Q3254 12 3157.5 -78.5Q3061 -169 3061 -344Q3061 -519 3157.5 -609.5Q3254 -700 3432 -700Q3610 -700 3707.0 -609.0Q3804 -518 3804 -344ZM3287 -376V-312Q3287 -239 3324.0 -196.0Q3361 -153 3432 -153Q3503 -153 3540.5 -196.0Q3578 -239 3578 -312V-376Q3578 -449 3540.5 -492.0Q3503 -535 3432 -535Q3361 -535 3324.0 -492.0Q3287 -449 3287 -376Z M4433 -288 4586 0H4338L4216 -251H4134V0H3913V-688H4334Q4408 -688 4460.5 -659.5Q4513 -631 4539.5 -582.5Q4566 -534 4566 -477Q4566 -414 4532.0 -363.0Q4498 -312 4433 -288ZM4279 -531H4134V-404H4279Q4305 -404 4323.0 -422.5Q4341 -441 4341 -468Q4341 -495 4323.0 -513.0Q4305 -531 4279 -531Z";

export function Logo({ className, title = "LACHOR" }: { className?: string; title?: string }) {
  if (CUSTOM_LOGO_SRC) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={CUSTOM_LOGO_SRC} alt={title} className={cn("block h-auto", className)} />;
  }
  return (
    <svg viewBox={VIEWBOX} role="img" aria-label={title} className={cn("block h-auto", className)}>
      <path fill="currentColor" d={PATH} />
    </svg>
  );
}
