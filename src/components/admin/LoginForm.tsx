"use client";

import { useActionState } from "react";
import { signIn, type ActionResult } from "@/actions/admin";

export function LoginForm() {
  const [state, action, pending] = useActionState<ActionResult, FormData>(signIn, { ok: false });
  return (
    <form action={action} className="mt-8 space-y-5">
      <div>
        <label htmlFor="email" className="mb-2 block text-sm font-medium">
          E-mail
        </label>
        <input id="email" name="email" type="email" autoComplete="username" required className="field" aria-invalid={state.fields?.email ? true : undefined} />
        {state.fields?.email && <p className="mt-2 text-sm text-danger">{state.fields.email}</p>}
      </div>
      <div>
        <label htmlFor="password" className="mb-2 block text-sm font-medium">
          Mot de passe
        </label>
        <input id="password" name="password" type="password" autoComplete="current-password" required className="field" aria-invalid={state.fields?.password ? true : undefined} />
        {state.fields?.password && <p className="mt-2 text-sm text-danger">{state.fields.password}</p>}
      </div>
      {state.message && (
        <p role="alert" className="text-sm text-danger">
          {state.message}
        </p>
      )}
      <button type="submit" disabled={pending} className="btn btn-primary w-full">
        {pending ? "Connexion…" : "Se connecter"}
      </button>
    </form>
  );
}
