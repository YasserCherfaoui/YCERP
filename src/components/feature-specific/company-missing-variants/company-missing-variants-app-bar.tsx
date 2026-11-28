import { RootState } from "@/app/store";
import AppBarBackButton from "@/components/common/app-bar-back-button";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { processAllVariantNeedsAutomation } from "@/services/missing-variants-service";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Package, Plus, RefreshCw } from "lucide-react";
import { useSelector } from "react-redux";
import { useLocation } from "react-router-dom";

interface CompanyMissingVariantsAppBarProps {
  onCreateExitBill: () => void;
  onCreateAdditionalItemsExitBill: () => void;
  selectedCount: number;
  selectedFranchiseId?: number;
  isMutationPending?: boolean;
}

export default function CompanyMissingVariantsAppBar({
  onCreateExitBill,
  onCreateAdditionalItemsExitBill,
  selectedCount,
  selectedFranchiseId,
  isMutationPending = false,
}: CompanyMissingVariantsAppBarProps) {
  const companyFromStore = useSelector((state: RootState) => state.company.company);
  const userCompany = useSelector((state: RootState) => state.user.company);
  const { pathname } = useLocation();
  const isModerator = pathname.includes("moderator");
  const company = isModerator ? userCompany : companyFromStore;

  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { mutate: runAutomation, isPending: isAutomationPending } = useMutation({
    mutationFn: processAllVariantNeedsAutomation,
    onSuccess: (res) => {
      const summary = res.data?.summary;
      const results = res.data?.results ?? [];
      const skippedCount = results.filter((r) => r.AlreadyProcessed).length;
      const description = summary
        ? `Franchises: ${summary.total_franchises_processed} (Skipped: ${skippedCount}), Created: ${summary.total_requests_created}, Updated: ${summary.total_requests_updated}`
        : "Daily variant needs automation completed.";
      toast({
        title: "Automation Completed",
        description,
      });
      queryClient.invalidateQueries({ queryKey: ["company-missing-variants"] });
    },
    onError: (error: Error) => {
      toast({
        title: "Automation Failed",
        description: error.message || "Failed to run variant needs automation",
        variant: "destructive",
      });
    },
  });

  if (!company) return null;

  const canCreateExitBill = selectedCount > 0 && Boolean(selectedFranchiseId);
  const anyPending = isMutationPending || isAutomationPending;

  return (
    <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="flex min-w-0 items-start gap-3">
        <AppBarBackButton destination="Menu" />
        <div className="min-w-0 space-y-1">
          <p className="text-xs font-medium text-muted-foreground">{company.company_name}</p>
          <h1 className="truncate text-2xl font-semibold tracking-tight sm:text-3xl">
            Missing Variants
          </h1>
          <p className="text-sm text-muted-foreground">
            Review franchise restock requests and create exit bills.
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {selectedCount > 0 && (
          <Badge variant="secondary" className="h-9 px-3 text-sm font-medium">
            {selectedCount} selected
          </Badge>
        )}

        {!isModerator && (
          <Button
            type="button"
            onClick={() => runAutomation()}
            variant="outline"
            className="bg-background"
            disabled={anyPending}
          >
            <RefreshCw className={`h-4 w-4 ${isAutomationPending ? "animate-spin" : ""}`} />
            {isAutomationPending ? "Running..." : "Run Automation"}
          </Button>
        )}

        <Button
          type="button"
          onClick={onCreateAdditionalItemsExitBill}
          variant="outline"
          className="bg-background"
          disabled={anyPending}
        >
          <Plus className="h-4 w-4" />
          Add Items Only
        </Button>

        <Button
          type="button"
          onClick={onCreateExitBill}
          disabled={!canCreateExitBill || anyPending}
        >
          <Package className="h-4 w-4" />
          Create Exit Bill
        </Button>
      </div>
    </header>
  );
}
