import { cn, STATUS_LABELS } from "@/lib/format";
import type { OrderStatus } from "@/lib/types";

const STYLES: Record<OrderStatus, string> = {
  pending: "border-amber-300/40 text-amber-800",
  confirmed: "border-sky-300/40 text-sky-800",
  shipped: "border-violet-300/40 text-violet-800",
  delivered: "border-emerald-400/40 text-emerald-700",
  cancelled: "border-black/15 text-faint line-through",
};

export function StatusBadge({ status }: { status: OrderStatus }) {
  return (
    <span className={cn("inline-block whitespace-nowrap border px-2 py-0.5 text-xs", STYLES[status])}>
      {STATUS_LABELS[status]}
    </span>
  );
}
