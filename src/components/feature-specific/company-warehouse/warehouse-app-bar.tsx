import { RootState } from "@/app/store";
import AppBarBackButton from "@/components/common/app-bar-back-button";
import RecordBrokenItemsDialog from "@/components/feature-specific/broken-items/record-broken-items-dialog";
import { tone } from "@/components/feature-specific/crm/crm-theme";
import InventoryDiscrepanciesDialog from "@/components/feature-specific/inventory-discrepancies-dialog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { AlertCircle } from "lucide-react";
import { useState } from "react";
import { useSelector } from "react-redux";
import { useLocation } from "react-router-dom";
import AddInventoryItemForm from "./add-inventory-item-form";

interface Props {
  inventoryId: number | null;
  selectedRow: number | null;
}

export default function WarehouseAppBar({ inventoryId, selectedRow }: Props) {
  const companyFromStore = useSelector((state: RootState) => state.company.company);
  const userCompany = useSelector((state: RootState) => state.user.company);
  const { pathname } = useLocation();
  const [discrepanciesOpen, setDiscrepanciesOpen] = useState(false);
  const isModerator = pathname.includes("moderator");
  const company = isModerator ? userCompany : companyFromStore;

  if (!company) return null;

  return (
    <>
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          <AppBarBackButton destination="Menu" />
          <div className="min-w-0 space-y-1">
            <p className="text-xs font-medium text-muted-foreground">{company.company_name}</p>
            <h1 className="truncate text-2xl font-semibold tracking-tight sm:text-3xl">Warehouse</h1>
            <p className="text-sm text-muted-foreground">
              Manage stock levels, broken units, and ledger discrepancies.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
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
          <RecordBrokenItemsDialog
            inventoryId={inventoryId ?? 0}
            isFranchise={false}
            disabled={inventoryId == null}
            compact
          />
          <AddInventoryItemForm disabled={selectedRow == null} />
        </div>
      </header>
      <InventoryDiscrepanciesDialog
        open={discrepanciesOpen}
        onOpenChange={setDiscrepanciesOpen}
        inventoryId={inventoryId}
      />
    </>
  );
}
