"use client";

import { startTransition, useActionState, useState } from "react";
import { sendContact, type ContactState } from "@/actions/contact";
import { contactSchema, fieldErrors } from "@/lib/validation";

const initial: ContactState = { status: "idle" };

export function ContactForm() {
  const [state, action, pending] = useActionState(sendContact, initial);
  const [clientErrors, setClientErrors] = useState<Record<string, string>>({});
  const errors = { ...(state.fields ?? {}), ...clientErrors };

  if (state.status === "sent") {
    return (
      <div role="status" className="border border-line p-8 text-center">
        <p className="title-sm">Message envoyé</p>
        <p className="mt-3 text-sm text-muted">Merci. Nous vous répondons au plus vite, par téléphone ou par e-mail.</p>
      </div>
    );
  }

  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (pending) return;
    const fd = new FormData(e.currentTarget);
    const res = contactSchema.safeParse({
      name: fd.get("name") ?? "",
      phone: fd.get("phone") ?? "",
      email: fd.get("email") ?? "",
      message: fd.get("message") ?? "",
    });
    if (!res.success) {
      const errs = fieldErrors(res.error);
      setClientErrors(errs);
      e.currentTarget.querySelector<HTMLElement>(`[name="${Object.keys(errs)[0]}"]`)?.focus();
      return;
    }
    setClientErrors({});
    startTransition(() => action(fd));
  };

  const clear = (name: string) =>
    setClientErrors((p) => {
      if (!p[name]) return p;
      const n = { ...p };
      delete n[name];
      return n;
    });

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-6">
      <div aria-hidden="true" className="absolute left-[-9999px] h-0 w-0 overflow-hidden">
        <label>
          Site web
          <input type="text" name="website" tabIndex={-1} autoComplete="off" defaultValue="" />
        </label>
      </div>
      <Field name="name" label="Nom" autoComplete="name" error={errors.name} onInput={clear} />
      <div className="grid gap-6 sm:grid-cols-2">
        <Field name="phone" label="Téléphone" type="tel" inputMode="tel" autoComplete="tel" placeholder="01 97 00 00 00" error={errors.phone} onInput={clear} />
        <Field name="email" label="E-mail" type="email" inputMode="email" autoComplete="email" error={errors.email} onInput={clear} />
      </div>
      <Field name="message" label="Message" textarea error={errors.message} onInput={clear} />
      {state.status === "error" && state.message && (
        <p role="alert" className="text-sm text-danger">
          {state.message}
        </p>
      )}
      <button type="submit" disabled={pending} className="btn btn-primary w-full sm:w-auto">
        {pending ? "Envoi…" : "Envoyer le message"}
      </button>
    </form>
  );
}

type FieldProps = {
  name: string;
  label: string;
  type?: string;
  inputMode?: "tel" | "email" | "text";
  autoComplete?: string;
  placeholder?: string;
  textarea?: boolean;
  error?: string;
  onInput: (n: string) => void;
};

function Field({ name, label, textarea, error, onInput, ...rest }: FieldProps) {
  const id = `c-${name}`;
  const common = {
    id,
    name,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": error ? `${id}-err` : undefined,
    onInput: () => onInput(name),
    placeholder: rest.placeholder,
    autoComplete: rest.autoComplete,
  };
  return (
    <div>
      <label htmlFor={id} className="label mb-2 block">
        {label}
      </label>
      {textarea ? (
        <textarea {...common} rows={6} maxLength={3000} className="field resize-y" />
      ) : (
        <input {...common} type={rest.type ?? "text"} inputMode={rest.inputMode} className="field" />
      )}
      {error && (
        <p id={`${id}-err`} className="mt-2 text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
