import { InventoryPageShell } from "@/components/feature-specific/company-warehouse/inventory-page-shell";
import FranchiseInventoryAppBar from "@/components/feature-specific/company-franchise/franchise-inventory/franchise-inventory-app-bar";
import FranchiseInventoryBody from "@/components/feature-specific/company-franchise/franchise-inventory/franchise-inventory-body";
import { useCallback, useState } from "react";

export default function CompanyFranchiseInventoryPage() {
  const [inventoryId, setInventoryId] = useState<number | null>(null);
  const [brokenUnits, setBrokenUnits] = useState<number | null>(null);
  const handleInventoryId = useCallback((id: number | null) => {
    setInventoryId(id);
  }, []);
  const handleSummary = useCallback((summary: { brokenUnits: number }) => {
    setBrokenUnits(summary.brokenUnits);
  }, []);

  return (
    <InventoryPageShell>
      <FranchiseInventoryAppBar inventoryId={inventoryId} brokenUnits={brokenUnits} />
      <div className="flex min-h-0 flex-1 flex-col">
        <FranchiseInventoryBody onInventoryId={handleInventoryId} onSummary={handleSummary} />
      </div>
    </InventoryPageShell>
  );
}
