"use client";

export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="flex min-h-dvh flex-col items-start justify-center px-5 md:px-10">
      <h1 className="font-display text-[clamp(2.5rem,8vw,6rem)] uppercase leading-[0.9]">Un problème est survenu.</h1>
      <p className="mt-5 max-w-md text-fog">La page n’a pas pu se charger. Réessayez ; si le problème persiste, revenez dans quelques minutes.</p>
      <button type="button" onClick={reset} className="btn btn-primary mt-8">
        Réessayer
      </button>
    </main>
  );
}
