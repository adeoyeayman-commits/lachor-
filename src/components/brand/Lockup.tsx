import { cn } from "@/lib/format";
import { Emblem } from "./Emblem";

/** Signature de marque : emblème, LACHOR, BÉNIN (empilés et centrés) */
export function Lockup({ className, size = "md" }: { className?: string; size?: "sm" | "md" | "lg" }) {
  const s = {
    sm: { emblem: "h-6", name: "text-[0.95rem]", sub: "text-[0.5rem]" },
    md: { emblem: "h-8", name: "text-[1.15rem]", sub: "text-[0.55rem]" },
    lg: { emblem: "h-12", name: "text-[1.6rem]", sub: "text-[0.65rem]" },
  }[size];
  return (
    <span className={cn("inline-flex flex-col items-center leading-none", className)}>
      <Emblem className={cn("w-auto", s.emblem)} />
      <span className={cn("mt-2 font-normal uppercase tracking-[0.42em] [margin-right:-0.42em]", s.name)}>Lachor</span>
      <span className={cn("mt-1.5 font-medium uppercase tracking-[0.5em] text-muted [margin-right:-0.5em]", s.sub)}>Bénin</span>
    </span>
  );
}
