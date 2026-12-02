"use client";

import { useActionState, useState } from "react";
import { setOrderStatus, type ActionResult } from "@/actions/admin";
import { STATUS_LABELS, STATUS_ORDER } from "@/lib/format";
import type { OrderStatus } from "@/lib/types";

export function OrderStatusForm({ orderId, current }: { orderId: string; current: OrderStatus }) {
  const [state, action, pending] = useActionState<ActionResult, FormData>(setOrderStatus, { ok: false });
  const [status, setStatus] = useState<OrderStatus>(current);

  if (current === "cancelled") {
    return (
      <p className="border border-line p-4 text-sm text-muted">
        Commande annulée. Les articles ont été remis en stock ; le statut ne peut plus être modifié.
      </p>
    );
  }

  const confirmCancel = (e: React.FormEvent<HTMLFormElement>) => {
    if (status === "cancelled" && !window.confirm("Annuler cette commande ? Les articles seront remis en stock. Cette action est définitive.")) {
      e.preventDefault();
    }
  };

  return (
    <form action={action} onSubmit={confirmCancel} className="space-y-4">
      <input type="hidden" name="orderId" value={orderId} />
      <div>
        <label htmlFor="status" className="mb-2 block text-sm font-medium">
          Statut
        </label>
        <select
          id="status"
          name="status"
          value={status}
          onChange={(e) => setStatus(e.target.value as OrderStatus)}
          className="field"
        >
          {STATUS_ORDER.map((s) => (
            <option key={s} value={s}>
              {STATUS_LABELS[s]}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor="note" className="mb-2 block text-sm font-medium">
          Note interne (facultatif)
        </label>
        <textarea id="note" name="note" rows={2} maxLength={500} className="field" placeholder="Ex : client rappelé, livraison prévue demain" />
      </div>
      {state.message && (
        <p role="status" className={state.ok ? "text-sm text-emerald-700" : "text-sm text-danger"}>
          {state.message}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <button type="submit" disabled={pending} className="btn btn-primary">
          {pending ? "Enregistrement…" : status === "cancelled" ? "Annuler la commande" : "Mettre à jour le statut"}
        </button>
      </div>
    </form>
  );
}
