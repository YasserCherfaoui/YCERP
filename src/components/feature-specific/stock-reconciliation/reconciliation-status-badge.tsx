import { Badge } from "@/components/ui/badge";
import { StockReconciliationStatus } from "@/models/data/stock-reconciliation.model";
import { AlertTriangle } from "lucide-react";

const STATUS_STYLES: Record<
  StockReconciliationStatus,
  { label: string; className: string }
> = {
  pending: {
    label: "Pending",
    className:
      "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300",
  },
  approved: {
    label: "Approved",
    className:
      "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  },
  rejected: {
    label: "Rejected",
    className: "border-red-500/40 bg-red-500/10 text-red-700 dark:text-red-300",
  },
  cancelled: {
    label: "Cancelled",
    className:
      "border-slate-500/40 bg-slate-500/10 text-slate-600 dark:text-slate-300",
  },
};

export function ReconciliationStatusBadge({
  status,
  hasDrift,
}: {
  status: StockReconciliationStatus;
  hasDrift?: boolean;
}) {
  const cfg = STATUS_STYLES[status] ?? STATUS_STYLES.pending;
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <Badge variant="outline" className={cfg.className}>
        {cfg.label}
      </Badge>
      {status === "pending" && hasDrift && (
        <Badge
          variant="outline"
          className="border-orange-500/50 bg-orange-500/15 text-orange-700 dark:text-orange-300"
        >
          <AlertTriangle className="mr-1 h-3 w-3" />
          Drift
        </Badge>
      )}
    </div>
  );
}
