"use client";

export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center px-5 text-center">
      <h1 className="title-xl">Un problème est survenu</h1>
      <p className="mt-5 max-w-md text-sm text-muted">La page n’a pas pu se charger. Réessayez ; si le problème persiste, revenez dans quelques minutes.</p>
      <button type="button" onClick={reset} className="btn btn-primary mt-10">
        Réessayer
      </button>
    </main>
  );
}
