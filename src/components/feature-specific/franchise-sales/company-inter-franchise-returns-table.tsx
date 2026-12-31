import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
import { listCompanyInterFranchiseReturns } from "@/services/franchise-fulfillment-service";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight } from "lucide-react";
import { useState } from "react";

const fmtDZD = (amount: number) =>
  new Intl.NumberFormat("en-DZ", {
    style: "currency",
    currency: "DZD",
    maximumFractionDigits: 0,
  }).format(amount);

const ENTRY_TYPE_LABELS: Record<string, string> = {
  customer_refund_reimbursement: "Refund reimbursement",
  exchange_cash_to_customer: "Exchange cash to customer",
  exchange_cash_from_customer: "Exchange cash from customer",
};

interface Props {
  companyId?: number;
}

export function CompanyInterFranchiseReturnsTable({ companyId }: Props) {
  const [franchiseId, setFranchiseId] = useState<string>("all");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [page, setPage] = useState<number>(1);

  const franchisesQuery = useQuery({
    queryKey: ["company-franchises", companyId],
    queryFn: () => getMyCompanyFranchises(companyId!),
    enabled: Boolean(companyId),
  });
  const franchises = franchisesQuery.data?.data ?? [];

  const query = useQuery({
    queryKey: [
      "company-inter-franchise-returns",
      companyId,
      franchiseId,
      typeFilter,
      page,
    ],
    queryFn: () =>
      listCompanyInterFranchiseReturns({
        company_id: companyId,
        franchise_id: franchiseId !== "all" ? Number(franchiseId) : undefined,
        type: typeFilter,
        page,
        limit: 20,
      }),
    enabled: Boolean(companyId),
  });

  const rows = query.data?.data?.items ?? [];
  const totalPages = query.data?.data?.total_pages ?? 1;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <Select
          value={franchiseId}
          onValueChange={(v) => {
            setFranchiseId(v);
            setPage(1);
          }}
        >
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

        <Select
          value={typeFilter}
          onValueChange={(v) => {
            setTypeFilter(v);
            setPage(1);
          }}
        >
          <SelectTrigger className="w-40">
            <SelectValue placeholder="Type" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All types</SelectItem>
            <SelectItem value="return">Return</SelectItem>
            <SelectItem value="exchange">Exchange</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Date</TableHead>
              <TableHead>Sale</TableHead>
              <TableHead>Route (Origin → Handler)</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Items</TableHead>
              <TableHead className="text-right">Return Total</TableHead>
              <TableHead className="text-right">Exchange Diff</TableHead>
              <TableHead>Ledger Settlement</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {query.isLoading ? (
              <TableRow>
                <TableCell
                  colSpan={8}
                  className="py-8 text-center text-muted-foreground"
                >
                  Loading inter-franchise returns...
                </TableCell>
              </TableRow>
            ) : rows.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={8}
                  className="py-8 text-center text-muted-foreground"
                >
                  No inter-franchise returns or exchanges yet.
                </TableCell>
              </TableRow>
            ) : (
              rows.map((r) => {
                const originName =
                  r.origin_franchise?.name ?? `#${r.origin_franchise_id}`;
                const handlerName =
                  r.franchise?.name ?? `#${r.franchise_id}`;
                const isExchange = Boolean(r.exchange);

                return (
                  <TableRow key={r.ID}>
                    <TableCell className="whitespace-nowrap text-xs">
                      {new Date(r.CreatedAt).toLocaleString()}
                    </TableCell>
                    <TableCell className="font-mono text-xs">
                      {r.sale_id ? `S-${r.sale_id}` : "—"}
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap items-center gap-1.5 text-xs">
                        <Badge variant="outline">{originName}</Badge>
                        <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" />
                        <Badge variant="secondary">{handlerName}</Badge>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={
                          isExchange
                            ? "border-sky-500/40 bg-sky-500/10 text-sky-700 dark:text-sky-300"
                            : "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300"
                        }
                      >
                        {isExchange ? "Exchange" : r.type || "Return"}
                      </Badge>
                    </TableCell>
                    <TableCell className="max-w-xs text-xs">
                      <div>
                        {(r.items ?? []).map((it) => (
                          <div key={it.ID} className="truncate">
                            +{it.quantity}×{" "}
                            {it.product_variant?.product?.name ??
                              it.product_variant?.qr_code ??
                              `#${it.product_variant_id}`}
                          </div>
                        ))}
                      </div>
                      {r.exchange?.exchange_items &&
                        r.exchange.exchange_items.length > 0 && (
                          <div className="mt-1 text-muted-foreground">
                            {r.exchange.exchange_items.map((it) => (
                              <div key={it.ID} className="truncate">
                                -{it.quantity}×{" "}
                                {it.product_variant?.product?.name ??
                                  it.product_variant?.qr_code ??
                                  `#${it.product_variant_id}`}
                              </div>
                            ))}
                          </div>
                        )}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {fmtDZD(r.total)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {r.exchange ? fmtDZD(r.exchange.difference) : "—"}
                    </TableCell>
                    <TableCell className="text-xs">
                      {r.ledger_entries.length === 0 ? (
                        <span className="text-muted-foreground">—</span>
                      ) : (
                        <div className="space-y-1">
                          {r.ledger_entries.map((le) => (
                            <div key={le.id} className="flex flex-col">
                              <span
                                className={
                                  le.amount > 0
                                    ? "font-semibold text-emerald-600"
                                    : "font-semibold text-red-600"
                                }
                              >
                                {le.amount > 0 ? "+" : ""}
                                {fmtDZD(le.amount)}
                              </span>
                              <span className="text-[11px] text-muted-foreground">
                                {ENTRY_TYPE_LABELS[le.entry_type] ??
                                  le.entry_type}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })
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
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            Previous
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => p + 1)}
          >
            Next
          </Button>
        </div>
      </div>
    </div>
  );
}
