import { liquidGlass, tile, tone } from "@/components/feature-specific/crm/crm-theme";
import {
  fidelitySourceLabel,
  formatFidelityDZD,
  formatPoints,
} from "@/components/feature-specific/fidelity/fidelity-utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { FidelityCoupon } from "@/models/data/fidelity.model";
import {
  createFidelityCoupon,
  getFidelityCustomer,
  mergeFidelityCoupons,
} from "@/services/fidelity-service";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { Copy, Loader2, Merge, Ticket } from "lucide-react";
import { ReactNode, useRef, useState } from "react";

const TX_LABELS: Record<string, string> = {
  earn: "Points earned",
  withdraw_coupon: "Coupon created",
  merge_coupons: "Coupons merged",
  redeem_coupon: "Coupon used",
  coupon_remainder_return: "Unused coupon value returned",
  redeem_refund: "Coupon points returned",
  redeem_reapply: "Coupon applied again",
  revoke_unspent: "Points removed (return)",
  void_coupon: "Coupon cancelled (return)",
  clawback_deduction: "Taken from cash refund",
  clawback_reversal: "Return undone",
  manual_adjust: "Manual adjustment",
};

const COUPON_TONES: Record<string, string> = {
  active: tone.emerald,
  redeemed: tone.sky,
  voided: tone.rose,
  merged: tone.violet,
};

const newIdempotencyKey = () => `erp-${Date.now()}-${Math.random().toString(36).slice(2)}`;

const day = (value: string) => format(new Date(value), "d MMM yyyy HH:mm");

function Empty({ children }: { children: ReactNode }) {
  return <p className="py-6 text-center text-sm text-muted-foreground">{children}</p>;
}

function Signed({ value }: { value: number }) {
  return (
    <span
      className={cn(
        "font-medium tabular-nums",
        value > 0 && "text-emerald-600",
        value < 0 && "text-rose-600"
      )}
    >
      {value > 0 ? "+" : ""}
      {value}
    </span>
  );
}

