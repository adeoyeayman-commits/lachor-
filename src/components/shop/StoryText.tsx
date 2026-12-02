import { Emblem } from "@/components/brand/Emblem";
import { cn } from "@/lib/format";

/** Une ligne entièrement en capitales (ex. « CONSISTENCY OVER EXCUSES. », « LACHOR® ») */
function isCaps(line: string): boolean {
  const letters = line.replace(/[^A-Za-zÀ-ÿ]/g, "");
  return letters.length > 1 && letters === letters.toUpperCase() && line.length <= 60;
}

/**
 * Texte « Notre histoire » : paragraphes séparés par une ligne vide.
 * - Paragraphe en capitales : mis en avant (devise).
 * - Dernier paragraphe sur plusieurs lignes : signature (emblème, nom, phrase finale).
 */
export function StoryText({ text }: { text: string }) {
  const blocks = text
    .split(/\n\s*\n/)
    .map((b) => b.trim())
    .filter(Boolean);

  return (
    <div className="space-y-6 text-[0.98rem] leading-[1.95] text-muted">
      {blocks.map((block, i) => {
        const lines = block.split("\n").map((l) => l.trim()).filter(Boolean);
        const isLast = i === blocks.length - 1;

        if (isLast && lines.length > 1) {
          return (
            <div key={i} className="flex flex-col items-center pt-8">
              <Emblem className="h-10 w-auto text-forest" />
              {lines.map((l, k) =>
                isCaps(l) ? (
                  <p key={k} className="title-sm mt-5 text-fg [margin-right:-0.22em]">
                    {l}
                  </p>
                ) : (
                  <p key={k} className="mt-2 font-light italic text-fg">
                    {l}
                  </p>
                ),
              )}
            </div>
          );
        }

        if (lines.length === 1 && isCaps(lines[0])) {
          return (
            <p key={i} className={cn("title-lg py-6 text-forest", "[margin-right:-0.26em]")}>
              {lines[0]}
            </p>
          );
        }

        return (
          <p key={i} className="whitespace-pre-line">
            {block}
          </p>
        );
      })}
    </div>
  );
}
