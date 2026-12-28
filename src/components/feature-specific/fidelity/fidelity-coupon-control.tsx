import { formatFidelityDZD } from "@/components/feature-specific/fidelity/fidelity-utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useFidelitySettings } from "@/hooks/use-fidelity";
import { getFidelityCoupon } from "@/services/fidelity-service";
import { useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Loader2, Ticket, X, XCircle } from "lucide-react";
import { useState } from "react";

interface FidelityCouponControlProps {
  companyId?: number;
  /** Code applied to the form, or empty. */
  code?: string;
  /** What the coupon takes off this purchase. */
  discount: number;
  /** Total of the goods before the coupon, without delivery. */
  purchaseTotal: number;
  /** Why a coupon cannot be used now, e.g. another promotion is active. */
  conflict?: string | null;
  /** The coupon came with the order and cannot be removed on this form. */
  locked?: boolean;
  onCodeChange: (code: string) => void;
}

const STATUS_TEXT: Record<string, string> = {
  redeemed: "This coupon has already been used",
  voided: "This coupon was cancelled",
  merged: "This coupon was merged into another one",
};

export function FidelityCouponControl({
  companyId,
  code,
  discount,
  purchaseTotal,
  conflict,
  locked,
  onCodeChange,
}: FidelityCouponControlProps) {
  const queryClient = useQueryClient();
  const { data: settings } = useFidelitySettings(companyId);
  const [input, setInput] = useState("");
  const [isChecking, setIsChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!companyId || (!settings?.data?.is_enabled && !code)) return null;

  const handleApply = async () => {
    const typed = input.trim();
    if (!typed || conflict || isChecking) return;
    setIsChecking(true);
    setError(null);
    try {
      const res = await getFidelityCoupon(companyId, typed);
      const coupon = res.data;
      if (!coupon) throw new Error("Coupon not found");
      if (coupon.status !== "active") {
        setError(STATUS_TEXT[coupon.status] ?? "This coupon cannot be used");
        return;
      }
      queryClient.setQueryData(["fidelity-coupon", companyId, coupon.code], res);
      onCodeChange(coupon.code);
      setInput("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to check the coupon");
    } finally {
      setIsChecking(false);
    }
  };

  return (
    <div className="flex flex-col gap-1.5 rounded-md border bg-muted/30 p-2.5 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 font-medium">
          <Ticket className="h-4 w-4 text-violet-600" />
          <span>Fidelity coupon</span>
        </div>

        {code ? (
          <div className="flex items-center gap-1.5">
            <Badge className="gap-1 bg-violet-600 text-white hover:bg-violet-600">
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span className="font-mono">{code}</span>
              <span>-{formatFidelityDZD(discount)}</span>
            </Badge>
            {!locked && (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-6 w-6"
                onClick={() => onCodeChange("")}
                aria-label="Remove fidelity coupon"
                title="Remove fidelity coupon"
              >
                <X className="h-3.5 w-3.5" />
              </Button>
            )}
          </div>
        ) : (
          <div className="flex items-center gap-1.5">
            <Input
              className="h-7 w-44 font-mono text-xs uppercase placeholder:normal-case"
              placeholder="Coupon code"
              aria-label="Fidelity coupon code"
              value={input}
              disabled={Boolean(conflict)}
              onChange={(e) => {
                setInput(e.target.value);
                setError(null);
              }}
              onKeyDown={(e) => {
                // Enter must check the coupon, not submit the surrounding form.
                if (e.key === "Enter") {
                  e.preventDefault();
                  void handleApply();
                }
              }}
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-7 text-xs"
              disabled={Boolean(conflict) || !input.trim() || isChecking}
              onClick={() => void handleApply()}
            >
              {isChecking && <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />}
              Apply
            </Button>
          </div>
        )}
      </div>

      {conflict && (
        <span className={code ? "text-xs text-destructive" : "text-xs text-muted-foreground"}>
          {conflict}
        </span>
      )}
      {code && !conflict && (
        <span className="text-xs text-muted-foreground">
          Other discounts are disabled while a coupon is applied.
          {discount > 0 &&
            purchaseTotal > 0 &&
            discount >= purchaseTotal &&
            " Any unused value goes back to the coupon creator's points."}
        </span>
      )}
      {error && !code && (
        <div className="flex items-center gap-1 text-xs text-destructive" role="alert">
          <XCircle className="h-3.5 w-3.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}
