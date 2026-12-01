"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/format";

const REPEATS = 6;

/**
 * Le slogan répété jour après jour (contours), puis affirmé en grand.
 * Une seule animation, déclenchée quand la section arrive à l'écran.
 */
export function SloganWall({ slogan }: { slogan: string }) {
  const ref = useRef<HTMLElement>(null);
  const [visible, setVisible] = useState(false);
  const words = slogan.trim().split(/\s+/);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!("IntersectionObserver" in window)) {
      setVisible(true);
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          io.disconnect();
        }
      },
      { threshold: 0.25 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <section ref={ref} aria-label="Slogan" className="overflow-hidden bg-ink py-24 md:py-36">
      <div className="mx-auto max-w-[1600px] px-5 md:px-10">
        <div aria-hidden="true" className="select-none">
          {Array.from({ length: REPEATS }).map((_, i) => (
            <p
              key={i}
              className={cn(
                "whitespace-nowrap font-display text-[4.6vw] uppercase leading-[1.08] transition-[-webkit-text-stroke-color,opacity] duration-700 xl:text-[4.4rem]",
                "text-outline",
                visible ? "opacity-100" : "opacity-0",
              )}
              style={{ transitionDelay: `${i * 110}ms` }}
            >
              {slogan}.
            </p>
          ))}
        </div>

        <h2
          className={cn(
            "mt-6 font-display text-[clamp(2.5rem,10.4vw,11rem)] uppercase leading-[0.86] transition-[opacity,transform] duration-1000 ease-out md:mt-10",
            visible ? "translate-y-0 opacity-100" : "translate-y-6 opacity-0",
          )}
          style={{ transitionDelay: `${REPEATS * 110 + 150}ms` }}
        >
          {words.map((w, i) => (
            <span key={i} className="block">
              {w}
              {i === words.length - 1 ? "." : ""}
            </span>
          ))}
        </h2>
      </div>
    </section>
  );
}
