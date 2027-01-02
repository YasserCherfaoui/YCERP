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
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { StockReconciliationRequest } from "@/models/data/stock-reconciliation.model";
import { approveReconciliationRequest } from "@/services/stock-reconciliation-service";
import type { StockReconciliationAPIError } from "@/services/stock-reconciliation-service";
import { useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, Loader2 } from "lucide-react";
import { useEffect, useState } from "react";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  requests: StockReconciliationRequest[];
  initialAdminNote?: string;
}

interface DriftRowState {
  request: StockReconciliationRequest;
  liveQty: number;
  approvedQty: string;
  included: boolean;
  error?: string;
}

function calcSuggested(req: StockReconciliationRequest, liveQty: number) {
  const originalDelta = req.requested_quantity - req.quantity_at_submission;
  const raw = liveQty + originalDelta;
  return {
    originalDelta,
    suggested: Math.max(0, raw),
    clamped: raw < 0,
  };
}

export function SettleDriftDialog({
  open,
  onOpenChange,
  requests,
  initialAdminNote = "",
}: Props) {
  const [rows, setRows] = useState<DriftRowState[]>([]);
  const [adminNote, setAdminNote] = useState<string>("");
  const [submitting, setSubmitting] = useState<boolean>(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!open) return;
    setRows(
      requests.map((req) => ({
        request: req,
        liveQty: req.current_quantity,
        approvedQty: String(req.requested_quantity),
        included: true,
      }))
    );
    setAdminNote(initialAdminNote);
  }, [open, requests, initialAdminNote]);

  const updateRow = (
    id: number,
    patch: Partial<Pick<DriftRowState, "approvedQty" | "included" | "error" | "liveQty">>
  ) => {
    setRows((prev) =>
      prev.map((r) => (r.request.ID === id ? { ...r, ...patch } : r))
    );
  };

  const applySuggestedAll = () => {
    setRows((prev) =>
      prev.map((r) => ({
        ...r,
        approvedQty: String(calcSuggested(r.request, r.liveQty).suggested),
      }))
    );
  };

  const applyRequestedAll = () => {
    setRows((prev) =>
      prev.map((r) => ({
        ...r,
        approvedQty: String(r.request.requested_quantity),
      }))
    );
  };

  const includedRows = rows.filter((r) => r.included);
  const hasInvalidIncluded = includedRows.some((r) => {
    const n = Number(r.approvedQty);
    return r.approvedQty.trim() === "" || !Number.isInteger(n) || n < 0;
  });

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ["stock-reconciliation"] });
    queryClient.invalidateQueries({
      queryKey: ["stock-reconciliation-pending-count"],
    });
    queryClient.invalidateQueries({ queryKey: ["inventory-items"] });
  };

  const handleSubmit = async () => {
    if (includedRows.length === 0 || hasInvalidIncluded) return;
    setSubmitting(true);
    try {
      const note = adminNote.trim() || undefined;
      const results = await Promise.allSettled(
        includedRows.map((row) =>
          approveReconciliationRequest(row.request.ID, {
            approved_quantity: Number(row.approvedQty),
            admin_note: note,
            acknowledge_drift: true,
          })
        )
      );

      const succeededIds = new Set<number>();
      const failureMap = new Map<
        number,
        { error: string; liveQty?: number }
      >();

      results.forEach((res, idx) => {
        const row = includedRows[idx];
        if (res.status === "fulfilled") {
          succeededIds.add(row.request.ID);
        } else {
          const err = res.reason as StockReconciliationAPIError | Error;
          const driftQty =
            err && typeof err === "object" && "driftData" in err
              ? err.driftData?.current_quantity
              : undefined;
          failureMap.set(row.request.ID, {
            error: err.message || "Failed to approve",
            liveQty: driftQty,
          });
        }
      });

      invalidateAll();

      if (failureMap.size === 0) {
        toast({
          title: `Settled ${succeededIds.size} drifted request${succeededIds.size === 1 ? "" : "s"}`,
          description: "Stock updated and recorded in the inventory ledger.",
        });
        onOpenChange(false);
      } else {
        toast({
          title: `Approved ${succeededIds.size}, failed ${failureMap.size}`,
          description: "Review the remaining item(s) below.",
          variant: "destructive",
        });
        setRows((prev) =>
          prev
            .filter((r) => !succeededIds.has(r.request.ID))
            .map((r) => {
              const f = failureMap.get(r.request.ID);
              if (!f) return r;
              return {
                ...r,
                error: f.error,
                liveQty: f.liveQty ?? r.liveQty,
              };
            })
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !submitting && onOpenChange(v)}>
      <DialogContent className="flex max-h-[90vh] max-w-[95vw] flex-col gap-0 overflow-hidden p-0 sm:max-w-3xl">
        <DialogHeader className="shrink-0 border-b px-6 py-4">
          <DialogTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-amber-600" />
            Settle {rows.length} drifted reconciliation request
            {rows.length === 1 ? "" : "s"}
          </DialogTitle>
          <DialogDescription>
            Live stock changed after the franchise submitted these counts.
            Choose the final approved quantity for each item before posting to
            the ledger.
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 space-y-4 overflow-y-auto px-6 py-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs text-muted-foreground">
              {includedRows.length} of {rows.length} selected to approve
            </span>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="h-7 text-xs"
                onClick={applySuggestedAll}
                disabled={submitting}
              >
                Use Suggested for all
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="h-7 text-xs"
                onClick={applyRequestedAll}
                disabled={submitting}
              >
                Use Requested for all
              </Button>
            </div>
          </div>

          <div className="space-y-3">
            {rows.map((row) => {
              const req = row.request;
              const parsed = Number(row.approvedQty);
              const isValid =
                row.approvedQty.trim() !== "" &&
                Number.isInteger(parsed) &&
                parsed >= 0;
              const delta = isValid ? parsed - row.liveQty : null;
              const { originalDelta, suggested, clamped } = calcSuggested(
                req,
                row.liveQty
              );

              return (
                <div
                  key={req.ID}
                  className={`space-y-3 rounded-md border p-3 ${
                    row.included ? "" : "opacity-60"
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <Checkbox
                      className="mt-1"
                      checked={row.included}
                      onCheckedChange={(v) =>
                        updateRow(req.ID, { included: Boolean(v) })
                      }
                      disabled={submitting}
                      aria-label={`Include request #${req.ID}`}
                    />
                    <div className="min-w-0 flex-1 space-y-2">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <div>
                          <span className="font-mono text-xs text-muted-foreground">
                            #{req.ID}
                          </span>{" "}
                          <span className="font-medium">
                            {req.product?.name ?? "Product"}
                          </span>
                          <span className="ml-2 text-xs text-muted-foreground">
                            {[
                              req.franchise?.name,
                              req.product_variant?.color,
                              req.product_variant?.size,
                              req.product_variant?.qr_code,
                            ]
                              .filter(Boolean)
                              .join(" · ")}
                          </span>
                        </div>
                        <div className="flex gap-3 text-xs tabular-nums">
                          <span>
                            Submit:{" "}
                            <strong>{req.quantity_at_submission}</strong>
                          </span>
                          <span>
                            Live: <strong>{row.liveQty}</strong>
                          </span>
                          <span>
                            Req: <strong>{req.requested_quantity}</strong>
                          </span>
                        </div>
                      </div>

                      {row.error && (
                        <Alert variant="destructive" className="py-2">
                          <AlertTitle className="text-xs">Error</AlertTitle>
                          <AlertDescription className="text-xs">
                            {row.error}
                          </AlertDescription>
                        </Alert>
                      )}

                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Button
                            type="button"
                            size="sm"
                            variant={
                              isValid && parsed === suggested
                                ? "default"
                                : "outline"
                            }
                            className="h-7 text-xs"
                            disabled={submitting}
                            onClick={() =>
                              updateRow(req.ID, {
                                approvedQty: String(suggested),
                              })
                            }
                          >
                            Suggested: {suggested}{" "}
                            <span className="ml-1 opacity-75">
                              ({row.liveQty}{" "}
                              {originalDelta >= 0 ? "+" : ""}
                              {originalDelta}
                              {clamped ? ", min 0" : ""})
                            </span>
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant={
                              isValid && parsed === req.requested_quantity
                                ? "default"
                                : "outline"
                            }
                            className="h-7 text-xs"
                            disabled={submitting}
                            onClick={() =>
                              updateRow(req.ID, {
                                approvedQty: String(req.requested_quantity),
                              })
                            }
                          >
                            Requested: {req.requested_quantity}
                          </Button>
                        </div>

                        <div className="flex items-center gap-2">
                          <Label
                            htmlFor={`drift-qty-${req.ID}`}
                            className="text-xs text-muted-foreground"
                          >
                            Approved
                          </Label>
                          <Input
                            id={`drift-qty-${req.ID}`}
                            type="number"
                            min={0}
                            step={1}
                            className="h-8 w-20 text-right tabular-nums"
                            value={row.approvedQty}
                            disabled={submitting}
                            onChange={(e) =>
                              updateRow(req.ID, {
                                approvedQty: e.target.value,
                              })
                            }
                          />
                          <span
                            className={`w-12 text-right text-xs font-semibold tabular-nums ${
                              delta === null
                                ? "text-muted-foreground"
                                : delta > 0
                                  ? "text-emerald-600"
                                  : delta < 0
                                    ? "text-red-600"
                                    : "text-muted-foreground"
                            }`}
                          >
                            {delta === null
                              ? "—"
                              : delta > 0
                                ? `+${delta}`
                                : delta}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="settle-drift-note">Admin note (optional)</Label>
            <Textarea
              id="settle-drift-note"
              rows={2}
              placeholder="Optional note applied to settled requests..."
              value={adminNote}
              disabled={submitting}
              onChange={(e) => setAdminNote(e.target.value)}
            />
          </div>
        </div>

        <DialogFooter className="shrink-0 border-t px-6 py-3">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={submitting}
          >
            Skip remaining
          </Button>
          <Button
            type="button"
            onClick={handleSubmit}
            disabled={
              submitting || includedRows.length === 0 || hasInvalidIncluded
            }
          >
            {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {submitting
              ? "Approving..."
              : `Acknowledge drift & approve ${includedRows.length}`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
