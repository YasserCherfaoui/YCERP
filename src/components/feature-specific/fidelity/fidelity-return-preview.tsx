import {
  formatFidelityDZD,
  formatPoints,
} from "@/components/feature-specific/fidelity/fidelity-utils";
import { useFidelityReturnPreview } from "@/hooks/use-fidelity";
import { cn } from "@/lib/utils";
import { FidelityReturnLine, FidelitySettlement } from "@/models/data/fidelity.model";
import { Loader2, Ticket } from "lucide-react";
import { ReactNode } from "react";

/** True if the return changes points, coupons or the cash handed back. */
export function settlementMatters(s?: FidelitySettlement | null): s is FidelitySettlement {
  return Boolean(
    s &&
      (s.used_coupon ||
        s.revoked_unspent > 0 ||
        s.voided_coupon_points > 0 ||
        s.cash_deduction_dzd > 0 ||
        s.coupon_points_returned > 0)
  );
}

function Row({ label, value, className }: { label: ReactNode; value: ReactNode; className?: string }) {
  return (
    <div className={cn("flex justify-between gap-4", className)}>
      <span>{label}</span>
      <span className="whitespace-nowrap text-right tabular-nums">{value}</span>
    </div>
  );
}

export function FidelitySettlementSummary({
  settlement,
  isFetching,
}: {
  settlement: FidelitySettlement;
  isFetching?: boolean;
}) {
  const coupons = settlement.voided_coupons ?? [];
  return (
    <div className="space-y-1 rounded-md border border-violet-200 bg-violet-50/60 p-3 text-sm dark:border-violet-800 dark:bg-violet-950/30">
      <div className="flex items-center gap-1.5 font-medium">
        <Ticket className="h-4 w-4 text-violet-600" />
        Fidelity points
        {isFetching && <Loader2 className="h-3.5 w-3.5 animate-spin text-muted-foreground" />}
      </div>
      <Row label="Refund before points" value={formatFidelityDZD(settlement.gross_cash_refund)} />
      {settlement.revoked_unspent > 0 && (
        <Row label="Unspent points removed" value={`-${formatPoints(settlement.revoked_unspent)}`} />
      )}
      {settlement.voided_coupon_points > 0 && (
        <Row
          label={
            <>
              Coupons cancelled
              {coupons.length > 0 && (
                <span className="block font-mono text-xs text-muted-foreground">
                  {coupons.map((c) => c.code).join(", ")}
                </span>
              )}
            </>
          }
          value={`-${formatPoints(settlement.voided_coupon_points)}`}
        />
      )}
      {settlement.cash_deduction_dzd > 0 && (
        <Row
          className="text-destructive"
          label="Points already spent, taken from the refund"
          value={`-${formatFidelityDZD(settlement.cash_deduction_dzd)}`}
        />
      )}
      {settlement.coupon_points_returned > 0 && (
        <Row
          label={
            <>
              Coupon points given back
              {settlement.coupon_creator_phone && ` to ${settlement.coupon_creator_phone}`}
            </>
          }
          value={`+${formatPoints(settlement.coupon_points_returned)}`}
        />
      )}
      <Row
        className="border-t border-violet-200 pt-1 font-semibold dark:border-violet-800"
        label="Cash to give the customer"
        value={formatFidelityDZD(settlement.net_cash_refund)}
      />
    </div>
  );
}

interface ReturnFormValues {
  return_items?: FidelityReturnLine[];
  cost?: number;
  exchange_items?: FidelityReturnLine[];
  exchange_discount?: number;
}

const int = (value: unknown) => {
  const n = Math.trunc(Number(value));
  return Number.isFinite(n) ? n : 0;
};

/** Live preview for the in-store return dialogs, fed by the form's values. */
export function FidelityReturnPreview({
  companyId,
  saleId,
  values,
  enabled = true,
}: {
  companyId?: number;
  saleId: number;
  values: ReturnFormValues;
  enabled?: boolean;
}) {
  const returnItems = (values.return_items ?? [])
    .map((i) => ({ product_variant_id: i.product_variant_id, quantity: int(i.quantity) }))
    .filter((i) => i.quantity > 0);
  const exchangeItems = (values.exchange_items ?? [])
    .map((i) => ({
      product_variant_id: i.product_variant_id,
      quantity: int(i.quantity),
      discount: int(i.discount),
    }))
    .filter((i) => i.product_variant_id > 0 && i.quantity > 0);

  const { settlement, isFetching, error } = useFidelityReturnPreview(
    companyId,
    enabled && returnItems.length > 0
      ? {
          sale_id: saleId,
          return_items: returnItems,
          cost: int(values.cost),
          exchange_items: exchangeItems,
          exchange_discount: int(values.exchange_discount),
        }
      : null
  );

  if (error) {
    return (
      <p className="text-xs text-destructive" role="alert">
        Could not check the fidelity points of this return: {error.message}
      </p>
    );
  }
  if (!settlementMatters(settlement)) return null;
  return <FidelitySettlementSummary settlement={settlement} isFetching={isFetching} />;
}
