"use client";

import { MinusIcon, PlusIcon } from "./Icons";

type Props = {
  value: number;
  min?: number;
  max: number;
  onChange: (n: number) => void;
  label: string;
};

export function QtyStepper({ value, min = 1, max, onChange, label }: Props) {
  return (
    <div className="inline-flex items-center border border-line" role="group" aria-label={label}>
      <button
        type="button"
        className="flex h-11 w-10 items-center justify-center disabled:opacity-30"
        onClick={() => onChange(Math.max(min, value - 1))}
        disabled={value <= min}
        aria-label="Diminuer la quantité"
      >
        <MinusIcon className="h-4 w-4" />
      </button>
      <output className="w-7 text-center text-sm tabular-nums">{value}</output>
      <button
        type="button"
        className="flex h-11 w-10 items-center justify-center disabled:opacity-30"
        onClick={() => onChange(Math.min(max, value + 1))}
        disabled={value >= max}
        aria-label="Augmenter la quantité"
      >
        <PlusIcon className="h-4 w-4" />
      </button>
    </div>
  );
}
