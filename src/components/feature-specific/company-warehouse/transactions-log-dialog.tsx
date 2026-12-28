import TransactionReferenceDetailsDialog from "@/components/feature-specific/company-warehouse/transaction-reference-details-dialog";
import TransactionsLogGraph from "@/components/feature-specific/company-warehouse/transactions-log-graph";
import {
  DialogIconTile,
  glassDialogContent,
  glassDialogFooter,
  glassDialogHeaderBase,
} from "@/components/feature-specific/company-warehouse/inventory-page-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { InventoryItemTransactionLog } from "@/models/data/inventory.model";
import { getInventoryItemTransactionLogsPage } from "@/services/inventory-service";
import { useInfiniteQuery } from "@tanstack/react-query";
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  ExternalLink,
  Hash,
  History,
  Loader2,
  Minus,
  User,
} from "lucide-react";
import { ReactNode, useEffect, useMemo, useRef, useState } from "react";

const PAGE_SIZE = 20;

const getActorLabel = (l: InventoryItemTransactionLog) =>
  l.administrator?.full_name ||
  l.franchise_administrator?.full_name ||
  l.user?.full_name ||
  l.administrator?.email ||
  l.franchise_administrator?.email ||
  l.user?.email ||
  (l.administrator_id ? `Admin #${l.administrator_id}` : null) ||
  (l.franchise_administrator_id
    ? `Franchise Admin #${l.franchise_administrator_id}`
    : null) ||
  (l.user_id ? `User #${l.user_id}` : null) ||
  "System";

const formatReferenceType = (type?: string) =>
  type ? type.replace(/_/g, " ") : "";

const formatTimestamp = (value: string) =>
  new Date(value).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

interface Props {
  inventoryItemId: number;
  /** Custom clickable trigger; defaults to a History icon button */
  trigger?: ReactNode;
  /** Hide write-operation controls in linked dialogs (e.g. for franchisee views) */
  readOnly?: boolean;
}

