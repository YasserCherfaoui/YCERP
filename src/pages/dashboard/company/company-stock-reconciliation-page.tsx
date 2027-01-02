import { RootState } from "@/app/store";
import AppBarBackButton from "@/components/common/app-bar-back-button";
import { InventoryPageShell } from "@/components/feature-specific/company-warehouse/inventory-page-shell";
import { ReconciliationAnalysisPanel } from "@/components/feature-specific/stock-reconciliation/reconciliation-analysis-panel";
import { ReconciliationRequestsTable } from "@/components/feature-specific/stock-reconciliation/reconciliation-requests-table";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { getCompanyReconciliationPendingCount } from "@/services/stock-reconciliation-service";
import { useQuery } from "@tanstack/react-query";
import { BarChart3, ClipboardCheck } from "lucide-react";
import { useSelector } from "react-redux";

export default function CompanyStockReconciliationPage() {
  const company = useSelector((state: RootState) => state.company.company);

  const { data: pendingData } = useQuery({
    queryKey: ["stock-reconciliation-pending-count", "company", company?.ID],
    queryFn: () =>
      getCompanyReconciliationPendingCount(
        company?.ID ? { company_id: company.ID } : undefined
      ),
    enabled: Boolean(company?.ID),
  });
  const pendingCount = pendingData?.data?.count ?? 0;

  return (
    <InventoryPageShell>
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          <AppBarBackButton destination="Menu" />
          <div className="min-w-0 space-y-1">
            <p className="text-xs font-medium text-muted-foreground">
              {company?.company_name}
            </p>
            <div className="flex items-center gap-2">
              <h1 className="truncate text-2xl font-semibold tracking-tight sm:text-3xl">
                Stock Reconciliation Requests
              </h1>
              {pendingCount > 0 && (
                <Badge variant="destructive">{pendingCount} pending</Badge>
              )}
            </div>
            <p className="text-sm text-muted-foreground">
              Review franchise-submitted stock counts, drift alerts, and
              discrepancy root causes before posting adjustments to the ledger.
            </p>
          </div>
        </div>
      </header>

      <div className="mt-4 flex min-h-0 flex-1 flex-col">
        <Tabs defaultValue="requests" className="w-full">
          <TabsList>
            <TabsTrigger value="requests" className="gap-1.5">
              <ClipboardCheck className="h-4 w-4" />
              Requests
              {pendingCount > 0 && (
                <Badge variant="secondary" className="ml-1">
                  {pendingCount}
                </Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value="analysis" className="gap-1.5">
              <BarChart3 className="h-4 w-4" />
              Discrepancy Analysis
            </TabsTrigger>
          </TabsList>

          <TabsContent value="requests" className="mt-4">
            <ReconciliationRequestsTable
              mode="company"
              companyId={company?.ID}
            />
          </TabsContent>

          <TabsContent value="analysis" className="mt-4">
            <ReconciliationAnalysisPanel companyId={company?.ID} />
          </TabsContent>
        </Tabs>
      </div>
    </InventoryPageShell>
  );
}
