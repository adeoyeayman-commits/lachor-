"use client";

import { useEffect, useState } from "react";

function diff(target: number, now: number) {
  const ms = Math.max(0, target - now);
  const s = Math.floor(ms / 1000);
  return {
    done: ms === 0,
    days: Math.floor(s / 86400),
    hours: Math.floor((s % 86400) / 3600),
    minutes: Math.floor((s % 3600) / 60),
    seconds: s % 60,
  };
}

const pad = (n: number) => String(n).padStart(2, "0");

/** Compte à rebours jusqu'au lancement. Rien n'est affiché avant le montage (pas de décalage serveur/client). */
export function Countdown({ target, className }: { target: string; className?: string }) {
  const t = new Date(target).getTime();
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    setNow(Date.now());
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  if (now === null || Number.isNaN(t)) return <span className={className} aria-hidden="true">&nbsp;</span>;

  const d = diff(t, now);
  if (d.done) return <span className={className}>· Disponible maintenant</span>;

  return (
    <span className={className} role="timer" aria-live="off" aria-label={`Lancement dans ${d.days} jours et ${d.hours} heures`}>
      <span className="tabular-nums">
        · {d.days > 0 && `${d.days} j `}
        {pad(d.hours)} h {pad(d.minutes)} min {pad(d.seconds)} s
      </span>
    </span>
  );
}
