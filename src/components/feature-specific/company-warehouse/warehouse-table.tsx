import { RootState } from "@/app/store";
import TransactionsLogDialog from "@/components/feature-specific/company-warehouse/transactions-log-dialog";
import UpdateInventoryItemDialog from "@/components/feature-specific/company-warehouse/update-inventory-item-dialog";
import VariantLocationsDialog from "@/components/feature-specific/company-warehouse/variant-locations-dialog";
import { RequestReconciliationDialog } from "@/components/feature-specific/stock-reconciliation/request-reconciliation-dialog";
import { liquidGlass, tile, type TileColor } from "@/components/feature-specific/crm/crm-theme";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { DataTable } from "@/components/ui/data-table";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { PaginationMeta } from "@/models/responses/company-stats.model";
import { CompanyInventoryListItem } from "@/models/responses/inventory-with-cost.model";
import { StockReconciliationRequest } from "@/models/data/stock-reconciliation.model";
import { getCompanyInventoryItems, getFranchiseInventoryItems, getFranchiseInventoryTotalCost, getInventoryTotalCost } from "@/services/inventory-service";
import { listFranchiseReconciliationRequests } from "@/services/stock-reconciliation-service";
import { useQuery } from "@tanstack/react-query";
import { Column, ColumnDef, OnChangeFn, SortingState } from "@tanstack/react-table";
import { Banknote, Boxes, ChevronDown, ChevronUp, ClipboardCheck, Package, PackageX, TriangleAlert, type LucideIcon } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import Barcode from "react-barcode";
import { useSelector } from "react-redux";
import { useLocation } from "react-router-dom";

const PAGE_SIZES = [20, 50];
const SORT_KEYS = ["product_name", "name", "code", "quantity", "all_locations", "broken_count", "cost"] as const;
type StockFilter = "" | "out_of_stock" | "broken";

export type InventoryCostMode = "first-price" | "franchise-price" | "both";

interface Props {
  onInventoryId: (inventoryId: number | null) => void;
  onSummary?: (summary: { brokenUnits: number }) => void;
  franchiseId?: number;
  costMode?: InventoryCostMode;
  showActions?: boolean;
  showHistory?: boolean;
  showAllLocations?: boolean;
  showReconcile?: boolean;
}

function ReconcileRowButton({
  item,
  existingRequest,
}: {
  item: CompanyInventoryListItem;
  existingRequest?: StockReconciliationRequest;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button
        type="button"
        size="sm"
        variant="outline"
        className="relative mr-1 h-8 gap-1.5"
        onClick={() => setOpen(true)}
      >
        {existingRequest && (
          <span
            className="h-2 w-2 rounded-full bg-orange-500"
            aria-hidden="true"
          />
        )}
        <ClipboardCheck className="h-3.5 w-3.5" />
        Reconcile
      </Button>
      <RequestReconciliationDialog
        open={open}
        onOpenChange={setOpen}
        inventoryItem={existingRequest ? undefined : item}
        existingRequest={existingRequest}
      />
    </>
  );
}

function SortableHeader<TData>({
  column,
  label,
}: {
  column: Column<TData, unknown>;
  label: string;
}) {
  const sorted = column.getIsSorted();
  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      className="-ml-2 px-2"
      onClick={() => column.toggleSorting(sorted === "asc")}
    >
      {label}
      {sorted === "asc" ? <ChevronUp /> : null}
      {sorted === "desc" ? <ChevronDown /> : null}
    </Button>
  );
}

const TILE_SELECTED: Record<TileColor, string> = {
  indigo: "bg-indigo-200 ring-2 ring-indigo-400/80 dark:bg-indigo-500/40 dark:ring-indigo-300/60",
  emerald: "bg-emerald-200 ring-2 ring-emerald-400/80 dark:bg-emerald-500/40 dark:ring-emerald-300/60",
  amber: "bg-amber-200 ring-2 ring-amber-400/80 dark:bg-amber-500/40 dark:ring-amber-300/60",
  rose: "bg-rose-200 ring-2 ring-rose-400/80 dark:bg-rose-500/40 dark:ring-rose-300/60",
  violet: "bg-violet-200 ring-2 ring-violet-400/80 dark:bg-violet-500/40 dark:ring-violet-300/60",
  sky: "bg-sky-200 ring-2 ring-sky-400/80 dark:bg-sky-500/40 dark:ring-sky-300/60",
  slate: "bg-slate-200 ring-2 ring-slate-400/80 dark:bg-slate-500/40 dark:ring-slate-300/60",
};

