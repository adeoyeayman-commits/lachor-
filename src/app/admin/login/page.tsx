import type { Metadata } from "next";
import { Lockup } from "@/components/brand/Lockup";
import { LoginForm } from "@/components/admin/LoginForm";
import { isSupabaseConfigured } from "@/lib/env";

export const metadata: Metadata = { title: "Connexion" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ erreur?: string }> }) {
  const { erreur } = await searchParams;
  return (
    <main className="flex min-h-dvh items-center justify-center px-5 py-16">
      <div className="w-full max-w-sm">
        <Lockup size="md" />
        <h1 className="mt-10 text-2xl font-semibold">Administration</h1>
        <p className="mt-2 text-sm text-muted">Connectez-vous avec votre compte administrateur.</p>
        {!isSupabaseConfigured && (
          <p className="mt-6 border border-line p-3 text-sm text-muted">
            Supabase n’est pas encore configuré. Renseignez les variables d’environnement (voir README), puis redémarrez le site.
          </p>
        )}
        {erreur === "acces" && (
          <p role="alert" className="mt-6 border border-danger/40 p-3 text-sm text-danger">
            Ce compte n’a pas accès à l’administration.
          </p>
        )}
        <LoginForm />
      </div>
    </main>
  );
}
