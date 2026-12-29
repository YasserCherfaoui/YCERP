import { RootState } from "@/app/store";
import AppBarBackButton from "@/components/common/app-bar-back-button";
import { InventoryPageShell } from "@/components/feature-specific/company-warehouse/inventory-page-shell";
import { ReconciliationRequestsTable } from "@/components/feature-specific/stock-reconciliation/reconciliation-requests-table";
import { Badge } from "@/components/ui/badge";
import { getFranchiseReconciliationPendingCount } from "@/services/stock-reconciliation-service";
import { useQuery } from "@tanstack/react-query";
import { useSelector } from "react-redux";

export default function FranchiseStockReconciliationPage() {
  const franchise = useSelector(
    (state: RootState) => state.franchise.franchise
  );

  const { data: pendingData } = useQuery({
    queryKey: ["stock-reconciliation-pending-count", "franchise", franchise?.ID],
    queryFn: () => getFranchiseReconciliationPendingCount(),
    enabled: Boolean(franchise?.ID),
  });
  const pendingCount = pendingData?.data?.count ?? 0;

  return (
    <InventoryPageShell>
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          <AppBarBackButton destination="Menu" />
          <div className="min-w-0 space-y-1">
            <p className="text-xs font-medium text-muted-foreground">
              {franchise?.name}
            </p>
            <div className="flex items-center gap-2">
              <h1 className="truncate text-2xl font-semibold tracking-tight sm:text-3xl">
                Reconciliation Requests
              </h1>
              {pendingCount > 0 && (
                <Badge variant="secondary">{pendingCount} pending</Badge>
              )}
            </div>
            <p className="text-sm text-muted-foreground">
              Track your submitted physical stock counts. Quantities update only
              after company admin approval.
            </p>
          </div>
        </div>
      </header>

      <div className="mt-4 flex min-h-0 flex-1 flex-col">
        <ReconciliationRequestsTable mode="franchise" />
      </div>
    </InventoryPageShell>
  );
}
