import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { BillItemModel } from "@/models/data/bill.model";
import {
  approveBillIssue,
  getPendingBillIssues,
  rejectBillIssue,
} from "@/services/bill-service";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, CheckCircle2, XCircle } from "lucide-react";
import { useState } from "react";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

function itemLabel(item: BillItemModel) {
  const pv = item.product_variant;
  if (pv?.product?.name) {
    return [pv.product.name, pv.color, pv.size]
      .filter((p) => p !== undefined && p !== null && p !== "")
      .join(" — ");
  }
  return pv?.qr_code ?? `Variant #${item.product_variant_id}`;
}

function ItemGroup({
  title,
  items,
  tone,
}: {
  title: string;
  items?: BillItemModel[];
  tone: string;
}) {
  const list = items ?? [];
  return (
    <div className="rounded-md border p-2.5">
      <div className={`text-xs font-semibold mb-1.5 ${tone}`}>
        {title} ({list.length})
      </div>
      {list.length === 0 ? (
        <p className="text-xs text-muted-foreground">None</p>
      ) : (
        <ul className="space-y-1 text-xs">
          {list.map((it, idx) => (
            <li
              key={`${it.product_variant_id}-${idx}`}
              className="flex justify-between gap-2"
            >
              <span className="truncate">{itemLabel(it)}</span>
              <span className="shrink-0 font-medium">x{it.quantity}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function PendingBillIssuesDialog({ open, onOpenChange }: Props) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [notes, setNotes] = useState<Record<number, string>>({});

  const { data, isLoading } = useQuery({
    queryKey: ["pending-bill-issues"],
    queryFn: getPendingBillIssues,
    enabled: open,
  });

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ["pending-bill-issues"] });
    queryClient.invalidateQueries({ queryKey: ["bill-issue-lock-status"] });
    queryClient.invalidateQueries({ queryKey: ["franchise-entry-bills"] });
    queryClient.invalidateQueries({ queryKey: ["franchise-exit-bills"] });
    queryClient.invalidateQueries({ queryKey: ["inventory"] });
  };

  const approveMutation = useMutation({
    mutationFn: ({ id, note }: { id: number; note: string }) =>
      approveBillIssue(id, note),
    onSuccess: () => {
      toast({
        title: "Bill Issue Approved",
        description: "Confirmed items credited and franchise unlocked.",
      });
      invalidateAll();
    },
    onError: (err: Error) => {
      toast({
        title: "Failed to approve bill issue",
        description: err.message,
        variant: "destructive",
      });
    },
  });

  const rejectMutation = useMutation({
    mutationFn: ({ id, note }: { id: number; note: string }) =>
      rejectBillIssue(id, note),
    onSuccess: () => {
      toast({
        title: "Bill Issue Rejected",
        description:
          "Pending entry bill removed and franchise unlocked to resubmit.",
      });
      invalidateAll();
    },
    onError: (err: Error) => {
      toast({
        title: "Failed to reject bill issue",
        description: err.message,
        variant: "destructive",
      });
    },
  });

  const issues = data?.data ?? [];
  const busy = approveMutation.isPending || rejectMutation.isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[95vw] sm:max-w-4xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-amber-500" />
            Pending Bill Issues ({issues.length})
          </DialogTitle>
          <DialogDescription>
            Review discrepancies submitted by franchises. Affected franchises
            stay paused until you approve or reject each issue.
          </DialogDescription>
        </DialogHeader>

        <ScrollArea className="max-h-[65vh] pr-3">
          {isLoading ? (
            <p className="text-sm text-muted-foreground py-6 text-center">
              Loading pending bill issues...
            </p>
          ) : issues.length === 0 ? (
            <p className="text-sm text-muted-foreground py-6 text-center">
              No pending bill issues.
            </p>
          ) : (
            <div className="space-y-4">
              {issues.map((issue) => (
                <div
                  key={issue.ID}
                  className="rounded-lg border p-4 space-y-3 bg-card"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-sm font-semibold">
                      {issue.entry_bill?.franchise?.name ??
                        `Franchise #${issue.entry_bill?.franchise_id ?? "?"}`}{" "}
                      · EXB-{issue.entry_bill?.exit_bill_id ?? "?"} · ENB-
                      {issue.entry_bill_id}
                    </div>
                    <span className="text-xs text-muted-foreground">
                      {new Date(issue.CreatedAt).toLocaleString()}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-2">
                    <ItemGroup
                      title="Confirmed"
                      items={issue.entry_bill?.confirmed_bill_items}
                      tone="text-emerald-600"
                    />
                    <ItemGroup
                      title="Missing"
                      items={issue.missing_items}
                      tone="text-red-600"
                    />
                    <ItemGroup
                      title="Broken"
                      items={issue.broken_items}
                      tone="text-amber-600"
                    />
                    <ItemGroup
                      title="Extra"
                      items={issue.extra_items}
                      tone="text-blue-600"
                    />
                  </div>

                  <Textarea
                    placeholder="Optional admin note..."
                    value={notes[issue.ID] ?? ""}
                    onChange={(e) =>
                      setNotes((prev) => ({
                        ...prev,
                        [issue.ID]: e.target.value,
                      }))
                    }
                    className="min-h-[60px]"
                  />

                  <div className="flex justify-end gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      disabled={busy}
                      onClick={() =>
                        rejectMutation.mutate({
                          id: issue.ID,
                          note: notes[issue.ID] ?? "",
                        })
                      }
                    >
                      <XCircle className="h-4 w-4 mr-1.5 text-red-600" />
                      Reject & Unlock
                    </Button>
                    <Button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        approveMutation.mutate({
                          id: issue.ID,
                          note: notes[issue.ID] ?? "",
                        })
                      }
                    >
                      <CheckCircle2 className="h-4 w-4 mr-1.5" />
                      Approve & Credit Stock
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}
