import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { StockReconciliationRequest } from "@/models/data/stock-reconciliation.model";
import { getMyCompanyFranchises } from "@/services/franchise-service";
import {
  bulkApproveReconciliationRequests,
  bulkRejectReconciliationRequests,
  cancelFranchiseReconciliationRequest,
  listCompanyReconciliationRequests,
  listFranchiseReconciliationRequests,
  StockReconciliationAPIError,
} from "@/services/stock-reconciliation-service";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, Check, SearchCheck, X } from "lucide-react";
import { useMemo, useState } from "react";
import { InvestigateReconciliationDialog } from "./investigate-reconciliation-dialog";
import { ReconciliationStatusBadge } from "./reconciliation-status-badge";
import { RequestReconciliationDialog } from "./request-reconciliation-dialog";
import { ReviewReconciliationDialog } from "./review-reconciliation-dialog";
import { SettleDriftDialog } from "./settle-drift-dialog";

interface Props {
  mode: "franchise" | "company";
  companyId?: number;
}

export function ReconciliationRequestsTable({ mode, companyId }: Props) {
  const [status, setStatus] = useState<string>(
    mode === "company" ? "pending" : "all"
  );
  const [franchiseId, setFranchiseId] = useState<string>("all");
  const [search, setSearch] = useState<string>("");
  const [page, setPage] = useState<number>(1);
  const [editing, setEditing] = useState<StockReconciliationRequest | null>(
    null
  );
  const [reviewing, setReviewing] = useState<StockReconciliationRequest | null>(
    null
  );
  const [investigatingId, setInvestigatingId] = useState<number | null>(null);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [bulkMode, setBulkMode] = useState<"approve" | "reject" | null>(null);
  const [bulkNote, setBulkNote] = useState<string>("");
  const [acknowledgeDrift, setAcknowledgeDrift] = useState<boolean>(false);
  const [driftedToSettle, setDriftedToSettle] = useState<
    StockReconciliationRequest[]
  >([]);
  const [settleNote, setSettleNote] = useState<string>("");

  const { toast } = useToast();
  const queryClient = useQueryClient();

  const franchisesQuery = useQuery({
    queryKey: ["company-franchises", companyId],
    queryFn: () => getMyCompanyFranchises(companyId!),
    enabled: Boolean(mode === "company" && companyId),
  });
  const franchises = franchisesQuery.data?.data ?? [];

  const parsedFranchiseId =
    franchiseId !== "all" ? Number(franchiseId) : undefined;

  const query = useQuery({
    queryKey: [
      "stock-reconciliation",
      mode,
      companyId,
      parsedFranchiseId,
      status,
      search,
      page,
    ],
    queryFn: () =>
      mode === "franchise"
        ? listFranchiseReconciliationRequests({
            status,
            search,
            page,
            limit: 20,
          })
        : listCompanyReconciliationRequests({
            company_id: companyId,
            franchise_id: parsedFranchiseId,
            status,
            search,
            page,
            limit: 20,
          }),
  });

  const rows = useMemo(
    () => query.data?.data?.items ?? [],
    [query.data?.data?.items]
  );
  const totalPages = query.data?.data?.total_pages ?? 1;

  const selectableRows = useMemo(
    () => rows.filter((r) => r.status === "pending"),
    [rows]
  );
  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);
  const selectedRows = useMemo(
    () => rows.filter((r) => selectedSet.has(r.ID)),
    [rows, selectedSet]
  );
  const selectedDriftCount = useMemo(
    () => selectedRows.filter((r) => r.has_drift).length,
    [selectedRows]
  );
  const allSelectableChecked =
    selectableRows.length > 0 &&
    selectableRows.every((r) => selectedSet.has(r.ID));

  const toggleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedIds(selectableRows.map((r) => r.ID));
    } else {
      setSelectedIds([]);
    }
  };

  const toggleRow = (id: number, checked: boolean) => {
    setSelectedIds((prev) =>
      checked ? (prev.includes(id) ? prev : [...prev, id]) : prev.filter((x) => x !== id)
    );
  };

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ["stock-reconciliation"] });
    queryClient.invalidateQueries({
      queryKey: ["stock-reconciliation-pending-count"],
    });
    queryClient.invalidateQueries({ queryKey: ["inventory-items"] });
  };

  const cancelMutation = useMutation({
    mutationFn: (id: number) => cancelFranchiseReconciliationRequest(id),
    onSuccess: () => {
      toast({ title: "Request cancelled" });
      invalidateAll();
    },
    onError: (err: StockReconciliationAPIError) => {
      toast({
        title: "Could not cancel request",
        description: err.message,
        variant: "destructive",
      });
    },
  });

  const bulkApproveMutation = useMutation({
    mutationFn: () =>
      bulkApproveReconciliationRequests({
        request_ids: selectedIds,
        admin_note: bulkNote.trim() || undefined,
        acknowledge_drift: acknowledgeDrift,
      }),
    onSuccess: (res) => {
      const ok = res.data?.succeeded.length ?? 0;
      const failed = res.data?.failed ?? [];
      const driftFailedIds = new Set(
        failed
          .filter((f) => f.code === "reconciliation/quantity-drift")
          .map((f) => f.id)
      );
      const driftRows = rows.filter((r) => driftFailedIds.has(r.ID));
      const otherFailedCount = failed.length - driftFailedIds.size;

      if (failed.length === 0) {
        toast({
          title: `Approved ${ok} request${ok === 1 ? "" : "s"}`,
          description: "Stock updated and recorded in the inventory ledger.",
        });
      } else if (driftRows.length > 0) {
        toast({
          title: `Approved ${ok}, ${driftRows.length} need drift review`,
          description:
            otherFailedCount > 0
              ? `Opening drift settlement dialog. ${otherFailedCount} other request(s) failed.`
              : "Opening drift settlement dialog to set final quantities.",
        });
        setSettleNote(bulkNote.trim());
        setDriftedToSettle(driftRows);
      } else {
        toast({
          title: `Approved ${ok}, skipped ${failed.length}`,
          description: `${failed.length} request(s) could not be approved.`,
          variant: "destructive",
        });
      }
      setSelectedIds([]);
      setBulkMode(null);
      setBulkNote("");
      setAcknowledgeDrift(false);
      invalidateAll();
    },
    onError: (err: StockReconciliationAPIError) => {
      toast({
        title: "Bulk approve failed",
        description: err.message,
        variant: "destructive",
      });
    },
  });

  const bulkRejectMutation = useMutation({
    mutationFn: () =>
      bulkRejectReconciliationRequests({
        request_ids: selectedIds,
        admin_note: bulkNote.trim(),
      }),
    onSuccess: (res) => {
      const ok = res.data?.succeeded.length ?? 0;
      const failed = res.data?.failed ?? [];
      toast({
        title: `Rejected ${ok} request${ok === 1 ? "" : "s"}`,
        description:
          failed.length > 0
            ? `${failed.length} request(s) could not be rejected.`
            : "Inventory was not modified.",
        variant: failed.length > 0 ? "destructive" : "default",
      });
      setSelectedIds([]);
      setBulkMode(null);
      setBulkNote("");
      invalidateAll();
    },
    onError: (err: StockReconciliationAPIError) => {
      toast({
        title: "Bulk reject failed",
        description: err.message,
        variant: "destructive",
      });
    },
  });

  const colSpan = mode === "company" ? 11 : 9;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <Input
            placeholder="Search product, QR code, or note..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
              setSelectedIds([]);
            }}
            className="max-w-xs"
          />
          <Select
            value={status}
            onValueChange={(v) => {
              setStatus(v);
              setPage(1);
              setSelectedIds([]);
            }}
          >
            <SelectTrigger className="w-44">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="approved">Approved</SelectItem>
              <SelectItem value="rejected">Rejected</SelectItem>
              <SelectItem value="cancelled">Cancelled</SelectItem>
            </SelectContent>
          </Select>
          {mode === "company" && (
            <Select
              value={franchiseId}
              onValueChange={(v) => {
                setFranchiseId(v);
                setPage(1);
                setSelectedIds([]);
              }}
            >
              <SelectTrigger className="w-52">
                <SelectValue placeholder="All franchises" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All franchises</SelectItem>
                {franchises.map((f) => (
                  <SelectItem key={f.ID} value={String(f.ID)}>
                    {f.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </div>

        {mode === "company" && selectedIds.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 rounded-md border bg-muted/50 px-3 py-1.5 text-sm">
            <span className="font-medium">
              {selectedIds.length} selected
            </span>
            <Button
              size="sm"
              className="h-7 gap-1"
              onClick={() => {
                setBulkNote("");
                setAcknowledgeDrift(false);
                setBulkMode("approve");
              }}
            >
              <Check className="h-3.5 w-3.5" />
              Approve selected
            </Button>
            <Button
              size="sm"
              variant="destructive"
              className="h-7 gap-1"
              onClick={() => {
                setBulkNote("");
                setBulkMode("reject");
              }}
            >
              <X className="h-3.5 w-3.5" />
              Reject selected
            </Button>
            <Button
              size="sm"
              variant="ghost"
              className="h-7"
              onClick={() => setSelectedIds([])}
            >
              Clear
            </Button>
          </div>
        )}
      </div>

      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              {mode === "company" && (
                <TableHead className="w-10">
                  <Checkbox
                    checked={allSelectableChecked}
                    onCheckedChange={(v) => toggleSelectAll(Boolean(v))}
                    disabled={selectableRows.length === 0}
                    aria-label="Select all pending requests on page"
                  />
                </TableHead>
              )}
              <TableHead>#</TableHead>
              {mode === "company" && <TableHead>Franchise</TableHead>}
              <TableHead>Product / Variant</TableHead>
              <TableHead className="text-right">At submit</TableHead>
              <TableHead className="text-right">Live</TableHead>
              <TableHead className="text-right">Requested</TableHead>
              <TableHead className="text-right">Approved</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Notes</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {query.isLoading ? (
              <TableRow>
                <TableCell
                  colSpan={colSpan}
                  className="py-8 text-center text-muted-foreground"
                >
                  Loading reconciliation requests...
                </TableCell>
              </TableRow>
            ) : rows.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={colSpan}
                  className="py-8 text-center text-muted-foreground"
                >
                  No reconciliation requests found.
                </TableCell>
              </TableRow>
            ) : (
              rows.map((req) => (
                <TableRow key={req.ID}>
                  {mode === "company" && (
                    <TableCell>
                      <Checkbox
                        checked={selectedSet.has(req.ID)}
                        onCheckedChange={(v) => toggleRow(req.ID, Boolean(v))}
                        disabled={req.status !== "pending"}
                        aria-label={`Select request #${req.ID}`}
                      />
                    </TableCell>
                  )}
                  <TableCell className="font-mono text-xs">{req.ID}</TableCell>
                  {mode === "company" && (
                    <TableCell className="font-medium">
                      {req.franchise?.name ?? `#${req.franchise_id}`}
                    </TableCell>
                  )}
                  <TableCell>
                    <div className="font-medium">
                      {req.product?.name ?? "Product"}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {[
                        req.product_variant?.color,
                        req.product_variant?.size,
                        req.product_variant?.qr_code,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </div>
                  </TableCell>
                  <TableCell className="text-right">
                    {req.quantity_at_submission}
                  </TableCell>
                  <TableCell className="text-right">
                    {req.current_quantity}
                  </TableCell>
                  <TableCell className="text-right font-semibold">
                    {req.requested_quantity}
                  </TableCell>
                  <TableCell className="text-right">
                    {req.approved_quantity ?? "—"}
                    {req.quantity_change != null && (
                      <span
                        className={
                          req.quantity_change > 0
                            ? "ml-1 text-xs text-emerald-600"
                            : req.quantity_change < 0
                              ? "ml-1 text-xs text-red-600"
                              : "ml-1 text-xs text-muted-foreground"
                        }
                      >
                        ({req.quantity_change > 0 ? "+" : ""}
                        {req.quantity_change})
                      </span>
                    )}
                  </TableCell>
                  <TableCell>
                    <ReconciliationStatusBadge
                      status={req.status}
                      hasDrift={req.has_drift}
                    />
                  </TableCell>
                  <TableCell className="max-w-xs text-xs">
                    <div className="truncate" title={req.franchise_note}>
                      {req.franchise_note || "—"}
                    </div>
                    {req.admin_note && (
                      <div
                        className="truncate text-muted-foreground"
                        title={req.admin_note}
                      >
                        Admin: {req.admin_note}
                      </div>
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    {req.status === "pending" && mode === "franchise" && (
                      <div className="flex justify-end gap-1.5">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setEditing(req)}
                        >
                          Edit
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="text-red-600 hover:text-red-700"
                          onClick={() => cancelMutation.mutate(req.ID)}
                          disabled={cancelMutation.isPending}
                        >
                          Cancel
                        </Button>
                      </div>
                    )}
                    {req.status === "pending" && mode === "company" && (
                      <div className="flex justify-end gap-1.5">
                        <Button
                          size="sm"
                          variant="outline"
                          className="gap-1"
                          onClick={() => setInvestigatingId(req.ID)}
                        >
                          <SearchCheck className="h-3.5 w-3.5" />
                          Investigate
                        </Button>
                        <Button size="sm" onClick={() => setReviewing(req)}>
                          Review
                        </Button>
                      </div>
                    )}
                    {req.status !== "pending" && (
                      <span className="text-xs text-muted-foreground">—</span>
                    )}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <div className="flex items-center justify-between text-sm">
        <span className="text-muted-foreground">
          Page {page} of {totalPages}
        </span>
        <div className="flex gap-2">
          <Button
            size="sm"
            variant="outline"
            disabled={page <= 1}
            onClick={() => {
              setPage((p) => Math.max(1, p - 1));
              setSelectedIds([]);
            }}
          >
            Previous
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={page >= totalPages}
            onClick={() => {
              setPage((p) => p + 1);
              setSelectedIds([]);
            }}
          >
            Next
          </Button>
        </div>
      </div>

      <RequestReconciliationDialog
        open={Boolean(editing)}
        onOpenChange={(open) => {
          if (!open) setEditing(null);
        }}
        existingRequest={editing}
      />
      <ReviewReconciliationDialog
        open={Boolean(reviewing)}
        onOpenChange={(open) => {
          if (!open) setReviewing(null);
        }}
        request={reviewing}
      />
      <InvestigateReconciliationDialog
        open={investigatingId !== null}
        onOpenChange={(open) => {
          if (!open) setInvestigatingId(null);
        }}
        requestId={investigatingId}
      />
      <SettleDriftDialog
        open={driftedToSettle.length > 0}
        onOpenChange={(open) => {
          if (!open) setDriftedToSettle([]);
        }}
        requests={driftedToSettle}
        initialAdminNote={settleNote}
      />

      {/* Bulk Approve Dialog */}
      <Dialog
        open={bulkMode === "approve"}
        onOpenChange={(open) => {
          if (!open) setBulkMode(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              Approve {selectedIds.length} reconciliation request
              {selectedIds.length === 1 ? "" : "s"}
            </DialogTitle>
            <DialogDescription>
              Each selected request will be approved with its franchise-requested
              quantity and posted to the inventory ledger independently.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            {selectedDriftCount > 0 && (
              <Alert variant="destructive">
                <AlertTriangle className="h-4 w-4" />
                <AlertTitle>
                  {selectedDriftCount} selected item
                  {selectedDriftCount === 1 ? " has" : "s have"} stock drift
                </AlertTitle>
                <AlertDescription>
                  Leave the checkbox unchecked to approve non-drifted items now
                  and open a drift settlement dialog for the rest, or
                  acknowledge drift to apply requested counts directly.
                </AlertDescription>
              </Alert>
            )}

            {selectedDriftCount > 0 && (
              <div className="flex items-center gap-2">
                <Checkbox
                  id="bulk-ack-drift"
                  checked={acknowledgeDrift}
                  onCheckedChange={(v) => setAcknowledgeDrift(Boolean(v))}
                />
                <Label htmlFor="bulk-ack-drift" className="text-sm font-normal">
                  Acknowledge drift and approve drifted items anyway
                </Label>
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="bulk-approve-note">Admin note (optional)</Label>
              <Textarea
                id="bulk-approve-note"
                rows={2}
                placeholder="Optional note applied to all approved requests..."
                value={bulkNote}
                onChange={(e) => setBulkNote(e.target.value)}
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setBulkMode(null)}
              disabled={bulkApproveMutation.isPending}
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={() => bulkApproveMutation.mutate()}
              disabled={bulkApproveMutation.isPending}
            >
              {bulkApproveMutation.isPending
                ? "Approving..."
                : `Approve ${selectedIds.length}`}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Bulk Reject Dialog */}
      <Dialog
        open={bulkMode === "reject"}
        onOpenChange={(open) => {
          if (!open) setBulkMode(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              Reject {selectedIds.length} reconciliation request
              {selectedIds.length === 1 ? "" : "s"}
            </DialogTitle>
            <DialogDescription>
              Provide a rejection reason that will be attached to all selected
              requests. Inventory will not be modified.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-1.5">
            <Label htmlFor="bulk-reject-note">
              Rejection reason (required)
            </Label>
            <Textarea
              id="bulk-reject-note"
              rows={3}
              placeholder="Explain why these reconciliation requests are rejected..."
              value={bulkNote}
              onChange={(e) => setBulkNote(e.target.value)}
            />
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setBulkMode(null)}
              disabled={bulkRejectMutation.isPending}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={() => bulkRejectMutation.mutate()}
              disabled={!bulkNote.trim() || bulkRejectMutation.isPending}
            >
              {bulkRejectMutation.isPending
                ? "Rejecting..."
                : `Reject ${selectedIds.length}`}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
