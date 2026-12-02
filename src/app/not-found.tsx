import Link from "next/link";
import { Lockup } from "@/components/brand/Lockup";

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center px-5 py-16 text-center">
      <Link href="/" aria-label="LACHOR, accueil">
        <Lockup size="md" />
      </Link>
      <h1 className="title-xl mt-16">Page introuvable</h1>
      <p className="mt-5 max-w-md text-sm text-muted">Ce lien n’existe pas ou plus. La collection, elle, est toujours là.</p>
      <div className="mt-10 flex flex-col gap-3 sm:flex-row">
        <Link href="/produits" className="btn btn-primary">
          Voir les produits
        </Link>
        <Link href="/" className="btn btn-ghost">
          Retour à l’accueil
        </Link>
      </div>
    </main>
  );
}
