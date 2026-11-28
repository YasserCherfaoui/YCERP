import { RootState } from "@/app/store";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { DataTable } from "@/components/ui/data-table";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import {
  MissingVariantRequestResponse,
  MissingVariantStatus,
} from "@/models/data/missing-variant.model";
import { PaginationMeta } from "@/models/responses/company-stats.model";
import {
  cancelMissingVariantRequest,
  getAllMissingVariantRequests,
} from "@/services/missing-variants-service";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Boxes, Building2, CheckCircle2, ClipboardList, Clock, Package, X, XCircle } from "lucide-react";
import { useMemo, useState } from "react";
import { useSelector } from "react-redux";
import { useLocation } from "react-router-dom";
import { createCompanyMissingVariantsColumns } from "./company-missing-variants-columns";
import FranchiseFilter from "./franchise-filter";

const liquidGlass =
  "border border-white/40 bg-white/45 shadow-[0_12px_40px_-18px_rgba(15,23,42,0.45),inset_0_1px_0_0_rgba(255,255,255,0.7)] backdrop-blur-xl dark:border-white/15 dark:bg-white/[0.07] dark:shadow-[0_16px_40px_-20px_rgba(0,0,0,0.75),inset_0_1px_0_0_rgba(255,255,255,0.16)]";

const STATUS_TABS: {
  value: MissingVariantStatus;
  label: string;
  icon: typeof Clock;
  iconClass: string;
  surfaceClass: string;
  selectedClass: string;
}[] = [
  {
    value: "pending",
    label: "Pending",
    icon: Clock,
    iconClass: "bg-indigo-200/80 text-indigo-800 dark:bg-indigo-400/20 dark:text-indigo-100",
    surfaceClass:
      "border-indigo-200/80 bg-indigo-100/80 text-indigo-950 hover:bg-indigo-100 dark:border-indigo-400/30 dark:bg-indigo-500/20 dark:text-indigo-50 dark:hover:bg-indigo-500/30",
    selectedClass: "bg-indigo-200 ring-2 ring-indigo-400/80 dark:bg-indigo-500/40 dark:ring-indigo-300/60",
  },
  {
    value: "fulfilled",
    label: "Fulfilled",
    icon: CheckCircle2,
    iconClass: "bg-emerald-200/80 text-emerald-900 dark:bg-emerald-400/20 dark:text-emerald-100",
    surfaceClass:
      "border-emerald-200/80 bg-emerald-100/80 text-emerald-950 hover:bg-emerald-100 dark:border-emerald-400/30 dark:bg-emerald-500/20 dark:text-emerald-50 dark:hover:bg-emerald-500/30",
    selectedClass: "bg-emerald-200 ring-2 ring-emerald-400/80 dark:bg-emerald-500/40 dark:ring-emerald-300/60",
  },
  {
    value: "cancelled",
    label: "Cancelled",
    icon: XCircle,
    iconClass: "bg-rose-200/80 text-rose-900 dark:bg-rose-400/20 dark:text-rose-100",
    surfaceClass:
      "border-rose-200/80 bg-rose-100/80 text-rose-950 hover:bg-rose-100 dark:border-rose-400/30 dark:bg-rose-500/20 dark:text-rose-50 dark:hover:bg-rose-500/30",
    selectedClass: "bg-rose-200 ring-2 ring-rose-400/80 dark:bg-rose-500/40 dark:ring-rose-300/60",
  },
];

interface CompanyMissingVariantsBodyProps {
  onSelectionChange?: (requests: MissingVariantRequestResponse[]) => void;
  onCreateExitBill?: () => void;
  canCreateExitBill?: boolean;
}

