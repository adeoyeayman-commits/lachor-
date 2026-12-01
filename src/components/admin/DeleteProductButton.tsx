"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { deleteProduct } from "@/actions/admin";

export function DeleteProductButton({ id, name, redirectTo }: { id: string; name: string; redirectTo?: string }) {
  const [pending, start] = useTransition();
  const router = useRouter();

  const onClick = () => {
    if (!window.confirm(`Supprimer « ${name} » ? Les commandes passées restent consultables. Cette action est définitive.`)) return;
    start(async () => {
      const res = await deleteProduct(id);
      if (!res.ok) {
        window.alert(res.message ?? "Suppression impossible.");
        return;
      }
      if (redirectTo) router.push(redirectTo);
      router.refresh();
    });
  };

  return (
    <button type="button" onClick={onClick} disabled={pending} className="btn min-h-10 border border-danger/40 px-4 text-[0.7rem] text-danger hover:bg-danger/10">
      {pending ? "Suppression…" : "Supprimer"}
    </button>
  );
}
