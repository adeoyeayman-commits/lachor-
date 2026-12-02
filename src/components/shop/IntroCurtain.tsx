"use client";

import { useEffect, useState } from "react";
import { Emblem } from "@/components/brand/Emblem";

import { INTRO_KEY as KEY } from "@/lib/intro";

/**
 * Ouverture cinématique (une fois par visite) : rideau vert, emblème, LACHOR, puis le rideau se lève.
 * Entièrement en CSS : s'efface même sans JavaScript. Un toucher la passe.
 * Masquée d'avance (avant affichage) si déjà vue, via la classe html.no-intro.
 */
export function IntroCurtain() {
  const [gone, setGone] = useState(false);

  useEffect(() => {
    try {
      window.sessionStorage.setItem(KEY, "1");
    } catch {
      /* navigation privée */
    }
    const t = window.setTimeout(() => setGone(true), 2100);
    return () => window.clearTimeout(t);
  }, []);

  if (gone) return null;

  return (
    <div className="intro" aria-hidden="true" onClick={() => setGone(true)}>
      <div className="intro-inner">
        <Emblem className="intro-emblem h-20 w-auto text-white md:h-24" />
        <p className="intro-word mt-7 text-[1.35rem] font-light uppercase tracking-[0.5em] [margin-right:-0.5em] text-white md:text-[1.6rem]">
          {"Lachor".split("").map((c, i) => (
            <span key={i} style={{ animationDelay: `${0.35 + i * 0.07}s` }}>
              {c}
            </span>
          ))}
        </p>
        <p className="intro-sub label mt-3 text-white/60 [margin-right:-0.24em]">Bénin</p>
      </div>
    </div>
  );
}

