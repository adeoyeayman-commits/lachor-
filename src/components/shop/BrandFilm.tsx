"use client";

import { useEffect, useRef, useState } from "react";

const FILMS = {
  landscape: { src: "/videos/lachor-horizontal.mp4", poster: "/videos/lachor-horizontal.jpg" },
  portrait: { src: "/videos/lachor-vertical.mp4", poster: "/videos/lachor-vertical.jpg" },
};

/**
 * Film de marque en pleine largeur : version verticale sur téléphone, horizontale ailleurs.
 * Muet, en boucle, joué seulement quand il est à l'écran. Bouton pause toujours disponible ;
 * avec « réduire les animations », il ne démarre pas tout seul.
 */
export function BrandFilm() {
  const ref = useRef<HTMLVideoElement>(null);
  const [orientation, setOrientation] = useState<"landscape" | "portrait" | null>(null);
  const [playing, setPlaying] = useState(false);
  const userPaused = useRef(false);
  const reduced = useRef(false);

  // Choix de la version selon l'écran (et si l'orientation change)
  useEffect(() => {
    reduced.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    userPaused.current = reduced.current;
    const mq = window.matchMedia("(orientation: portrait) and (max-width: 900px)");
    const pick = () => setOrientation(mq.matches ? "portrait" : "landscape");
    pick();
    mq.addEventListener("change", pick);
    return () => mq.removeEventListener("change", pick);
  }, []);

  // Lecture uniquement à l'écran (économise batterie et données)
  useEffect(() => {
    const v = ref.current;
    if (!v || !orientation) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting && !userPaused.current) v.play().catch(() => {});
        else v.pause();
      },
      { threshold: 0.25 },
    );
    io.observe(v);
    return () => io.disconnect();
  }, [orientation]);

  const toggle = () => {
    const v = ref.current;
    if (!v) return;
    if (v.paused) {
      userPaused.current = false;
      v.play().catch(() => {});
    } else {
      userPaused.current = true;
      v.pause();
    }
  };

  const film = FILMS[orientation ?? "landscape"];

  return (
    <section
      data-fx-skip
      aria-label="Film LACHOR — Drop 01"
      className={`relative max-h-[100svh] w-full overflow-hidden bg-night ${
        orientation === "portrait" ? "aspect-[9/16]" : orientation === "landscape" ? "aspect-video" : "aspect-[9/16] md:aspect-video"
      }`}
    >
      {orientation && (
        <video
          ref={ref}
          key={film.src}
          src={film.src}
          poster={film.poster}
          muted
          loop
          playsInline
          preload="metadata"
          disablePictureInPicture
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          aria-label="Film de présentation : l’emblème LACHOR, le slogan Consistency over excuses, le défilé du Consistency Tee noir et blanc, puis l’annonce du Drop 01 le 11.12.2026 à 15 000 FCFA, paiement à la livraison."
          className="absolute inset-0 h-full w-full object-cover"
        />
      )}
      <button
        type="button"
        onClick={toggle}
        data-cursor="link"
        aria-label={playing ? "Mettre le film en pause" : "Lire le film"}
        className="absolute bottom-4 right-4 flex h-11 w-11 items-center justify-center rounded-full border border-white/30 bg-night/50 text-white backdrop-blur transition-colors hover:bg-forest md:bottom-6 md:right-6"
      >
        {playing ? (
          <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
            <path fill="currentColor" d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" />
          </svg>
        ) : (
          <svg viewBox="0 0 24 24" className="ml-0.5 h-4 w-4" aria-hidden="true">
            <path fill="currentColor" d="M7 4.5v15L19.5 12z" />
          </svg>
        )}
      </button>
    </section>
  );
}
