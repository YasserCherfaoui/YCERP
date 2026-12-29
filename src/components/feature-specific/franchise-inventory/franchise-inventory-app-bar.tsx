import { RootState } from "@/app/store";
import AppBarBackButton from "@/components/common/app-bar-back-button";
import BrokenItemsTransferDialog from "@/components/feature-specific/broken-items/broken-items-transfer-dialog";
import RecordBrokenItemsDialog from "@/components/feature-specific/broken-items/record-broken-items-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getFranchiseReconciliationPendingCount } from "@/services/stock-reconciliation-service";
import { useQuery } from "@tanstack/react-query";
import { ClipboardCheck } from "lucide-react";
import { useSelector } from "react-redux";
import { Link } from "react-router-dom";

interface Props {
  inventoryId: number | null;
}

export default function FranchiseInventoryAppBar({ inventoryId }: Props) {
  const franchise = useSelector((state: RootState) => state.franchise.franchise);
  const { data: pendingData } = useQuery({
    queryKey: ["stock-reconciliation-pending-count", "franchise", franchise?.ID],
    queryFn: () => getFranchiseReconciliationPendingCount(),
    enabled: Boolean(franchise?.ID),
  });
  const pendingCount = pendingData?.data?.count ?? 0;

  if (!franchise) return null;

  return (
    <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="flex min-w-0 items-start gap-3">
        <AppBarBackButton destination="Menu" />
        <div className="min-w-0 space-y-1">
          <p className="text-xs font-medium text-muted-foreground">{franchise.name}</p>
          <h1 className="truncate text-2xl font-semibold tracking-tight sm:text-3xl">Inventory</h1>
          <p className="text-sm text-muted-foreground">
            Track available stock and manage broken item transfers.
          </p>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button asChild variant="outline" size="sm" className="gap-1.5">
          <Link to="../stock-reconciliation">
            <ClipboardCheck className="h-4 w-4" />
            Reconciliation Requests
            {pendingCount > 0 && (
              <Badge variant="secondary" className="ml-1 px-1.5 py-0 text-xs">
                {pendingCount}
              </Badge>
            )}
          </Link>
        </Button>
        <RecordBrokenItemsDialog
          inventoryId={inventoryId ?? 0}
          isFranchise
          disabled={inventoryId == null}
          compact
        />
        <BrokenItemsTransferDialog />
      </div>
    </header>
  );
}
