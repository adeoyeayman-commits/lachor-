"use client";

import { useEffect, useRef, useState } from "react";

const FILMS = {
  landscape: {
    src: "/videos/lachor-horizontal.mp4",
    poster: "/videos/lachor-horizontal.jpg",
    // Version image animée : se lit même quand le téléphone bloque la vidéo (mode économie d'énergie)
    still: "/videos/lachor-horizontal.webp",
  },
  portrait: {
    src: "/videos/lachor-vertical.mp4",
    poster: "/videos/lachor-vertical.jpg",
    still: "/videos/lachor-vertical.webp",
  },
};

const LABEL =
  "Film de présentation : l’emblème LACHOR, le slogan Consistency over excuses, le défilé du Consistency Tee noir et blanc, puis l’annonce du Drop 01 le 11.12.2026 à 15 000 FCFA, paiement à la livraison.";

/**
 * Film de marque en pleine largeur : version verticale sur téléphone, horizontale ailleurs.
 * Démarre tout seul dès qu'il arrive à l'écran (muet, en boucle), sans appui sur « lecture ».
 * Si le téléphone refuse la lecture automatique, une version image animée prend le relais.
 * Bouton pause toujours disponible.
 */
export function BrandFilm() {
  const sectionRef = useRef<HTMLElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [orientation, setOrientation] = useState<"landscape" | "portrait" | null>(null);
  const [fallback, setFallback] = useState(false);
  const [playing, setPlaying] = useState(false);
  const userPaused = useRef(false);

  // Version selon l'écran (et si l'orientation change)
  useEffect(() => {
    const mq = window.matchMedia("(orientation: portrait) and (max-width: 900px)");
    const pick = () => setOrientation(mq.matches ? "portrait" : "landscape");
    pick();
    mq.addEventListener("change", pick);
    return () => mq.removeEventListener("change", pick);
  }, []);

  // Lecture automatique à l'arrivée sur la section, pause quand elle sort de l'écran
  useEffect(() => {
    const section = sectionRef.current;
    const v = videoRef.current;
    if (!section || !v || !orientation || fallback) return;

    // Indispensable pour la lecture automatique sur iPhone
    v.muted = true;
    v.defaultMuted = true;
    v.setAttribute("muted", "");
    v.setAttribute("playsinline", "");

    let watchdog = 0;
    const tryPlay = () => {
      if (userPaused.current) return;
      v.play().catch((err: DOMException) => {
        if (err?.name === "NotAllowedError") setFallback(true);
      });
      // Certains téléphones ne refusent pas mais ne lancent rien : on vérifie
      window.clearTimeout(watchdog);
      watchdog = window.setTimeout(() => {
        if (!userPaused.current && v.paused && v.currentTime === 0 && v.readyState >= 2) setFallback(true);
      }, 2500);
    };

    // Préchargement un peu avant l'arrivée, pour que le film démarre instantanément
    const near = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting && v.preload !== "auto") {
          v.preload = "auto";
          v.load();
        }
      },
      { rootMargin: "800px 0px" },
    );
    const visible = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) tryPlay();
        else {
          window.clearTimeout(watchdog);
          v.pause();
        }
      },
      { threshold: 0.2 },
    );
    near.observe(section);
    visible.observe(section);
    return () => {
      near.disconnect();
      visible.disconnect();
      window.clearTimeout(watchdog);
    };
  }, [orientation, fallback]);

  const film = FILMS[orientation ?? "landscape"];

  const toggle = () => {
    if (fallback) {
      userPaused.current = !userPaused.current;
      setPlaying(!userPaused.current);
      return;
    }
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) {
      userPaused.current = false;
      v.play().catch(() => {});
    } else {
      userPaused.current = true;
      v.pause();
    }
  };

  useEffect(() => {
    if (fallback) setPlaying(!userPaused.current);
  }, [fallback]);

  return (
    <section
      ref={sectionRef}
      data-fx-skip
      aria-label="Film LACHOR — Drop 01"
      className={`relative max-h-[100svh] w-full overflow-hidden bg-night ${
        orientation === "portrait" ? "aspect-[9/16]" : orientation === "landscape" ? "aspect-video" : "aspect-[9/16] md:aspect-video"
      }`}
    >
      {orientation && !fallback && (
        <video
          ref={videoRef}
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
          aria-label={LABEL}
          className="absolute inset-0 h-full w-full object-cover"
        />
      )}
      {orientation && fallback && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={playing ? film.still : film.poster}
          alt={LABEL}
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
