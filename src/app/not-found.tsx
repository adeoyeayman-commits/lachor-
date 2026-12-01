import Link from "next/link";
import { Logo } from "@/components/brand/Logo";

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col justify-between px-5 py-8 md:px-10">
      <Link href="/" aria-label="LACHOR, accueil">
        <Logo className="w-28" />
      </Link>
      <div>
        <h1 className="font-display text-[clamp(3rem,12vw,9rem)] uppercase leading-[0.88]">Page introuvable.</h1>
        <p className="mt-5 max-w-md text-fog">Ce lien n’existe pas ou plus. Le drop, lui, est toujours là.</p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Link href="/collection" className="btn btn-primary">
            Voir la collection
          </Link>
          <Link href="/" className="btn btn-ghost">
            Retour à l’accueil
          </Link>
        </div>
      </div>
      <p className="text-xs text-smoke">Erreur 404</p>
    </main>
  );
}
