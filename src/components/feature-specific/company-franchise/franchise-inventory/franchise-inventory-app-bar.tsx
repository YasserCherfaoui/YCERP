import { RootState } from "@/app/store";
import AppBarBackButton from "@/components/common/app-bar-back-button";
import ClearBrokenCountDialog from "@/components/feature-specific/company-franchise/franchise-inventory/clear-broken-count-dialog";
import { tone } from "@/components/feature-specific/crm/crm-theme";
import InventoryDiscrepanciesDialog from "@/components/feature-specific/inventory-discrepancies-dialog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { AlertCircle, PackageX } from "lucide-react";
import { useState } from "react";
import { useSelector } from "react-redux";

interface Props {
  inventoryId: number | null;
  brokenUnits: number | null;
}

export default function FranchiseInventoryAppBar({ inventoryId, brokenUnits }: Props) {
  const franchise = useSelector((state: RootState) => state.franchise.franchise);
  const [discrepanciesOpen, setDiscrepanciesOpen] = useState(false);
  const [clearBrokenOpen, setClearBrokenOpen] = useState(false);

  if (!franchise) return null;

  return (
    <>
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          <AppBarBackButton destination="Franchise" />
          <div className="min-w-0 space-y-1">
            <p className="text-xs font-medium text-muted-foreground">{franchise.name}</p>
            <h1 className="truncate text-2xl font-semibold tracking-tight sm:text-3xl">Inventory</h1>
            <p className="text-sm text-muted-foreground">
              Franchise stock overview, broken counts, and discrepancies.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            className={cn(tone.rose)}
            disabled={brokenUnits == null || brokenUnits === 0}
            onClick={() => setClearBrokenOpen(true)}
          >
            <PackageX />
            Clear broken count
          </Button>
          <Button
            type="button"
            variant="outline"
            className={cn(tone.amber)}
            disabled={inventoryId == null}
            onClick={() => setDiscrepanciesOpen(true)}
          >
            <AlertCircle />
            Discrepancies
          </Button>
        </div>
      </header>
      <InventoryDiscrepanciesDialog
        open={discrepanciesOpen}
        onOpenChange={setDiscrepanciesOpen}
        inventoryId={inventoryId}
      />
      <ClearBrokenCountDialog
        open={clearBrokenOpen}
        onOpenChange={setClearBrokenOpen}
        franchiseId={franchise.ID}
      />
    </>
  );
}
