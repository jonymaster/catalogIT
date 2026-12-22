import type { ReactNode } from "react";
import { formatMoneyFull } from "../ui/money-format";

interface Props {
  label: string;
  value: number;
  fraction: number;
  onSelect?: () => void;
  children: ReactNode;
}

/** Keep amounts readable and the entire row tappable, including zero-value years. */
export function MobileSpendBar({ label, value, fraction, onSelect, children }: Props) {
  return (
    <button
      type="button"
      disabled={!onSelect}
      onClick={onSelect}
      className="block min-h-12 w-full rounded-md py-2 text-sm enabled:active:bg-surface-2"
    >
      <span className="flex flex-wrap justify-between gap-x-2">
        <span className="text-fg-2">{label}</span>{" "}
        <span className="tnum font-semibold">{formatMoneyFull(value)}</span>
      </span>
      <span className="mt-1 block overflow-hidden rounded bg-surface-2">
        <span className="flex h-3" style={{ width: `${fraction * 100}%` }}>
          {children}
        </span>
      </span>
    </button>
  );
}
