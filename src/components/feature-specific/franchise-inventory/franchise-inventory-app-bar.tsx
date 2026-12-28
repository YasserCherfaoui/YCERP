import { RootState } from "@/app/store";
import AppBarBackButton from "@/components/common/app-bar-back-button";
import BrokenItemsTransferDialog from "@/components/feature-specific/broken-items/broken-items-transfer-dialog";
import RecordBrokenItemsDialog from "@/components/feature-specific/broken-items/record-broken-items-dialog";
import { useSelector } from "react-redux";

interface Props {
  inventoryId: number | null;
}

export default function FranchiseInventoryAppBar({ inventoryId }: Props) {
  const franchise = useSelector((state: RootState) => state.franchise.franchise);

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
