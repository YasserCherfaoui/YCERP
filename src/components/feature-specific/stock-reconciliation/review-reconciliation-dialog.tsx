import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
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
import {
  approveReconciliationRequest,
  rejectReconciliationRequest,
  StockReconciliationAPIError,
} from "@/services/stock-reconciliation-service";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle } from "lucide-react";
import { useEffect, useState } from "react";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  request: StockReconciliationRequest | null;
}

export function ReviewReconciliationDialog({
  open,
  onOpenChange,
  request,
}: Props) {
  const [approvedQty, setApprovedQty] = useState<string>("");
  const [adminNote, setAdminNote] = useState<string>("");
  const [liveQty, setLiveQty] = useState<number>(0);
  const [hasDrift, setHasDrift] = useState<boolean>(false);
  const [mode, setMode] = useState<"approve" | "reject">("approve");
  const { toast } = useToast();
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!open || !request) return;
    setApprovedQty(String(request.requested_quantity));
    setAdminNote("");
    setLiveQty(request.current_quantity);
    setHasDrift(request.has_drift);
    setMode("approve");
  }, [open, request]);

  const parsedApprovedQty = Number(approvedQty);
  const isValidApprovedQty =
    approvedQty.trim() !== "" &&
    Number.isInteger(parsedApprovedQty) &&
    parsedApprovedQty >= 0;
  const resultingDelta = isValidApprovedQty ? parsedApprovedQty - liveQty : null;

  const originalDelta = request
    ? request.requested_quantity - request.quantity_at_submission
    : 0;
  const suggestedApprovedQty = Math.max(0, liveQty + originalDelta);
  const isSuggestedClamped = liveQty + originalDelta < 0;

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["stock-reconciliation"] });
    queryClient.invalidateQueries({
      queryKey: ["stock-reconciliation-pending-count"],
    });
    queryClient.invalidateQueries({ queryKey: ["inventory-items"] });
  };

  const approveMutation = useMutation({
    mutationFn: () => {
      if (!request) throw new Error("Missing request");
      return approveReconciliationRequest(request.ID, {
        approved_quantity: parsedApprovedQty,
        admin_note: adminNote.trim() || undefined,
        acknowledge_drift: hasDrift,
      });
    },
    onSuccess: () => {
      toast({
        title: "Request approved",
        description:
          resultingDelta === 0
            ? "Request approved with no quantity change."
            : "Stock updated and recorded in the inventory ledger.",
      });
      invalidate();
      onOpenChange(false);
    },
    onError: (err: StockReconciliationAPIError) => {
      if (err.driftData) {
        setLiveQty(err.driftData.current_quantity);
        setHasDrift(true);
        toast({
          title: "Quantity changed since submission",
          description:
            "Review the updated live quantity and confirm the approved value.",
          variant: "destructive",
        });
        return;
      }
      toast({
        title: "Approval failed",
        description: err.message,
        variant: "destructive",
      });
    },
  });

  const rejectMutation = useMutation({
    mutationFn: () => {
      if (!request) throw new Error("Missing request");
      return rejectReconciliationRequest(request.ID, {
        admin_note: adminNote.trim(),
      });
    },
    onSuccess: () => {
      toast({
        title: "Request rejected",
        description: "Inventory was not modified.",
      });
      invalidate();
      onOpenChange(false);
    },
    onError: (err: StockReconciliationAPIError) => {
      toast({
        title: "Rejection failed",
        description: err.message,
        variant: "destructive",
      });
    },
  });

  if (!request) return null;

  const isBusy = approveMutation.isPending || rejectMutation.isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Review reconciliation request #{request.ID}</DialogTitle>
          <DialogDescription>
            {request.franchise?.name ?? "Franchise"} —{" "}
            {request.product?.name ?? "Product"}{" "}
            {request.product_variant?.color ?? ""}{" "}
            {request.product_variant?.size ?? ""}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {hasDrift && (
            <Alert variant="destructive">
              <AlertTriangle className="h-4 w-4" />
              <AlertTitle>Stock changed since submission</AlertTitle>
              <AlertDescription>
                System quantity was {request.quantity_at_submission} when the
                franchise counted {request.requested_quantity}, and is now{" "}
                <strong>{liveQty}</strong>. Verify the final approved quantity
                before approving.
              </AlertDescription>
            </Alert>
          )}

          <div className="grid grid-cols-3 gap-3 rounded-md border bg-muted/40 p-3 text-sm">
            <div>
              <p className="text-xs text-muted-foreground">At submission</p>
              <p className="text-lg font-semibold">
                {request.quantity_at_submission}
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Live qty now</p>
              <p className="text-lg font-semibold">{liveQty}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Requested qty</p>
              <p className="text-lg font-semibold">
                {request.requested_quantity}
              </p>
            </div>
          </div>

          <div className="rounded-md border p-3 text-sm">
            <p className="text-xs font-medium text-muted-foreground">
              Franchise note
              {request.submitted_by_franchise_administrator?.full_name
                ? ` (${request.submitted_by_franchise_administrator.full_name})`
                : ""}
            </p>
            <p className="mt-1 whitespace-pre-wrap">{request.franchise_note}</p>
          </div>

          <div className="flex gap-2">
            <Button
              type="button"
              size="sm"
              variant={mode === "approve" ? "default" : "outline"}
              onClick={() => setMode("approve")}
            >
              Approve
            </Button>
            <Button
              type="button"
              size="sm"
              variant={mode === "reject" ? "destructive" : "outline"}
              onClick={() => setMode("reject")}
            >
              Reject
            </Button>
          </div>

          {mode === "approve" ? (
            <div className="space-y-3">
              {hasDrift && (
                <div className="flex flex-wrap items-center gap-2 rounded-md border border-dashed bg-muted/30 px-3 py-2 text-xs">
                  <span className="text-muted-foreground">Quick set:</span>
                  <Button
                    type="button"
                    size="sm"
                    variant={
                      isValidApprovedQty && parsedApprovedQty === suggestedApprovedQty
                        ? "default"
                        : "outline"
                    }
                    className="h-7 text-xs"
                    onClick={() => setApprovedQty(String(suggestedApprovedQty))}
                  >
                    Suggested: {suggestedApprovedQty}{" "}
                    <span className="ml-1 opacity-75">
                      ({liveQty} {originalDelta >= 0 ? "+" : ""}
                      {originalDelta}
                      {isSuggestedClamped ? ", min 0" : ""})
                    </span>
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant={
                      isValidApprovedQty &&
                      parsedApprovedQty === request.requested_quantity
                        ? "default"
                        : "outline"
                    }
                    className="h-7 text-xs"
                    onClick={() =>
                      setApprovedQty(String(request.requested_quantity))
                    }
                  >
                    Requested: {request.requested_quantity}
                  </Button>
                </div>
              )}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="approved-qty">Approved quantity</Label>
                  <Input
                    id="approved-qty"
                    type="number"
                    min={0}
                    step={1}
                    value={approvedQty}
                    onChange={(e) => setApprovedQty(e.target.value)}
                  />
                </div>
                <div className="flex flex-col justify-end rounded-md border bg-muted/40 px-3 py-2 text-sm">
                  <span className="text-xs text-muted-foreground">
                    Ledger delta
                  </span>
                  <span
                    className={
                      resultingDelta === null
                        ? "font-semibold"
                        : resultingDelta > 0
                          ? "font-semibold text-emerald-600"
                          : resultingDelta < 0
                            ? "font-semibold text-red-600"
                            : "font-semibold text-muted-foreground"
                    }
                  >
                    {resultingDelta === null
                      ? "—"
                      : resultingDelta > 0
                        ? `+${resultingDelta}`
                        : resultingDelta}
                  </span>
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="admin-note-approve">
                  Admin note (optional)
                </Label>
                <Textarea
                  id="admin-note-approve"
                  rows={2}
                  placeholder="Optional note recorded with the approval..."
                  value={adminNote}
                  onChange={(e) => setAdminNote(e.target.value)}
                />
              </div>
            </div>
          ) : (
            <div className="space-y-1.5">
              <Label htmlFor="admin-note-reject">
                Rejection reason (required)
              </Label>
              <Textarea
                id="admin-note-reject"
                rows={3}
                placeholder="Explain why this reconciliation request is rejected..."
                value={adminNote}
                onChange={(e) => setAdminNote(e.target.value)}
              />
            </div>
          )}
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isBusy}
          >
            Close
          </Button>
          {mode === "approve" ? (
            <Button
              type="button"
              onClick={() => approveMutation.mutate()}
              disabled={!isValidApprovedQty || isBusy}
            >
              {approveMutation.isPending
                ? "Approving..."
                : hasDrift
                  ? "Acknowledge drift & approve"
                  : "Approve request"}
            </Button>
          ) : (
            <Button
              type="button"
              variant="destructive"
              onClick={() => rejectMutation.mutate()}
              disabled={!adminNote.trim() || isBusy}
            >
              {rejectMutation.isPending ? "Rejecting..." : "Reject request"}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
