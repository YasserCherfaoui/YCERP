import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
import { getMyCompanyFranchises } from "@/services/franchise-service";
import { getReconciliationAnalysis } from "@/services/stock-reconciliation-service";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeftRight,
  AlertTriangle,
  PackagePlus,
  SearchCheck,
  Wrench,
} from "lucide-react";
import { useState } from "react";
import { InvestigateReconciliationDialog } from "./investigate-reconciliation-dialog";

interface Props {
  companyId?: number;
}

function KpiCard({
  label,
  value,
  hint,
  tone,
}: {
  label: string;
  value: number | string;
  hint?: string;
  tone?: string;
}) {
  return (
    <Card>
      <CardContent className="p-4">
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className={`mt-1 text-2xl font-bold tabular-nums ${tone ?? ""}`}>
          {value}
        </p>
        {hint && (
          <p className="mt-0.5 text-[11px] text-muted-foreground">{hint}</p>
        )}
      </CardContent>
    </Card>
  );
}

export function ReconciliationAnalysisPanel({ companyId }: Props) {
  const [franchiseId, setFranchiseId] = useState<string>("all");
  const [threshold, setThreshold] = useState<string>("5");
  const [investigateRequestId, setInvestigateRequestId] = useState<
    number | null
  >(null);

  const franchisesQuery = useQuery({
    queryKey: ["company-franchises", companyId],
    queryFn: () => getMyCompanyFranchises(companyId!),
    enabled: Boolean(companyId),
  });
  const franchises = franchisesQuery.data?.data ?? [];

  const analysisQuery = useQuery({
    queryKey: [
      "stock-reconciliation-analysis",
      companyId,
      franchiseId,
      threshold,
    ],
    queryFn: () =>
      getReconciliationAnalysis({
        company_id: companyId,
        franchise_id: franchiseId !== "all" ? Number(franchiseId) : undefined,
        status: "pending",
        bulk_threshold: Number(threshold) || 5,
      }),
    enabled: Boolean(companyId),
  });

  const data = analysisQuery.data?.data;
  const s = data?.summary;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <Select value={franchiseId} onValueChange={setFranchiseId}>
          <SelectTrigger className="w-56">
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

        <Select value={threshold} onValueChange={setThreshold}>
          <SelectTrigger className="w-48">
            <SelectValue placeholder="Outlier threshold" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="3">Outlier threshold: ≥ 3</SelectItem>
            <SelectItem value="5">Outlier threshold: ≥ 5</SelectItem>
            <SelectItem value="10">Outlier threshold: ≥ 10</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {analysisQuery.isLoading ? (
        <p className="py-10 text-center text-sm text-muted-foreground">
          Analyzing pending discrepancies...
        </p>
      ) : !s ? (
        <p className="py-10 text-center text-sm text-muted-foreground">
          No analysis data available.
        </p>
      ) : (
        <>
          {/* KPI Strip */}
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
            <KpiCard
              label="Pending requests"
              value={s.total_requests}
              hint={`+${s.total_positive_units} / ${s.total_negative_units} units`}
            />
            <KpiCard
              label="Swap pairs"
              value={s.swap_pair_count}
              hint="Offsetting +/- in same product"
              tone="text-sky-600"
            />
            <KpiCard
              label="Bulk outliers"
              value={s.bulk_surplus_count}
              hint={`|delta| ≥ ${threshold} units`}
              tone="text-amber-600"
            />
            <KpiCard
              label="Drifted"
              value={s.drifted_count}
              hint="Live qty changed since submit"
              tone="text-orange-600"
            />
            <KpiCard
              label="Ledger quirks"
              value={s.ledger_quirk_count}
              hint="Qty ≠ ledger sum"
              tone="text-purple-600"
            />
            <KpiCard
              label="Zero-delta / blank"
              value={`${s.zero_count} / ${s.missing_note_count}`}
              hint="No change / no note"
            />
          </div>

          {/* 1. Swap Pairs */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <ArrowLeftRight className="h-4 w-4 text-sky-600" />
                Detected Swap Pairs (Size / Color) ({data.swap_pairs.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              {data.swap_pairs.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No offsetting size/color swap pairs found.
                </p>
              ) : (
                <div className="rounded-md border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Franchise</TableHead>
                        <TableHead>Product</TableHead>
                        <TableHead>Missing (-)</TableHead>
                        <TableHead>Extra (+)</TableHead>
                        <TableHead className="text-right">Net</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {data.swap_pairs.map((g) => (
                        <TableRow key={`${g.franchise_id}-${g.product_id}`}>
                          <TableCell className="font-medium">
                            {g.franchise_name}
                          </TableCell>
                          <TableCell>{g.product_name}</TableCell>
                          <TableCell className="text-xs text-red-600">
                            <div className="space-y-1">
                              {g.minus_items.map((it) => (
                                <button
                                  key={it.request_id}
                                  type="button"
                                  onClick={() =>
                                    setInvestigateRequestId(it.request_id)
                                  }
                                  className="flex items-center gap-1 text-left hover:underline"
                                  title="Investigate this request"
                                >
                                  <SearchCheck className="h-3 w-3 shrink-0" />
                                  <span>
                                    #{it.request_id}{" "}
                                    {[it.color, it.size]
                                      .filter(Boolean)
                                      .join(" ")}{" "}
                                    ({it.delta})
                                  </span>
                                </button>
                              ))}
                            </div>
                          </TableCell>
                          <TableCell className="text-xs text-emerald-600">
                            <div className="space-y-1">
                              {g.plus_items.map((it) => (
                                <button
                                  key={it.request_id}
                                  type="button"
                                  onClick={() =>
                                    setInvestigateRequestId(it.request_id)
                                  }
                                  className="flex items-center gap-1 text-left hover:underline"
                                  title="Investigate this request"
                                >
                                  <SearchCheck className="h-3 w-3 shrink-0" />
                                  <span>
                                    #{it.request_id}{" "}
                                    {[it.color, it.size]
                                      .filter(Boolean)
                                      .join(" ")}{" "}
                                    (+{it.delta})
                                  </span>
                                </button>
                              ))}
                            </div>
                          </TableCell>
                          <TableCell className="text-right">
                            {g.is_exact_swap ? (
                              <Badge className="bg-emerald-600 text-white">
                                0 (Exact swap)
                              </Badge>
                            ) : (
                              <Badge variant="outline">
                                {g.net_delta > 0 ? `+${g.net_delta}` : g.net_delta}
                              </Badge>
                            )}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>

          {/* 2. Bulk Surpluses / Outliers */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <PackagePlus className="h-4 w-4 text-amber-600" />
                Bulk Surpluses &amp; Outliers ({data.bulk_surpluses.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              {data.bulk_surpluses.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No requests with |delta| ≥ {threshold}.
                </p>
              ) : (
                <div className="rounded-md border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>#</TableHead>
                        <TableHead>Franchise</TableHead>
                        <TableHead>Product / Code</TableHead>
                        <TableHead className="text-right">System → Req</TableHead>
                        <TableHead className="text-right">Delta</TableHead>
                        <TableHead className="text-right">Franchises affected</TableHead>
                        <TableHead className="text-right">Action</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {data.bulk_surpluses.map((it) => (
                        <TableRow key={it.request_id}>
                          <TableCell className="font-mono text-xs">
                            {it.request_id}
                          </TableCell>
                          <TableCell className="font-medium">
                            {it.franchise_name}
                          </TableCell>
                          <TableCell>
                            <div>{it.product_name}</div>
                            <div className="text-xs text-muted-foreground">
                              {it.qr_code}
                            </div>
                          </TableCell>
                          <TableCell className="text-right tabular-nums">
                            {it.quantity_at_submission} → {it.requested_quantity}
                          </TableCell>
                          <TableCell className="text-right font-semibold tabular-nums">
                            <span
                              className={
                                it.delta > 0 ? "text-emerald-600" : "text-red-600"
                              }
                            >
                              {it.delta > 0 ? `+${it.delta}` : it.delta}
                            </span>
                          </TableCell>
                          <TableCell className="text-right">
                            <Badge variant="outline">
                              {it.franchise_count_on_product} store
                              {it.franchise_count_on_product === 1 ? "" : "s"}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right">
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-7 gap-1 px-2 text-xs"
                              onClick={() =>
                                setInvestigateRequestId(it.request_id)
                              }
                            >
                              <SearchCheck className="h-3.5 w-3.5" />
                              Investigate
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>

          {/* 3. Ledger Projection Quirks */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <Wrench className="h-4 w-4 text-purple-600" />
                Ledger Projection Quirks ({data.ledger_quirks.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              {data.ledger_quirks.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  All pending items match their transaction ledger sum.
                </p>
              ) : (
                <div className="rounded-md border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Req #</TableHead>
                        <TableHead>Franchise</TableHead>
                        <TableHead>Product / Code</TableHead>
                        <TableHead className="text-right">Live Qty</TableHead>
                        <TableHead className="text-right">Ledger Sum</TableHead>
                        <TableHead className="text-right">Diff</TableHead>
                        <TableHead>Likely Cause</TableHead>
                        <TableHead className="text-right">Action</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {data.ledger_quirks.map((it) => (
                        <TableRow key={it.request_id}>
                          <TableCell className="font-mono text-xs">
                            {it.request_id}
                          </TableCell>
                          <TableCell>{it.franchise_name}</TableCell>
                          <TableCell>
                            <div>{it.product_name}</div>
                            <div className="text-xs text-muted-foreground">
                              {it.qr_code}
                            </div>
                          </TableCell>
                          <TableCell className="text-right tabular-nums">
                            {it.live_quantity}
                          </TableCell>
                          <TableCell className="text-right tabular-nums">
                            {it.ledger_sum}
                          </TableCell>
                          <TableCell className="text-right font-semibold tabular-nums">
                            {it.projection_diff > 0
                              ? `+${it.projection_diff}`
                              : it.projection_diff}
                          </TableCell>
                          <TableCell>
                            {it.has_reversal_entries ? (
                              <Badge variant="outline" className="border-purple-500/40 text-purple-700 dark:text-purple-300">
                                Has v2:reverse entry
                              </Badge>
                            ) : (
                              <Badge variant="outline">
                                Pre-cutover / legacy write
                              </Badge>
                            )}
                          </TableCell>
                          <TableCell className="text-right">
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-7 gap-1 px-2 text-xs"
                              onClick={() =>
                                setInvestigateRequestId(it.request_id)
                              }
                            >
                              <SearchCheck className="h-3.5 w-3.5" />
                              Investigate
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>

          {/* 4. Recent Bill Issues (Missing / Broken / Extra) */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <AlertTriangle className="h-4 w-4 text-red-600" />
                Recent Bill Issues (Last 30 Days) ({data.recent_bill_issues.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              {data.recent_bill_issues.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No recent entry bill issues with missing, broken, or extra items.
                </p>
              ) : (
                <div className="rounded-md border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Issue / Entry Bill</TableHead>
                        <TableHead>Franchise</TableHead>
                        <TableHead>Date</TableHead>
                        <TableHead className="text-right">Missing</TableHead>
                        <TableHead className="text-right">Broken</TableHead>
                        <TableHead className="text-right">Extra</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {data.recent_bill_issues.map((bi) => (
                        <TableRow key={bi.bill_issue_id}>
                          <TableCell className="font-mono text-xs">
                            #{bi.bill_issue_id} / ENB-{bi.entry_bill_id}
                          </TableCell>
                          <TableCell>{bi.franchise_name}</TableCell>
                          <TableCell className="text-xs">
                            {new Date(bi.created_at).toLocaleDateString()}
                          </TableCell>
                          <TableCell className="text-right text-red-600 tabular-nums">
                            {bi.missing_qty}
                          </TableCell>
                          <TableCell className="text-right text-amber-600 tabular-nums">
                            {bi.broken_qty}
                          </TableCell>
                          <TableCell className="text-right text-blue-600 tabular-nums">
                            {bi.extra_qty}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}

      <InvestigateReconciliationDialog
        open={investigateRequestId !== null}
        onOpenChange={(open) => {
          if (!open) setInvestigateRequestId(null);
        }}
        requestId={investigateRequestId}
      />
    </div>
  );
}
