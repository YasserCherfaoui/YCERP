import { RootState } from "@/app/store";
import CompanyMissingVariantsAppBar from "@/components/feature-specific/company-missing-variants/company-missing-variants-app-bar";
import CompanyMissingVariantsBody from "@/components/feature-specific/company-missing-variants/company-missing-variants-body";
import CreateExitBillDialog from "@/components/feature-specific/company-missing-variants/create-exit-bill-dialog";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { MissingVariantRequestResponse } from "@/models/data/missing-variant.model";
import { getMyCompanyFranchises } from "@/services/franchise-service";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useSelector } from "react-redux";
import { useLocation } from "react-router-dom";

const liquidGlass =
  "border border-white/40 bg-white/45 shadow-[0_12px_40px_-18px_rgba(15,23,42,0.45),inset_0_1px_0_0_rgba(255,255,255,0.7)] backdrop-blur-xl dark:border-white/15 dark:bg-white/[0.07] dark:shadow-[0_16px_40px_-20px_rgba(0,0,0,0.75),inset_0_1px_0_0_rgba(255,255,255,0.16)]";

export default function CompanyMissingVariantsPage() {
  const [createExitBillOpen, setCreateExitBillOpen] = useState(false);
  const [selectedRequests, setSelectedRequests] = useState<MissingVariantRequestResponse[]>([]);
  const [selectedFranchiseId, setSelectedFranchiseId] = useState<number | undefined>();
  const [isAdditionalItemsOnly, setIsAdditionalItemsOnly] = useState(false);
  const [franchiseSelectorOpen, setFranchiseSelectorOpen] = useState(false);
  const [tempFranchiseId, setTempFranchiseId] = useState<number | undefined>();
  const [isCreateExitBillPending, setIsCreateExitBillPending] = useState(false);

  const companyFromStore = useSelector((state: RootState) => state.company.company);
  const userCompany = useSelector((state: RootState) => state.user.company);
  const { pathname } = useLocation();
  const isModerator = pathname.includes("moderator");
  const company = isModerator ? userCompany : companyFromStore;

  const { data: franchisesData } = useQuery({
    queryKey: ["company-franchises", company?.ID],
    queryFn: () => getMyCompanyFranchises(company?.ID ?? 0),
    enabled: !!company,
  });

  const handleCreateExitBill = () => {
    if (selectedRequests.length > 0 && selectedFranchiseId && company) {
      setIsAdditionalItemsOnly(false);
      setCreateExitBillOpen(true);
    }
  };

  const handleCreateAdditionalItemsExitBill = () => {
    if (company) {
      setIsAdditionalItemsOnly(true);
      setFranchiseSelectorOpen(true);
    }
  };

  const handleFranchiseSelected = () => {
    if (tempFranchiseId) {
      setSelectedFranchiseId(tempFranchiseId);
      setFranchiseSelectorOpen(false);
      setCreateExitBillOpen(true);
    }
  };

  const handleSelectionChange = (requests: MissingVariantRequestResponse[]) => {
    setSelectedRequests(requests);

    const franchiseIds = [...new Set(requests.map((row) => row.franchise_id))];
    if (franchiseIds.length === 1) {
      setSelectedFranchiseId(franchiseIds[0]);
    } else {
      setSelectedFranchiseId(undefined);
    }
  };

  if (!company) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center p-6 text-sm text-muted-foreground">
        Company not found
      </div>
    );
  }

  return (
    <div className="relative isolate min-h-full overflow-hidden">
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="absolute -left-16 top-8 h-72 w-72 rounded-full bg-sky-400/35 blur-3xl dark:bg-sky-500/25" />
        <div className="absolute right-0 top-32 h-80 w-80 rounded-full bg-rose-400/30 blur-3xl dark:bg-rose-500/20" />
        <div className="absolute bottom-10 left-1/3 h-72 w-72 rounded-full bg-violet-400/25 blur-3xl dark:bg-violet-500/20" />
      </div>

      <div className="relative mx-auto flex max-w-[1600px] flex-col gap-6 px-4 py-5 sm:px-6 lg:px-8">
        <CompanyMissingVariantsAppBar
          onCreateExitBill={handleCreateExitBill}
          onCreateAdditionalItemsExitBill={handleCreateAdditionalItemsExitBill}
          selectedCount={selectedRequests.length}
          selectedFranchiseId={selectedFranchiseId}
          isMutationPending={isCreateExitBillPending}
        />

        <CompanyMissingVariantsBody
          onSelectionChange={handleSelectionChange}
          onCreateExitBill={handleCreateExitBill}
          canCreateExitBill={selectedRequests.length > 0 && Boolean(selectedFranchiseId)}
        />

        <CreateExitBillDialog
          open={createExitBillOpen}
          onOpenChange={setCreateExitBillOpen}
          selectedRequests={isAdditionalItemsOnly ? [] : selectedRequests}
          franchiseId={selectedFranchiseId || 0}
          companyId={company.ID}
          onMutationStateChange={setIsCreateExitBillPending}
        />

        <Dialog open={franchiseSelectorOpen} onOpenChange={setFranchiseSelectorOpen}>
          <DialogContent className={cn("sm:max-w-md", liquidGlass)}>
            <DialogHeader>
              <DialogTitle>Select Franchise</DialogTitle>
              <DialogDescription>
                Choose a franchise to create an exit bill with additional items.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4">
              <Select
                value={tempFranchiseId?.toString()}
                onValueChange={(value) => setTempFranchiseId(parseInt(value, 10))}
              >
                <SelectTrigger className="bg-background/80">
                  <SelectValue placeholder="Select a franchise..." />
                </SelectTrigger>
                <SelectContent>
                  {franchisesData?.data?.map((franchise) => (
                    <SelectItem key={franchise.ID} value={franchise.ID.toString()}>
                      {franchise.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => setFranchiseSelectorOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleFranchiseSelected} disabled={!tempFranchiseId}>
                Continue
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