export default function CompanyMissingVariantsBody({
  onSelectionChange,
  onCreateExitBill,
  canCreateExitBill = false,
}: CompanyMissingVariantsBodyProps) {
  const companyFromStore = useSelector((state: RootState) => state.company.company);
  const userCompany = useSelector((state: RootState) => state.user.company);
  const { pathname } = useLocation();
  const isModerator = pathname.includes("moderator");
  const company = isModerator ? userCompany : companyFromStore;

  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [selectedStatus, setSelectedStatus] = useState<MissingVariantStatus>("pending");
  const [filterFranchiseId, setFilterFranchiseId] = useState<number | undefined>();
  const [selectedRowIds, setSelectedRowIds] = useState<string[]>([]);
  const [selectedRequestsCache, setSelectedRequestsCache] = useState<
    Map<string, MissingVariantRequestResponse>
  >(new Map());
  const [currentPage, setCurrentPage] = useState(0);
  const [pageSize] = useState(10);

  const { data: requestsData, isLoading } = useQuery({
    queryKey: [
      "company-missing-variants",
      company?.ID,
      selectedStatus,
      filterFranchiseId,
      currentPage,
      pageSize,
    ],
    queryFn: () =>
      getAllMissingVariantRequests({
        franchise_id: filterFranchiseId,
        company_id: company?.ID ?? 0,
        status: selectedStatus,
        page: currentPage + 1,
        limit: pageSize,
      }),
    enabled: !!company,
  });

  const requests = useMemo(
    () => requestsData?.data?.requests || [],
    [requestsData?.data?.requests]
  );

  const paginationMeta: PaginationMeta | undefined = requestsData?.data?.pagination
    ? {
        total_items: requestsData.data.pagination.total,
        total_pages: requestsData.data.pagination.total_pages,
        current_page: requestsData.data.pagination.page,
        per_page: requestsData.data.pagination.limit,
      }
    : undefined;

  const { mutate: cancelRequestMutation } = useMutation({
    mutationFn: cancelMissingVariantRequest,
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Request cancelled successfully",
      });
      queryClient.invalidateQueries({ queryKey: ["company-missing-variants"] });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to cancel request",
        variant: "destructive",
      });
    },
  });

  const handleCancelRequest = (request: MissingVariantRequestResponse) => {
    if (
      window.confirm(
        `Are you sure you want to cancel the request for ${request.product_name} from ${request.franchise_name}?`
      )
    ) {
      cancelRequestMutation(request.id);
    }
  };

  const columns = useMemo(
    () =>
      createCompanyMissingVariantsColumns({
        onCancel: handleCancelRequest,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const requestsByFranchise = useMemo(() => {
    const grouped = requests.reduce(
      (acc, request) => {
        const franchiseId = request.franchise_id;
        if (!acc[franchiseId]) {
          acc[franchiseId] = {
            franchiseName: request.franchise_name,
            requests: [],
          };
        }
        acc[franchiseId].requests.push(request);
        return acc;
      },
      {} as Record<number, { franchiseName: string; requests: MissingVariantRequestResponse[] }>
    );

    return Object.entries(grouped).map(([franchiseId, data]) => ({
      franchiseId: Number(franchiseId),
      franchiseName: data.franchiseName,
      requests: data.requests,
    }));
  }, [requests]);

  if (!company) return null;

  const totalRequests = paginationMeta?.total_items ?? requests.length;
  const totalFranchises = requestsByFranchise.length;
  const totalQuantity = requests.reduce((sum, req) => sum + req.requested_quantity, 0);

  const clearSelection = () => {
    setSelectedRowIds([]);
    setSelectedRequestsCache(new Map());
    onSelectionChange?.([]);
  };

  const handleStatusChange = (status: MissingVariantStatus) => {
    setSelectedStatus(status);
    setCurrentPage(0);
    clearSelection();
  };

  const handleFilterChange = (newFilterFranchiseId: number | undefined) => {
    setFilterFranchiseId(newFilterFranchiseId);
    setSelectedRowIds([]);
    setSelectedRequestsCache(new Map());
    setCurrentPage(0);
    onSelectionChange?.([]);
  };

  const handleSelectionChange = (newSelectedRowIds: string[]) => {
    setSelectedRowIds(newSelectedRowIds);

    const newCache = new Map(selectedRequestsCache);
    const removedIds = Array.from(selectedRequestsCache.keys()).filter(
      (id) => !newSelectedRowIds.includes(id)
    );
    removedIds.forEach((id) => newCache.delete(id));

    const currentPageRequestIds = requests.map((req) => req.id.toString());
    const newlySelected = newSelectedRowIds.filter(
      (id) => currentPageRequestIds.includes(id) && !selectedRequestsCache.has(id)
    );

    newlySelected.forEach((id) => {
      const request = requests.find((req) => req.id.toString() === id);
      if (request) {
        newCache.set(id, request);
      }
    });

    setSelectedRequestsCache(newCache);
    const selectedRequests = Array.from(newCache.values());

    const franchiseIds = [...new Set(selectedRequests.map((row) => row.franchise_id))];
    if (franchiseIds.length === 1) {
      if (filterFranchiseId !== franchiseIds[0]) {
        setFilterFranchiseId(franchiseIds[0]);
        setCurrentPage(0);
      }
    } else if (selectedRequests.length === 0 && filterFranchiseId) {
      setFilterFranchiseId(undefined);
      setCurrentPage(0);
    }

    onSelectionChange?.(selectedRequests);
  };

  const activeTab = STATUS_TABS.find((t) => t.value === selectedStatus);

  return (
    <div className="flex flex-col gap-6">
      {/* Status & Franchise Pipeline Card */}
      <Card className={liquidGlass} aria-label="Missing variants queue">
        <CardHeader className="flex flex-col gap-3 space-y-0 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <CardTitle className="text-base">Request Queue</CardTitle>
            <CardDescription>
              Filter by status or franchise, then select pending items to build an exit bill.
            </CardDescription>
          </div>
          <FranchiseFilter
            selectedFranchiseId={filterFranchiseId}
            onFranchiseChange={handleFilterChange}
            companyId={company.ID}
          />
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {STATUS_TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = selectedStatus === tab.value;
              return (
                <button
                  key={tab.value}
                  type="button"
                  onClick={() => handleStatusChange(tab.value)}
                  className={cn(
                    "flex items-center justify-between rounded-xl border px-4 py-3 text-left transition-all",
                    tab.surfaceClass,
                    isActive && tab.selectedClass
                  )}
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={cn(
                        "flex h-9 w-9 items-center justify-center rounded-lg",
                        tab.iconClass
                      )}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <div>
                      <div className="text-sm font-semibold">{tab.label}</div>
                      <div className="text-xs opacity-75">
                        {isActive ? "Active queue" : `View ${tab.label.toLowerCase()}`}
                      </div>
                    </div>
                  </div>
                  {isActive && (
                    <span className="text-lg font-bold tabular-nums">{totalRequests}</span>
                  )}
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card className={liquidGlass}>
          <CardContent className="flex items-center justify-between p-5">
            <div className="space-y-1">
              <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Total Requests
              </p>
              <div className="text-2xl font-bold tabular-nums">{totalRequests}</div>
              <p className="text-xs text-muted-foreground">
                {activeTab?.label ?? "Pending"} requests
              </p>
            </div>
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-sky-500/15 text-sky-600 dark:text-sky-300">
              <ClipboardList className="h-5 w-5" />
            </span>
          </CardContent>
        </Card>

        <Card className={liquidGlass}>
          <CardContent className="flex items-center justify-between p-5">
            <div className="space-y-1">
              <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Franchises
              </p>
              <div className="text-2xl font-bold tabular-nums">{totalFranchises}</div>
              <p className="text-xs text-muted-foreground">On current page</p>
            </div>
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-300">
              <Building2 className="h-5 w-5" />
            </span>
          </CardContent>
        </Card>

        <Card className={liquidGlass}>
          <CardContent className="flex items-center justify-between p-5">
            <div className="space-y-1">
              <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Total Quantity
              </p>
              <div className="text-2xl font-bold tabular-nums">{totalQuantity}</div>
              <p className="text-xs text-muted-foreground">Units requested on page</p>
            </div>
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-300">
              <Boxes className="h-5 w-5" />
            </span>
          </CardContent>
        </Card>
      </div>

      {/* Floating Selection Bar when rows are checked */}
      {selectedRowIds.length > 0 && (
        <div
          className={cn(
            "flex flex-wrap items-center justify-between gap-3 rounded-xl px-4 py-3 ring-2 ring-white/40 dark:ring-white/20",
            liquidGlass
          )}
        >
          <div className="flex items-center gap-2 text-sm font-medium">
            <span>{selectedRowIds.length} selected</span>
            {!canCreateExitBill && (
              <span className="text-xs text-amber-600 dark:text-amber-300">
                Select requests from a single franchise to create an exit bill
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            {onCreateExitBill && (
              <Button
                type="button"
                size="sm"
                disabled={!canCreateExitBill}
                onClick={onCreateExitBill}
              >
                <Package className="h-4 w-4" />
                Create Exit Bill
              </Button>
            )}
            <Button type="button" size="sm" variant="ghost" onClick={clearSelection}>
              <X className="h-4 w-4" />
              Clear
            </Button>
          </div>
        </div>
      )}

      {/* Requests Table Card */}
      <Card className={cn("overflow-hidden", liquidGlass)}>
        <CardHeader className="flex flex-row items-end justify-between space-y-0 pb-2">
          <div className="space-y-1">
            <CardTitle className="text-lg">
              {activeTab?.label ?? "Pending"} Missing Variant Requests
            </CardTitle>
            <CardDescription>
              {paginationMeta?.total_items != null
                ? `${paginationMeta.total_items.toLocaleString()} requests · select rows from the same franchise to create an exit bill`
                : "Select requests from the same franchise to create an exit bill"}
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-3 py-4">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          ) : requests.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 py-12 text-center text-muted-foreground">
              <Boxes className="h-8 w-8 opacity-40" />
              <p className="text-sm font-medium">
                No {selectedStatus} missing variant requests found.
              </p>
            </div>
          ) : (
            <DataTable
              data={requests}
              searchColumn="product_name"
              columns={columns}
              selectedRows={selectedRowIds}
              setSelectedRows={handleSelectionChange}
              getRowId={(row) => row.id.toString()}
              paginationMeta={paginationMeta}
              onPageChange={setCurrentPage}
              currentPage={currentPage}
            />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