export default function ({ inventoryItemId, trigger, readOnly }: Props) {
  const [open, setOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<"timeline" | "graph">("timeline");
  const [referenceOpen, setReferenceOpen] = useState(false);
  const [selectedReference, setSelectedReference] = useState<{
    type: string;
    id: number;
  } | null>(null);

  const {
    data,
    isLoading,
    isError,
    hasNextPage,
    isFetchingNextPage,
    fetchNextPage,
  } = useInfiniteQuery({
    queryKey: ["inventory-item-transaction-logs", inventoryItemId],
    queryFn: ({ pageParam }) =>
      getInventoryItemTransactionLogsPage(inventoryItemId, PAGE_SIZE, pageParam),
    initialPageParam: 0,
    getNextPageParam: (lastPage) => {
      const page = lastPage.data;
      if (!page?.has_more) return undefined;
      return page.offset + page.limit;
    },
    enabled: open && inventoryItemId > 0,
  });

  const logs = useMemo(
    () => data?.pages.flatMap((page) => page.data?.items ?? []) ?? [],
    [data]
  );
  const totalCount = data?.pages[0]?.data?.total ?? logs.length;

  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (!open || activeTab !== "timeline" || !hasNextPage || isFetchingNextPage) return;
    const node = sentinelRef.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          fetchNextPage();
        }
      },
      { root: scrollContainerRef.current, rootMargin: "120px" }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [open, activeTab, hasNextPage, isFetchingNextPage, fetchNextPage]);

  const openReference = (type: string, id?: number) => {
    if (!type || !id) return;
    setSelectedReference({ type, id });
    setReferenceOpen(true);
  };

  return (
    <>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>
          {trigger ?? (
            <Button variant="ghost" size="icon" aria-label="Transaction logs">
              <History />
            </Button>
          )}
        </DialogTrigger>
        <DialogContent
          className={cn(
            "w-[95vw]",
            activeTab === "graph" ? "max-w-4xl" : "max-w-2xl",
            glassDialogContent
          )}
        >
          <DialogHeader
            className={cn(
              glassDialogHeaderBase,
              "from-violet-100/80 via-indigo-50/60 to-sky-100/60 dark:from-violet-500/15 dark:via-indigo-500/10 dark:to-sky-500/10"
            )}
          >
            <div className="flex items-center gap-3">
              <DialogIconTile gradient="from-violet-500 to-indigo-500 shadow-violet-500/30">
                <History className="size-5" />
              </DialogIconTile>
              <div className="min-w-0 space-y-0.5">
                <div className="flex items-center gap-2">
                  <DialogTitle>Transaction Logs</DialogTitle>
                  {!isLoading && !isError && (
                    <Badge
                      variant="outline"
                      className="rounded-full border-violet-200/80 bg-white/70 px-2 py-0 text-[11px] font-medium tabular-nums dark:border-violet-400/30 dark:bg-white/10"
                    >
                      {totalCount}
                    </Badge>
                  )}
                </div>
                <DialogDescription>
                  Stock movements, actors, and linked references for this item.
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <Tabs
            value={activeTab}
            onValueChange={(v) => setActiveTab(v as "timeline" | "graph")}
            className="flex min-h-0 flex-1 flex-col"
          >
            <div className="border-b border-white/40 bg-gradient-to-r from-violet-50/40 via-transparent to-sky-50/40 px-4 py-2.5 dark:border-white/10 dark:from-violet-500/[0.06] dark:to-sky-500/[0.06]">
              <TabsList className="grid h-10 w-full grid-cols-2 rounded-xl border border-white/60 bg-white/55 p-1 shadow-inner backdrop-blur-md dark:border-white/10 dark:bg-white/[0.05]">
                <TabsTrigger
                  value="timeline"
                  className="gap-1.5 rounded-lg text-xs font-medium text-muted-foreground transition-all data-[state=active]:bg-gradient-to-r data-[state=active]:from-violet-500 data-[state=active]:to-indigo-500 data-[state=active]:text-white data-[state=active]:shadow-md data-[state=active]:shadow-violet-500/25"
                >
                  <History className="h-3.5 w-3.5" />
                  Timeline
                </TabsTrigger>
                <TabsTrigger
                  value="graph"
                  className="gap-1.5 rounded-lg text-xs font-medium text-muted-foreground transition-all data-[state=active]:bg-gradient-to-r data-[state=active]:from-violet-500 data-[state=active]:to-indigo-500 data-[state=active]:text-white data-[state=active]:shadow-md data-[state=active]:shadow-violet-500/25"
                >
                  <BarChart3 className="h-3.5 w-3.5" />
                  Graph
                </TabsTrigger>
              </TabsList>
            </div>

            <TabsContent
              value="timeline"
              ref={scrollContainerRef}
              className="mt-0 min-h-0 flex-1 overflow-y-auto focus-visible:outline-none"
            >
              <div className="p-4">
              {isLoading && (
                <div className="flex flex-col items-center justify-center py-12 text-sm text-muted-foreground gap-2">
                  <Loader2 className="h-5 w-5 animate-spin" />
                  <span>Loading activity…</span>
                </div>
              )}

              {isError && (
                <div className="rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-6 text-center text-sm text-destructive">
                  Failed to load transaction logs.
                </div>
              )}

              {!isLoading && !isError && logs.length === 0 && (
                <div className="flex flex-col items-center justify-center py-12 text-sm text-muted-foreground gap-1.5">
                  <History className="h-6 w-6 opacity-40" />
                  <span>No transaction logs found.</span>
                </div>
              )}

              {!isLoading && !isError && logs.length > 0 && (
                <>
                  <ol className="relative space-y-2.5 before:absolute before:left-[15px] before:top-3 before:bottom-3 before:w-px before:bg-border">
                    {logs.map((l) => {
                    const isPositive = l.quantity_change > 0;
                    const isNegative = l.quantity_change < 0;
                    const actor = getActorLabel(l);
                    const refLabel = formatReferenceType(l.reference_type);

                    return (
                      <li key={l.ID} className="relative pl-10">
                        <span
                          className={`absolute left-0 top-3 flex h-8 w-8 items-center justify-center rounded-full border bg-background ${
                            isPositive
                              ? "border-emerald-500/30 text-emerald-600"
                              : isNegative
                                ? "border-destructive/30 text-destructive"
                                : "border-border text-muted-foreground"
                          }`}
                        >
                          {isPositive ? (
                            <ArrowUpRight className="h-4 w-4" />
                          ) : isNegative ? (
                            <ArrowDownRight className="h-4 w-4" />
                          ) : (
                            <Minus className="h-3.5 w-3.5" />
                          )}
                        </span>

                        <div className="rounded-xl border border-white/50 bg-white/60 px-3.5 py-2.5 shadow-sm backdrop-blur-md transition-colors hover:bg-white/80 dark:border-white/10 dark:bg-white/[0.05] dark:hover:bg-white/[0.08]">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span
                                className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-bold tabular-nums ${
                                  isPositive
                                    ? "bg-emerald-600 text-white"
                                    : isNegative
                                      ? "bg-red-600 text-white"
                                      : "bg-muted text-foreground"
                                }`}
                              >
                                {isPositive
                                  ? `+${l.quantity_change}`
                                  : l.quantity_change}
                              </span>
                              <span className="inline-flex items-center gap-1 text-xs text-muted-foreground tabular-nums">
                                <span>{l.quantity_before}</span>
                                <ArrowRight className="h-3 w-3 opacity-60" />
                                <span className="font-medium text-foreground">
                                  {l.quantity_after}
                                </span>
                              </span>
                            </div>

                            <div className="flex items-center gap-2 text-[11px] text-muted-foreground tabular-nums">
                              <span className="inline-flex items-center gap-0.5 font-mono">
                                <Hash className="h-3 w-3 opacity-60" />
                                {l.ID}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span>{formatTimestamp(l.CreatedAt)}</span>
                            </div>
                          </div>

                          {l.comment && (
                            <p className="mt-1.5 text-xs text-foreground/90 leading-relaxed break-words">
                              {l.comment}
                            </p>
                          )}

                          <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px]">
                            <span
                              className="inline-flex items-center gap-1 rounded-md bg-muted/70 px-2 py-0.5 text-muted-foreground max-w-[220px]"
                              title={actor}
                            >
                              <User className="h-3 w-3 shrink-0" />
                              <span className="truncate">{actor}</span>
                            </span>

                            {l.reference_id ? (
                              <button
                                type="button"
                                onClick={() =>
                                  openReference(l.reference_type, l.reference_id)
                                }
                                className="inline-flex items-center gap-1 rounded-md border bg-background px-2 py-0.5 text-foreground hover:bg-accent hover:text-accent-foreground transition-colors"
                              >
                                <span className="font-mono font-medium">
                                  #{l.reference_id}
                                </span>
                                {refLabel && (
                                  <span className="text-muted-foreground capitalize">
                                    {refLabel}
                                  </span>
                                )}
                                <ExternalLink className="h-2.5 w-2.5 opacity-60" />
                              </button>
                            ) : refLabel ? (
                              <span className="inline-flex items-center rounded-md border px-2 py-0.5 text-muted-foreground capitalize">
                                {refLabel}
                              </span>
                            ) : null}

                            {l.reference_deleted && (
                              <Badge
                                variant="destructive"
                                className="text-[10px] leading-none px-1.5 py-0.5"
                              >
                                DELETED
                              </Badge>
                            )}
                          </div>
                        </div>
                      </li>
                    );
                  })}
                  </ol>
                  {(hasNextPage || isFetchingNextPage) && (
                    <div
                      ref={sentinelRef}
                      className="mt-3 flex items-center justify-center py-2"
                    >
                      {isFetchingNextPage ? (
                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          <span>Loading more…</span>
                        </div>
                      ) : (
                        <Button
                          size="sm"
                          variant="ghost"
                          className="text-xs text-muted-foreground"
                          onClick={() => fetchNextPage()}
                        >
                          Load more ({totalCount - logs.length} remaining)
                        </Button>
                      )}
                    </div>
                  )}
                </>
              )}
              </div>
            </TabsContent>

            <TabsContent
              value="graph"
              className="mt-0 min-h-0 flex-1 overflow-y-auto p-4 focus-visible:outline-none"
            >
              <TransactionsLogGraph
                inventoryItemId={inventoryItemId}
                active={open && activeTab === "graph"}
              />
            </TabsContent>
          </Tabs>

          <DialogFooter className={glassDialogFooter}>
            <Button size="sm" variant="ghost" onClick={() => setOpen(false)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {selectedReference && (
        <TransactionReferenceDetailsDialog
          open={referenceOpen}
          onOpenChange={(next) => {
            setReferenceOpen(next);
            if (!next) setSelectedReference(null);
          }}
          referenceType={selectedReference.type}
          referenceId={selectedReference.id}
          readOnly={readOnly}
        />
      )}
    </>
  );
}