export default function CustomerFidelityCard({
  companyId,
  phone,
}: {
  companyId: number;
  phone: string;
}) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [amount, setAmount] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  // Kept until a coupon is created, so a retry cannot withdraw twice.
  const idempotencyKey = useRef(newIdempotencyKey());

  const queryKey = ["fidelity-customer", companyId, phone];
  const { data, isLoading, error } = useQuery({
    queryKey,
    queryFn: () => getFidelityCustomer(companyId, phone),
    enabled: Boolean(companyId && phone),
  });
  const summary = data?.data;

  const onError = (err: Error) =>
    toast({ title: "Error", description: err.message, variant: "destructive" });

  const createMutation = useMutation({
    mutationFn: (value: number) =>
      createFidelityCoupon(companyId, phone, {
        amount: value,
        idempotency_key: idempotencyKey.current,
      }),
    onSuccess: (res) => {
      idempotencyKey.current = newIdempotencyKey();
      setAmount("");
      queryClient.invalidateQueries({ queryKey });
      toast({ title: "Coupon created", description: res.data?.code });
    },
    onError,
  });

  const mergeMutation = useMutation({
    mutationFn: (codes: string[]) => mergeFidelityCoupons(companyId, phone, codes),
    onSuccess: (res) => {
      setSelected([]);
      queryClient.invalidateQueries({ queryKey });
      toast({ title: "Coupons merged", description: res.data?.code });
    },
    onError,
  });

  if (isLoading) return <Skeleton className="h-64 w-full rounded-xl" />;

  const coupons = summary?.coupons ?? [];
  const lots = summary?.lots ?? [];
  const transactions = summary?.transactions ?? [];
  const clawbacks = summary?.clawbacks ?? [];

  // Nothing to show for a company that never used the program.
  if (summary && !summary.settings.is_enabled && transactions.length === 0) return null;

  const active = coupons.filter((c) => c.status === "active");
  const past = coupons.filter((c) => c.status !== "active");
  const selectedActive = active.filter((c) => selected.includes(c.code));

  const copyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      toast({ title: "Coupon copied", description: code });
    } catch {
      toast({ title: "Copy failed", description: code, variant: "destructive" });
    }
  };

  const couponRow = (coupon: FidelityCoupon, selectable: boolean) => {
    const sources = (coupon.allocations ?? [])
      .filter((a) => a.lot)
      .map((a) => `${fidelitySourceLabel(a.lot!.source_type, a.lot!.source_id)} (${a.amount_allocated})`);
    return (
      <li key={coupon.id} className="flex items-start gap-3 rounded-lg border px-3 py-2">
        {selectable && (
          <Checkbox
            className="mt-1"
            aria-label={`Select coupon ${coupon.code}`}
            checked={selected.includes(coupon.code)}
            onCheckedChange={(checked) =>
              setSelected((prev) =>
                checked ? [...prev, coupon.code] : prev.filter((c) => c !== coupon.code)
              )
            }
          />
        )}
        <div className="min-w-0 flex-1 space-y-0.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-sm font-medium">{coupon.code}</span>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-6"
              aria-label={`Copy coupon ${coupon.code}`}
              onClick={() => void copyCode(coupon.code)}
            >
              <Copy className="size-3.5" />
            </Button>
            <Badge variant="outline" className={COUPON_TONES[coupon.status]}>
              {coupon.status}
            </Badge>
          </div>
          <div className="text-xs text-muted-foreground">
            Created {day(coupon.created_at)}
            {coupon.status === "redeemed" &&
              ` · used on ${fidelitySourceLabel(coupon.redeemed_source_type, coupon.redeemed_source_id)}${
                coupon.redeemed_by_phone ? ` by ${coupon.redeemed_by_phone}` : ""
              }`}
          </div>
          {sources.length > 0 && (
            <div className="text-xs text-muted-foreground">From {sources.join(", ")}</div>
          )}
          {selectable && coupon.shopify_last_error && (
            <div className="text-xs text-destructive">
              Not usable online yet: {coupon.shopify_last_error}
            </div>
          )}
        </div>
        <span className="font-semibold tabular-nums">{formatFidelityDZD(coupon.amount_dzd)}</span>
      </li>
    );
  };

  return (
    <Card className={liquidGlass}>
      <CardHeader className="pb-3">
        <div className="flex items-center gap-2.5">
          <span className={cn("flex size-8 items-center justify-center rounded-lg", tile.violet.icon)}>
            <Ticket className="size-4" />
          </span>
          <div className="space-y-0.5">
            <CardTitle className="text-base">Fidelity points</CardTitle>
            {summary && (
              <CardDescription>
                {summary.settings.is_enabled
                  ? `Earns ${summary.settings.earn_percent}% of what is paid · 1 point = 1 DZD`
                  : "The program is turned off for this company"}
              </CardDescription>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {error && (
          <p className="text-sm text-destructive" role="alert">
            {error.message}
          </p>
        )}
        {summary && (
          <>
            <div className="grid grid-cols-3 gap-2">
              {[
                { label: "Balance", value: summary.balance, color: tile.violet.surface },
                { label: "Can withdraw", value: summary.withdrawable, color: tile.emerald.surface },
                { label: "In active coupons", value: summary.reserved, color: tile.amber.surface },
              ].map((item) => (
                <div key={item.label} className={cn("rounded-xl border px-3 py-2.5", item.color)}>
                  <div className="text-lg font-semibold tabular-nums">{formatPoints(item.value)}</div>
                  <div className="text-xs">{item.label}</div>
                </div>
              ))}
            </div>

            {summary.settings.is_enabled && (
              <form
                className="flex flex-wrap items-end gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  const value = Number(amount);
                  if (value > 0) createMutation.mutate(value);
                }}
              >
                <div className="space-y-1">
                  <Label htmlFor="fidelity-amount">New coupon (points)</Label>
                  <Input
                    id="fidelity-amount"
                    type="number"
                    className="w-40"
                    min={summary.settings.min_withdraw_points}
                    step={1}
                    max={summary.withdrawable}
                    value={amount}
                    disabled={summary.withdrawable <= 0}
                    onChange={(e) => {
                      setAmount(e.target.value);
                      idempotencyKey.current = newIdempotencyKey();
                    }}
                  />
                </div>
                <Button
                  type="submit"
                  disabled={createMutation.isPending || summary.withdrawable <= 0 || !(Number(amount) > 0)}
                >
                  {createMutation.isPending && <Loader2 className="animate-spin" />}
                  Create coupon
                </Button>
                <p className="w-full text-xs text-muted-foreground">
                  Minimum {summary.settings.min_withdraw_points}, in steps of{" "}
                  {summary.settings.withdraw_step}.
                </p>
              </form>
            )}

            <Tabs defaultValue="coupons">
              <TabsList className="flex h-auto flex-wrap justify-start">
                <TabsTrigger value="coupons">Coupons ({active.length})</TabsTrigger>
                <TabsTrigger value="lots">Earned from</TabsTrigger>
                <TabsTrigger value="transactions">Activity</TabsTrigger>
                <TabsTrigger value="clawbacks">Returns ({clawbacks.length})</TabsTrigger>
              </TabsList>

              <TabsContent value="coupons" className="space-y-3">
                {active.length > 1 && (
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs text-muted-foreground">
                      Select two or more coupons to merge them into one.
                    </span>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={selectedActive.length < 2 || mergeMutation.isPending}
                      onClick={() => mergeMutation.mutate(selectedActive.map((c) => c.code))}
                    >
                      {mergeMutation.isPending ? <Loader2 className="animate-spin" /> : <Merge />}
                      Merge
                      {selectedActive.length > 1 &&
                        ` (${formatFidelityDZD(selectedActive.reduce((sum, c) => sum + c.amount_dzd, 0))})`}
                    </Button>
                  </div>
                )}
                {active.length === 0 ? (
                  <Empty>No active coupons</Empty>
                ) : (
                  <ul className="space-y-2">{active.map((c) => couponRow(c, true))}</ul>
                )}
                {past.length > 0 && (
                  <details>
                    <summary className="cursor-pointer text-sm text-muted-foreground">
                      Past coupons ({past.length})
                    </summary>
                    <ul className="mt-2 space-y-2">{past.map((c) => couponRow(c, false))}</ul>
                  </details>
                )}
              </TabsContent>

              <TabsContent value="lots">
                {lots.length === 0 ? (
                  <Empty>No points earned yet</Empty>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Purchase</TableHead>
                        <TableHead className="text-right">Paid</TableHead>
                        <TableHead className="text-right">Earned</TableHead>
                        <TableHead className="text-right">Left</TableHead>
                        <TableHead className="text-right">In coupons</TableHead>
                        <TableHead className="text-right">Used</TableHead>
                        <TableHead className="text-right">Removed</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {lots.map((lot) => (
                        <TableRow key={lot.id}>
                          <TableCell>
                            {fidelitySourceLabel(lot.source_type, lot.source_id)}
                            <div className="text-xs text-muted-foreground">{day(lot.created_at)}</div>
                          </TableCell>
                          <TableCell className="text-right">{formatFidelityDZD(lot.net_amount_dzd)}</TableCell>
                          <TableCell className="text-right">
                            {lot.points_earned}
                            <div className="text-xs text-muted-foreground">{lot.earn_percent_snapshot}%</div>
                          </TableCell>
                          <TableCell className="text-right">{lot.points_available}</TableCell>
                          <TableCell className="text-right">{lot.points_reserved}</TableCell>
                          <TableCell className="text-right">{lot.points_redeemed}</TableCell>
                          <TableCell className="text-right">{lot.points_revoked}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </TabsContent>

              <TabsContent value="transactions">
                {transactions.length === 0 ? (
                  <Empty>No activity yet</Empty>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Date</TableHead>
                        <TableHead>Activity</TableHead>
                        <TableHead>Source</TableHead>
                        <TableHead className="text-right">Points</TableHead>
                        <TableHead className="text-right">Balance</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {transactions.map((tx) => (
                        <TableRow key={tx.id}>
                          <TableCell className="whitespace-nowrap text-xs">{day(tx.created_at)}</TableCell>
                          <TableCell>
                            {TX_LABELS[tx.tx_type] ?? tx.tx_type}
                            {tx.note && <div className="text-xs text-muted-foreground">{tx.note}</div>}
                          </TableCell>
                          <TableCell className="text-xs">
                            {fidelitySourceLabel(tx.source_type, tx.source_id)}
                          </TableCell>
                          <TableCell className="text-right">
                            <Signed value={tx.points_delta} />
                          </TableCell>
                          <TableCell className="text-right tabular-nums">{tx.balance_after}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </TabsContent>

              <TabsContent value="clawbacks">
                {clawbacks.length === 0 ? (
                  <Empty>No returns affected these points</Empty>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Purchase returned</TableHead>
                        <TableHead className="text-right">Value</TableHead>
                        <TableHead className="text-right">Points removed</TableHead>
                        <TableHead className="text-right">Coupons cancelled</TableHead>
                        <TableHead className="text-right">Cash deducted</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {clawbacks.map((c) => (
                        <TableRow key={c.id} className={c.reversed_at ? "opacity-60" : undefined}>
                          <TableCell>
                            {fidelitySourceLabel(c.original_source_type, c.original_source_id)}
                            <div className="text-xs text-muted-foreground">
                              {day(c.created_at)}
                              {c.reversed_at && " · undone"}
                            </div>
                          </TableCell>
                          <TableCell className="text-right">{formatFidelityDZD(c.returned_amount_dzd)}</TableCell>
                          <TableCell className="text-right">{c.revoked_unspent_points}</TableCell>
                          <TableCell className="text-right">{c.voided_coupon_points}</TableCell>
                          <TableCell className="text-right">{formatFidelityDZD(c.cash_deduction_dzd)}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </TabsContent>
            </Tabs>
          </>
        )}
      </CardContent>
    </Card>
  );
}
