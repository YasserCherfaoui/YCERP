import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import {
  BillIssueExtraResolution,
  BillIssueMissingResolution,
  BillItemModel,
} from "@/models/data/bill.model";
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
  const [missingResolutions, setMissingResolutions] = useState<
    Record<number, BillIssueMissingResolution>
  >({});
  const [extraResolutions, setExtraResolutions] = useState<
    Record<number, BillIssueExtraResolution>
  >({});
  const [recordBrokenMap, setRecordBrokenMap] = useState<
    Record<number, boolean>
  >({});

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
    queryClient.invalidateQueries({ queryKey: ["inventory-items"] });
  };

  const approveMutation = useMutation({
    mutationFn: ({
      id,
      note,
      missing_resolution,
      extra_resolution,
      record_broken_items,
    }: {
      id: number;
      note: string;
      missing_resolution: BillIssueMissingResolution;
      extra_resolution: BillIssueExtraResolution;
      record_broken_items: boolean;
    }) =>
      approveBillIssue(id, {
        admin_note: note,
        missing_resolution,
        extra_resolution,
        record_broken_items,
      }),
    onSuccess: () => {
      toast({
        title: "Bill Issue Approved",
        description:
          "Inventory adjustments applied and franchise unlocked.",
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
      <DialogContent className="flex max-h-[90vh] max-w-[95vw] flex-col gap-0 overflow-hidden p-0 sm:max-w-4xl">
        <DialogHeader className="shrink-0 border-b px-6 py-4">
          <DialogTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-amber-500" />
            Pending Bill Issues ({issues.length})
          </DialogTitle>
          <DialogDescription>
            Review discrepancies submitted by franchises and choose how missing,
            extra, and broken items should affect inventory.
          </DialogDescription>
        </DialogHeader>

        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-4">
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
              {issues.map((issue) => {
                const hasMissing = (issue.missing_items?.length ?? 0) > 0;
                const hasBroken = (issue.broken_items?.length ?? 0) > 0;
                const hasExtra = (issue.extra_items?.length ?? 0) > 0;
                const missingRes =
                  missingResolutions[issue.ID] ?? "leave_deducted";
                const extraRes = extraResolutions[issue.ID] ?? "ignore";
                const recordBroken = recordBrokenMap[issue.ID] ?? true;

                return (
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

                    {(hasMissing || hasExtra || hasBroken) && (
                      <div className="grid grid-cols-1 gap-3 rounded-md border bg-muted/30 p-3 md:grid-cols-2">
                        {hasMissing && (
                          <div className="space-y-1.5">
                            <Label className="text-xs font-medium text-red-700 dark:text-red-400">
                              Missing items action
                            </Label>
                            <Select
                              value={missingRes}
                              onValueChange={(v) =>
                                setMissingResolutions((prev) => ({
                                  ...prev,
                                  [issue.ID]: v as BillIssueMissingResolution,
                                }))
                              }
                            >
                              <SelectTrigger className="h-9 text-xs">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="leave_deducted">
                                  Leave deducted (lost in transit)
                                </SelectItem>
                                <SelectItem value="restore_company">
                                  Restore to company warehouse (+qty)
                                </SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                        )}

                        {hasExtra && (
                          <div className="space-y-1.5">
                            <Label className="text-xs font-medium text-blue-700 dark:text-blue-400">
                              Extra items action
                            </Label>
                            <Select
                              value={extraRes}
                              onValueChange={(v) =>
                                setExtraResolutions((prev) => ({
                                  ...prev,
                                  [issue.ID]: v as BillIssueExtraResolution,
                                }))
                              }
                            >
                              <SelectTrigger className="h-9 text-xs">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="ignore">
                                  Do not credit / to be returned
                                </SelectItem>
                                <SelectItem value="keep_franchise_only">
                                  Keep at franchise (+qty franchise only)
                                </SelectItem>
                                <SelectItem value="keep_and_deduct_company">
                                  Keep at franchise (+qty franchise, -qty company)
                                </SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                        )}

                        {hasBroken && (
                          <div className="flex items-center gap-2 md:col-span-2">
                            <Checkbox
                              id={`record-broken-${issue.ID}`}
                              checked={recordBroken}
                              onCheckedChange={(v) =>
                                setRecordBrokenMap((prev) => ({
                                  ...prev,
                                  [issue.ID]: Boolean(v),
                                }))
                              }
                            />
                            <Label
                              htmlFor={`record-broken-${issue.ID}`}
                              className="text-xs font-normal"
                            >
                              Add broken items to franchise{" "}
                              <span className="font-mono">broken_count</span>{" "}
                              (does not add to sellable quantity)
                            </Label>
                          </div>
                        )}
                      </div>
                    )}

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
                            missing_resolution: missingRes,
                            extra_resolution: extraRes,
                            record_broken_items: recordBroken,
                          })
                        }
                      >
                        <CheckCircle2 className="h-4 w-4 mr-1.5" />
                        Approve & Apply Stock
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
