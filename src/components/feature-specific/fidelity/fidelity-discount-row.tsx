import { formatFidelityDZD } from "@/components/feature-specific/fidelity/fidelity-utils";
import { Ticket } from "lucide-react";

/** Shows which part of a purchase's discount was paid with a fidelity coupon. */
export function FidelityDiscountRow({
  code,
  discount,
}: {
  code?: string | null;
  discount?: number | null;
}) {
  if (!code) return null;
  return (
    <div className="flex items-center justify-between gap-2 text-sm text-violet-700 dark:text-violet-300">
      <span className="inline-flex items-center gap-1.5">
        <Ticket className="h-3.5 w-3.5" />
        Fidelity coupon <span className="font-mono">{code}</span>
      </span>
      <span>{formatFidelityDZD(discount ?? 0)}</span>
    </div>
  );
}
