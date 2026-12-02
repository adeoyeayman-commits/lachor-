"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { setMessageHandled } from "@/actions/admin";

export function MessageHandledButton({ id, handled }: { id: string; handled: boolean }) {
  const [pending, start] = useTransition();
  const router = useRouter();
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() =>
        start(async () => {
          await setMessageHandled(id, !handled);
          router.refresh();
        })
      }
      className="btn btn-ghost min-h-9 px-4"
    >
      {pending ? "…" : handled ? "Marquer à traiter" : "Marquer comme traité"}
    </button>
  );
}
