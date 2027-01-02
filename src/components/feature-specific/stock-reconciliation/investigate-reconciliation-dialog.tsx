import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { investigateReconciliationRequest } from "@/services/stock-reconciliation-service";
import { useQuery } from "@tanstack/react-query";
import {
  AlertTriangle,
  ArrowLeftRight,
  CheckCircle2,
  Loader2,
  ReceiptText,
  SearchCheck,
} from "lucide-react";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  requestId: number | null;
}

const SEVERITY_STYLE: Record<string, string> = {
  high: "border-red-500/50 bg-red-500/10 text-red-700 dark:text-red-300",
  warning:
    "border-amber-500/50 bg-amber-500/10 text-amber-700 dark:text-amber-300",
  info: "border-sky-500/50 bg-sky-500/10 text-sky-700 dark:text-sky-300",
};

export function InvestigateReconciliationDialog({
  open,
  onOpenChange,
  requestId,
}: Props) {
  const query = useQuery({
    queryKey: ["stock-reconciliation-investigate", requestId],
    queryFn: () => investigateReconciliationRequest(requestId!),
    enabled: Boolean(open && requestId),
  });

  const data = query.data?.data;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[90vh] max-w-[95vw] flex-col gap-0 overflow-hidden p-0 sm:max-w-3xl">
        <DialogHeader className="shrink-0 border-b px-6 py-4">
          <DialogTitle className="flex items-center gap-2">
            <SearchCheck className="h-5 w-5 text-sky-600" />
            Forensic Investigation{" "}
            {requestId != null ? `— Request #${requestId}` : ""}
          </DialogTitle>
          <DialogDescription>
            {data
              ? `${data.franchise_name} · ${data.product_name} (${data.qr_code})`
              : "Checking prior manual edits, swap pairs, exit/entry bills, and ledger health..."}
          </DialogDescription>
        </DialogHeader>

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-6 py-4">
          {query.isLoading ? (
            <div className="flex items-center justify-center gap-2 py-12 text-sm text-muted-foreground">
              <Loader2 className="h-5 w-5 animate-spin" />
              Running investigation...
            </div>
          ) : query.isError ? (
            <Alert variant="destructive">
              <AlertTriangle className="h-4 w-4" />
              <AlertTitle>Investigation failed</AlertTitle>
              <AlertDescription>
                {(query.error as Error)?.message || "Could not analyze request."}
              </AlertDescription>
            </Alert>
          ) : !data ? null : (
            <>
              {/* Numbers Strip */}
              <div className="grid grid-cols-2 gap-2.5 rounded-md border bg-muted/30 p-3 text-sm sm:grid-cols-5">
                <div>
                  <p className="text-[11px] text-muted-foreground">At submit</p>
                  <p className="text-base font-semibold tabular-nums">
                    {data.quantity_at_submission}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-muted-foreground">Live qty</p>
                  <p className="text-base font-semibold tabular-nums">
                    {data.live_quantity}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-muted-foreground">Requested</p>
                  <p className="text-base font-semibold tabular-nums">
                    {data.requested_quantity}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-muted-foreground">Delta</p>
                  <p
                    className={`text-base font-semibold tabular-nums ${
                      data.delta > 0
                        ? "text-emerald-600"
                        : data.delta < 0
                          ? "text-red-600"
                          : ""
                    }`}
                  >
                    {data.delta > 0 ? `+${data.delta}` : data.delta}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-muted-foreground">Ledger sum</p>
                  <p className="text-base font-semibold tabular-nums">
                    {data.ledger_sum}
                  </p>
                </div>
              </div>

              {/* Recommendation */}
              <Alert>
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                <AlertTitle>Recommendation</AlertTitle>
                <AlertDescription>{data.recommendation}</AlertDescription>
              </Alert>

              {/* Findings */}
              <div className="space-y-2">
                <h4 className="text-sm font-semibold">
                  Findings ({data.findings.length})
                </h4>
                {data.findings.length === 0 ? (
                  <p className="rounded-md border p-3 text-sm text-muted-foreground">
                    No prior manual edits, swap pairs, bill mismatches, or
                    ledger quirks detected.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {data.findings.map((f, idx) => (
                      <div
                        key={`${f.kind}-${idx}`}
                        className={`rounded-md border p-3 text-sm ${SEVERITY_STYLE[f.severity] ?? SEVERITY_STYLE.info}`}
                      >
                        <div className="font-semibold">{f.title}</div>
                        <p className="mt-0.5 text-xs opacity-90">{f.detail}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Swap Candidates */}
              {data.swap_candidates.length > 0 && (
                <div className="space-y-2">
                  <h4 className="flex items-center gap-1.5 text-sm font-semibold">
                    <ArrowLeftRight className="h-4 w-4 text-sky-600" />
                    Opposite-Sign Swap Candidates ({data.swap_candidates.length})
                  </h4>
                  <div className="rounded-md border">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Req #</TableHead>
                          <TableHead>Variant</TableHead>
                          <TableHead className="text-right">Sys → Req</TableHead>
                          <TableHead className="text-right">Delta</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {data.swap_candidates.map((sc) => (
                          <TableRow key={sc.request_id}>
                            <TableCell className="font-mono text-xs">
                              #{sc.request_id}
                            </TableCell>
                            <TableCell className="text-xs">
                              {[sc.color, sc.size, sc.qr_code]
                                .filter(Boolean)
                                .join(" · ")}
                            </TableCell>
                            <TableCell className="text-right text-xs tabular-nums">
                              {sc.quantity_at_submission} → {sc.requested_quantity}
                            </TableCell>
                            <TableCell className="text-right text-xs font-semibold tabular-nums">
                              <Badge
                                variant={
                                  sc.delta === -data.delta
                                    ? "default"
                                    : "outline"
                                }
                              >
                                {sc.delta > 0 ? `+${sc.delta}` : sc.delta}
                                {sc.delta === -data.delta ? " (exact)" : ""}
                              </Badge>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </div>
              )}

              {/* Prior Manual Edits */}
              {data.prior_manual_edits.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-sm font-semibold">
                    Prior Manual Edits ({data.prior_manual_edits.length})
                  </h4>
                  <div className="rounded-md border">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Date</TableHead>
                          <TableHead>Log #</TableHead>
                          <TableHead className="text-right">Change</TableHead>
                          <TableHead>Comment</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {data.prior_manual_edits.map((me) => (
                          <TableRow key={me.log_id}>
                            <TableCell className="whitespace-nowrap text-xs">
                              {new Date(me.created_at).toLocaleDateString()}
                            </TableCell>
                            <TableCell className="font-mono text-xs">
                              #{me.log_id}
                            </TableCell>
                            <TableCell className="text-right text-xs tabular-nums">
                              {me.quantity_before} → {me.quantity_after}{" "}
                              <span
                                className={
                                  me.matches_opposite
                                    ? "ml-1 font-bold text-amber-600"
                                    : ""
                                }
                              >
                                ({me.quantity_change > 0 ? "+" : ""}
                                {me.quantity_change})
                              </span>
                            </TableCell>
                            <TableCell className="text-xs">
                              {me.comment || "—"}
                              {me.matches_opposite && (
                                <Badge
                                  variant="outline"
                                  className="ml-2 border-amber-500/50 text-[10px] text-amber-700 dark:text-amber-300"
                                >
                                  Mirror
                                </Badge>
                              )}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </div>
              )}

              {/* Recent Exit/Entry Bill Checks */}
              {data.bill_checks.length > 0 && (
                <div className="space-y-2">
                  <h4 className="flex items-center gap-1.5 text-sm font-semibold">
                    <ReceiptText className="h-4 w-4 text-muted-foreground" />
                    Recent Exit / Entry Bills ({data.bill_checks.length})
                  </h4>
                  <div className="rounded-md border">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Exit Bill</TableHead>
                          <TableHead>Date</TableHead>
                          <TableHead className="text-right">Exit Qty</TableHead>
                          <TableHead className="text-right">Entry Qty</TableHead>
                          <TableHead>Check</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {data.bill_checks.map((bc) => (
                          <TableRow key={bc.exit_bill_id}>
                            <TableCell className="font-mono text-xs">
                              EXB-{bc.exit_bill_id}
                            </TableCell>
                            <TableCell className="text-xs">
                              {new Date(bc.created_at).toLocaleDateString()}
                            </TableCell>
                            <TableCell className="text-right text-xs tabular-nums">
                              {bc.exit_qty}
                            </TableCell>
                            <TableCell className="text-right text-xs tabular-nums">
                              {bc.entry_qty}
                            </TableCell>
                            <TableCell className="text-xs">
                              {bc.issue_summary === "OK" ? (
                                <span className="text-emerald-600">OK</span>
                              ) : (
                                <Badge variant="destructive" className="text-[10px]">
                                  {bc.issue_summary}
                                </Badge>
                              )}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        <DialogFooter className="shrink-0 border-t px-6 py-3">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