function SummaryStat({
  icon: Icon,
  label,
  value,
  hint,
  color = "indigo",
  onClick,
  pressed,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  hint: string;
  color?: TileColor;
  onClick?: () => void;
  pressed?: boolean;
}) {
  const palette = tile[color];
  const className = cn(
    "flex min-h-20 items-center gap-3 rounded-xl border px-3 py-3 text-left shadow-sm backdrop-blur-md",
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
    palette.surface,
    onClick && "cursor-pointer motion-safe:transition motion-safe:duration-200 hover:shadow-md active:scale-[0.98]",
    pressed && TILE_SELECTED[color]
  );
  const body = (
    <>
      <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-lg", palette.icon)}>
        <Icon className="size-4" aria-hidden="true" />
      </span>
      <span className="min-w-0">
        <span className="block truncate text-lg font-semibold leading-tight tabular-nums tracking-tight sm:text-xl">
          {value}
        </span>
        <span className="mt-0.5 block truncate text-xs font-medium text-current/75">{label}</span>
        <span className="block truncate text-[11px] text-current/60">{hint}</span>
      </span>
    </>
  );
  if (!onClick) {
    return <div className={className}>{body}</div>;
  }
  return (
    <button
      type="button"
      className={className}
      aria-pressed={pressed}
      aria-label={`${label}, ${value}. ${hint}`}
      onClick={onClick}
    >
      {body}
    </button>
  );
}

function formatMoney(value: number) {
  return Intl.NumberFormat("en-DZ", {
    style: "currency",
    currency: "DZD",
  }).format(value);
}

