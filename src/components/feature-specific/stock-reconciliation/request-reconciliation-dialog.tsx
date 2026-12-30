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
import { InventoryItem } from "@/models/data/inventory.model";
import { StockReconciliationRequest } from "@/models/data/stock-reconciliation.model";
import {
  createFranchiseReconciliationRequest,
  StockReconciliationAPIError,
  updateFranchiseReconciliationRequest,
} from "@/services/stock-reconciliation-service";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Provided when creating a new request from an inventory row. */
  inventoryItem?: InventoryItem | null;
  /** Provided when editing an existing pending request. */
  existingRequest?: StockReconciliationRequest | null;
}

export function RequestReconciliationDialog({
  open,
  onOpenChange,
  inventoryItem,
  existingRequest,
}: Props) {
  const isEdit = Boolean(existingRequest);
  const systemQty = existingRequest
    ? existingRequest.current_quantity
    : inventoryItem?.quantity ?? 0;
  const itemLabel = existingRequest
    ? `${existingRequest.product?.name ?? "Product"} ${existingRequest.product_variant?.color ?? ""} ${existingRequest.product_variant?.size ?? ""}`.trim()
    : `${inventoryItem?.product?.name ?? inventoryItem?.name ?? "Item"} ${inventoryItem?.product_variant?.color ?? ""} ${inventoryItem?.product_variant?.size ?? ""}`.trim();

  const [requestedQty, setRequestedQty] = useState<string>(String(systemQty));
  const [note, setNote] = useState<string>("");
  const { toast } = useToast();
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!open) return;
    if (existingRequest) {
      setRequestedQty(String(existingRequest.requested_quantity));
      setNote(existingRequest.franchise_note);
    } else if (inventoryItem) {
      setRequestedQty(String(inventoryItem.quantity));
      setNote("");
    }
  }, [open, existingRequest, inventoryItem]);

  const parsedQty = Number(requestedQty);
  const isValidQty =
    requestedQty.trim() !== "" &&
    Number.isInteger(parsedQty) &&
    parsedQty >= 0;
  const delta = isValidQty ? parsedQty - systemQty : null;

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["stock-reconciliation"] });
    queryClient.invalidateQueries({
      queryKey: ["stock-reconciliation-pending-count"],
    });
  };

  const mutation = useMutation({
    mutationFn: async () => {
      if (isEdit && existingRequest) {
        return updateFranchiseReconciliationRequest(existingRequest.ID, {
          requested_quantity: parsedQty,
          franchise_note: note.trim(),
        });
      }
      if (!inventoryItem) {
        throw new Error("Missing inventory item");
      }
      return createFranchiseReconciliationRequest({
        inventory_item_id: inventoryItem.ID,
        requested_quantity: parsedQty,
        franchise_note: note.trim(),
      });
    },
    onSuccess: () => {
      toast({
        title: isEdit ? "Request updated" : "Reconciliation request submitted",
        description: isEdit
          ? "Your pending stock reconciliation request has been updated."
          : "Stock will remain unchanged until a company admin approves this request.",
      });
      invalidate();
      onOpenChange(false);
    },
    onError: (err: StockReconciliationAPIError) => {
      toast({
        title: "Could not submit request",
        description: err.message,
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValidQty) return;
    mutation.mutate();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {isEdit
              ? "Edit reconciliation request"
              : "Request stock reconciliation"}
          </DialogTitle>
          <DialogDescription>
            {itemLabel}. Submitted counts are not applied to the ledger until a
            company admin approves them.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3 rounded-md border bg-muted/40 p-3 text-sm">
            <div>
              <p className="text-xs text-muted-foreground">Current system qty</p>
              <p className="text-lg font-semibold">{systemQty}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Expected change</p>
              <p
                className={
                  delta === null
                    ? "text-lg font-semibold text-muted-foreground"
                    : delta > 0
                      ? "text-lg font-semibold text-emerald-600"
                      : delta < 0
                        ? "text-lg font-semibold text-red-600"
                        : "text-lg font-semibold text-muted-foreground"
                }
              >
                {delta === null ? "—" : delta > 0 ? `+${delta}` : delta}
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="reconcile-qty">Counted quantity</Label>
            <Input
              id="reconcile-qty"
              type="number"
              min={0}
              step={1}
              value={requestedQty}
              onChange={(e) => setRequestedQty(e.target.value)}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="reconcile-note">Reason / note (optional)</Label>
            <Textarea
              id="reconcile-note"
              rows={3}
              placeholder="Explain why the physical count differs from the system quantity..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={mutation.isPending}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={!isValidQty || mutation.isPending}
            >
              {mutation.isPending
                ? "Saving..."
                : isEdit
                  ? "Save changes"
                  : "Submit request"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