export default function WarehouseTable({
  onInventoryId,
  onSummary,
  franchiseId,
  costMode,
  showActions = true,
  showHistory = false,
  showAllLocations = true,
  showReconcile = false,
}: Props) {
  const companyFromStore = useSelector((state: RootState) => state.company.company);
  const userCompany = useSelector((state: RootState) => state.user.company);
  const { pathname } = useLocation();
  const isModerator = pathname.includes("moderator");
  const company = isModerator ? userCompany : companyFromStore;
  const mode: InventoryCostMode = costMode ?? (franchiseId ? "franchise-price" : "first-price");
  const showFirstPrice = !isModerator && (mode === "first-price" || mode === "both");

  const { data: pendingReconciliationsData } = useQuery({
    queryKey: ["stock-reconciliation", "franchise-pending-map", franchiseId],
    queryFn: () =>
      listFranchiseReconciliationRequests({
        status: "pending",
        limit: 100,
      }),
    enabled: Boolean(showReconcile && franchiseId),
  });

  const pendingReconciliationByItem = useMemo(() => {
    const map = new Map<number, StockReconciliationRequest>();
    const items = pendingReconciliationsData?.data?.items ?? [];
    for (const req of items) {
      map.set(req.inventory_item_id, req);
    }
    return map;
  }, [pendingReconciliationsData]);
  const showFranchiseCost = !isModerator && (mode === "franchise-price" || mode === "both");
  const locationHint = franchiseId ? "In this franchise" : "In this warehouse";
  const costStatCount = Number(showFirstPrice) + Number(showFranchiseCost);

  const [currentPage, setCurrentPage] = useState(0);
  const [pageSize, setPageSize] = useState(PAGE_SIZES[0]);
  const [searchValue, setSearchValue] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [sorting, setSorting] = useState<SortingState>([
    { id: "quantity", desc: true },
  ]);
  const [stockFilter, setStockFilter] = useState<StockFilter>("");

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      const next = searchValue.trim();
      if (next === debouncedSearch) return;
      setDebouncedSearch(next);
      setCurrentPage(0);
    }, 400);
    return () => window.clearTimeout(timeout);
  }, [searchValue, debouncedSearch]);

  const activeSort = sorting[0];
  const sortKey = SORT_KEYS.includes(activeSort?.id as (typeof SORT_KEYS)[number])
    ? activeSort.id
    : "quantity";
  const sortOrder = !activeSort || activeSort.desc ? "desc" : "asc";

  const listParams = {
    page: currentPage + 1,
    limit: pageSize,
    search: debouncedSearch || undefined,
    sort: sortKey,
    order: sortOrder as "asc" | "desc",
    stock: stockFilter || undefined,
  };
  const { data, isLoading, isFetching } = useQuery({
    queryKey: [
      franchiseId ? "franchise-inventory" : "company-inventory-items",
      franchiseId ? "items" : company?.ID,
      franchiseId ?? company?.ID,
      currentPage,
      pageSize,
      debouncedSearch,
      sortKey,
      sortOrder,
      stockFilter,
    ],
    queryFn: () =>
      franchiseId
        ? getFranchiseInventoryItems(franchiseId, listParams)
        : getCompanyInventoryItems(company!.ID, listParams),
    enabled: franchiseId ? franchiseId > 0 : !!company,
    placeholderData: (previousData) => previousData,
  });

  const inventoryId = data?.data?.inventory_id ?? null;
  useEffect(() => {
    onInventoryId(inventoryId);
  }, [inventoryId, onInventoryId]);

  const brokenUnits = data?.data?.summary?.broken_units;
  useEffect(() => {
    if (brokenUnits == null || !onSummary) return;
    onSummary({ brokenUnits });
  }, [brokenUnits, onSummary]);

  const { data: companyTotalCost } = useQuery({
    queryKey: ["inventory-total-cost", company?.ID],
    queryFn: () => getInventoryTotalCost(company?.ID ?? 0),
    enabled: !franchiseId && !!company && showFirstPrice,
  });
  const { data: franchiseTotalCost } = useQuery({
    queryKey: ["inventory-total-cost", "franchise", franchiseId],
    queryFn: () => getFranchiseInventoryTotalCost(franchiseId ?? 0),
    enabled: !!franchiseId && (showFirstPrice || showFranchiseCost),
  });
  const firstPriceTotal = franchiseId
    ? franchiseTotalCost?.data?.total_first_price ?? 0
    : companyTotalCost?.data?.total ?? 0;
  const franchisePriceTotal = franchiseTotalCost?.data?.total_franchise_price ?? 0;

  const items = data?.data?.items ?? [];
  const summary = data?.data?.summary;
  const pagination = data?.data?.pagination;
  const paginationMeta: PaginationMeta | undefined = pagination
    ? {
        total_items: pagination.total,
        total_pages: pagination.total_pages,
        current_page: pagination.page,
        per_page: pagination.limit,
      }
    : undefined;

  const handleSortingChange: OnChangeFn<SortingState> = (updater) => {
    setSorting((current) => (typeof updater === "function" ? updater(current) : updater));
    setCurrentPage(0);
  };

  const columns = useMemo<ColumnDef<CompanyInventoryListItem>[]>(() => {
    const defs: ColumnDef<CompanyInventoryListItem>[] = [
      {
        id: "product_name",
        header: ({ column }) => <SortableHeader column={column} label="Product" />,
        accessorFn: (row) => row.product?.name ?? "",
        cell: ({ row }) => {
          const variant = row.original.product_variant;
          const details = [
            variant?.color,
            variant?.size != null ? String(variant.size) : "",
          ].filter(Boolean);
          return (
            <div className="min-w-0">
              <div className="font-medium">{row.original.product?.name || "Product"}</div>
              {details.length > 0 ? (
                <div className="text-sm text-muted-foreground">{details.join(" · ")}</div>
              ) : null}
            </div>
          );
        },
      },
      {
        id: "name",
        header: ({ column }) => <SortableHeader column={column} label="Name" />,
        accessorKey: "name",
      },
      {
        id: "code",
        header: ({ column }) => <SortableHeader column={column} label="Code" />,
        accessorFn: (row) => row.product_variant?.qr_code ?? "",
        cell: ({ row }) => {
          const code = row.original.product_variant?.qr_code;
          if (!code) {
            return <span className="text-muted-foreground">—</span>;
          }
          return (
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-7 max-w-44 rounded-md border-white/60 bg-white/70 px-2 font-mono text-[11px] backdrop-blur-md hover:bg-white/90 dark:border-white/15 dark:bg-white/10 dark:hover:bg-white/15"
                  aria-label={`Show barcode for ${code}`}
                >
                  <span className="truncate">{code}</span>
                </Button>
              </PopoverTrigger>
              <PopoverContent className={cn("w-auto rounded-xl p-3", liquidGlass, "bg-white/90 dark:bg-slate-950/90")}>
                <Barcode value={code} height={48} />
              </PopoverContent>
            </Popover>
          );
        },
      },
      {
        id: "quantity",
        header: ({ column }) => <SortableHeader column={column} label="Quantity" />,
        accessorKey: "quantity",
        cell: ({ row }) => {
          const pendingReq = pendingReconciliationByItem.get(row.original.ID);
          return (
            <div className="inline-flex items-center gap-1.5">
              <span
                className={cn(
                  "inline-flex min-w-8 items-center justify-center rounded-md px-2 py-0.5 text-sm font-medium tabular-nums",
                  row.original.quantity > 0
                    ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                    : "bg-muted text-muted-foreground"
                )}
              >
                {row.original.quantity}
              </span>
              {pendingReq && (
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full bg-orange-500"
                  title={`Pending reconciliation: requested ${pendingReq.requested_quantity}`}
                  aria-label="Pending stock reconciliation request"
                />
              )}
            </div>
          );
        },
      },
    ];

    if (showAllLocations) {
      defs.push({
        id: "all_locations",
        header: ({ column }) => <SortableHeader column={column} label="All locations" />,
        accessorFn: (row) => row.location_total,
        cell: ({ row }) => (
          <VariantLocationsDialog
            productName={row.original.product?.name}
            color={row.original.product_variant?.color}
            size={
              row.original.product_variant?.size != null
                ? String(row.original.product_variant.size)
                : undefined
            }
            totalQuantity={row.original.location_total ?? 0}
            locations={row.original.locations ?? []}
          />
        ),
      });
    }

    defs.push({
      id: "broken_count",
      header: ({ column }) => <SortableHeader column={column} label="Broken" />,
      accessorKey: "broken_count",
      cell: ({ row }) => {
        const count = row.original.broken_count || 0;
        return (
          <span
            className={cn(
              "inline-flex min-w-8 items-center justify-center rounded-md px-2 py-0.5 text-sm font-medium tabular-nums",
              count > 0
                ? "bg-orange-500/10 text-orange-700 dark:text-orange-400"
                : "bg-muted text-muted-foreground"
            )}
          >
            {count}
          </span>
        );
      },
    });

    if (showFirstPrice) {
      defs.push({
        id: "cost",
        header: ({ column }) => <SortableHeader column={column} label="Cost" />,
        accessorKey: "cost",
        cell: ({ row }) => (
          <span
            className={
              row.original.cost < 0
                ? "tabular-nums text-red-500"
                : "tabular-nums text-green-600"
            }
          >
            {formatMoney(row.original.cost)}
          </span>
        ),
      });
    }
    if (showFranchiseCost) {
      defs.push({
        id: "franchise_cost",
        header: "Franchise cost",
        enableSorting: false,
        accessorKey: "franchise_cost",
        cell: ({ row }) => (
          <span className="tabular-nums text-green-600">
            {formatMoney(row.original.franchise_cost ?? 0)}
          </span>
        ),
      });
    }

    if (showActions || showHistory || showReconcile) {
      defs.push({
        id: "actions",
        header: "Actions",
        enableSorting: false,
        cell: ({ row }) => (
          <div className="flex items-center justify-end">
            {showReconcile && (
              <ReconcileRowButton
                item={row.original}
                existingRequest={pendingReconciliationByItem.get(row.original.ID)}
              />
            )}
            {showActions && <UpdateInventoryItemDialog inventoryItem={row.original} />}
            <TransactionsLogDialog
              inventoryItemId={row.original.ID}
              readOnly={!showActions}
            />
          </div>
        ),
      });
    }

    return defs;
  }, [showActions, showHistory, showAllLocations, showReconcile, showFirstPrice, showFranchiseCost, pendingReconciliationByItem]);

  if (!franchiseId && !company) return null;

  if (isLoading && !data) {
    return (
      <div className="flex flex-1 flex-col gap-6" aria-busy="true" aria-label={franchiseId ? "Loading inventory" : "Loading warehouse"}>
        <Card className={liquidGlass}>
          <CardHeader className="pb-3">
            <Skeleton className="h-5 w-28" />
            <Skeleton className="h-4 w-56" />
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-5">
              {Array.from({ length: 4 + costStatCount }).map((_, index) => (
                <Skeleton key={index} className="h-20 w-full rounded-xl" />
              ))}
            </div>
          </CardContent>
        </Card>
        <Card className={liquidGlass}>
          <CardContent className="space-y-3 pt-6">
            <Skeleton className="h-10 w-full max-w-sm rounded-lg" />
            <Skeleton className="min-h-64 w-full rounded-xl" />
          </CardContent>
        </Card>
      </div>
    );
  }

  const toggleStock = (next: Exclude<StockFilter, "">) => {
    setStockFilter((current) => (current === next ? "" : next));
    setCurrentPage(0);
  };

  const activeFilterLabel =
    stockFilter === "out_of_stock"
      ? "Out of stock"
      : stockFilter === "broken"
        ? "Broken units"
        : null;

  return (
    <div className="flex flex-col gap-6">
      <Card
        className={liquidGlass}
        aria-label={franchiseId ? "Franchise inventory summary" : "Warehouse summary"}
      >
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Summary</CardTitle>
          <CardDescription>Click a status tile to filter matching inventory rows.</CardDescription>
        </CardHeader>
        <CardContent>
          <div
            className={cn(
              "grid grid-cols-2 gap-2 sm:grid-cols-3",
              costStatCount === 0 && "xl:grid-cols-4",
              costStatCount === 1 && "xl:grid-cols-5",
              costStatCount === 2 && "xl:grid-cols-6"
            )}
          >
            <SummaryStat
              icon={Package}
              label="Variants"
              value={String(summary?.variant_count ?? 0)}
              hint="Active products"
              color="indigo"
            />
            <SummaryStat
              icon={Boxes}
              label="Units on hand"
              value={String(summary?.units_on_hand ?? 0)}
              hint={locationHint}
              color="sky"
            />
            <SummaryStat
              icon={PackageX}
              label="Out of stock"
              value={String(summary?.out_of_stock ?? 0)}
              hint={stockFilter === "out_of_stock" ? "Showing these rows" : "Click to filter"}
              color="rose"
              pressed={stockFilter === "out_of_stock"}
              onClick={() => toggleStock("out_of_stock")}
            />
            <SummaryStat
              icon={TriangleAlert}
              label="Broken units"
              value={String(summary?.broken_units ?? 0)}
              hint={stockFilter === "broken" ? "Showing these rows" : "Click to filter"}
              color="amber"
              pressed={stockFilter === "broken"}
              onClick={() => toggleStock("broken")}
            />
            {showFirstPrice ? (
              <SummaryStat
                icon={Banknote}
                label="Total cost"
                value={formatMoney(firstPriceTotal)}
                hint="At first price"
                color="emerald"
              />
            ) : null}
            {showFranchiseCost ? (
              <SummaryStat
                icon={Banknote}
                label="Franchise cost"
                value={formatMoney(franchisePriceTotal)}
                hint="At franchise price"
                color="violet"
              />
            ) : null}
          </div>
        </CardContent>
      </Card>

      <Card className={cn(liquidGlass, isFetching && "opacity-80 transition-opacity duration-200")}>
        <CardHeader className="flex flex-col gap-2 space-y-0 pb-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <CardTitle className="text-base">Inventory items</CardTitle>
            <CardDescription>
              {activeFilterLabel ? `Filtered by ${activeFilterLabel}` : "All stock items matching your search."}
            </CardDescription>
          </div>
          {(debouncedSearch || stockFilter) && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="w-fit bg-white/70 backdrop-blur-md dark:bg-white/10"
              onClick={() => {
                setSearchValue("");
                setStockFilter("");
                setCurrentPage(0);
              }}
            >
              Clear filters
            </Button>
          )}
        </CardHeader>
        <CardContent>
          <DataTable
            columns={columns}
            data={items}
            searchColumn="name"
            searchPlaceholder="Search product, color, size, or code"
            searchValue={searchValue}
            onSearchChange={setSearchValue}
            sorting={sorting}
            onSortingChange={handleSortingChange}
            paginationMeta={paginationMeta}
            currentPage={currentPage}
            onPageChange={setCurrentPage}
            headerExtra={
              <Select
                value={String(pageSize)}
                onValueChange={(value) => {
                  setPageSize(Number(value));
                  setCurrentPage(0);
                }}
              >
                <SelectTrigger
                  className="w-full bg-white/70 backdrop-blur-md dark:bg-white/10 sm:w-[140px]"
                  aria-label="Rows per page"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PAGE_SIZES.map((size) => (
                    <SelectItem key={size} value={String(size)}>
                      {size} rows
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            }
            emptyState={
              debouncedSearch || stockFilter ? (
                <div className="flex flex-col items-center gap-2 py-2">
                  <p>
                    {debouncedSearch
                      ? `No variants match “${debouncedSearch}”.`
                      : stockFilter === "out_of_stock"
                        ? "No out-of-stock variants."
                        : "No variants with broken units."}
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setSearchValue("");
                      setStockFilter("");
                      setCurrentPage(0);
                    }}
                  >
                    Clear filters
                  </Button>
                </div>
              ) : (
                "No inventory items."
              )
            }
          />
        </CardContent>
      </Card>
    </div>
  );
}
