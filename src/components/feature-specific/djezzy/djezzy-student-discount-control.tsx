import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { checkDjezzyStudentProfile } from "@/services/djezzy-service";
import {
  computeDjezzyDiscount,
  normalizeDjezzyMsisdn,
} from "@/utils/djezzy-pricing";
import { CheckCircle2, GraduationCap, Loader2, X, XCircle } from "lucide-react";
import { useEffect, useRef, useState } from "react";

interface DjezzyStudentDiscountControlProps {
  phone?: string | null;
  secondaryPhone?: string | null;
  nonPromoSubtotal: number;
  applied: boolean;
  onAppliedChange: (applied: boolean) => void;
}

export function DjezzyStudentDiscountControl({
  phone,
  secondaryPhone,
  nonPromoSubtotal,
  applied,
  onAppliedChange,
}: DjezzyStudentDiscountControlProps) {
  const primaryNorm = normalizeDjezzyMsisdn(phone);
  const secondaryNorm = normalizeDjezzyMsisdn(secondaryPhone);
  const effectivePhone = primaryNorm.isDjezzy
    ? phone?.trim() ?? ""
    : secondaryNorm.isDjezzy
      ? secondaryPhone?.trim() ?? ""
      : phone?.trim() ?? "";
  const effectiveMsisdn = primaryNorm.isDjezzy
    ? primaryNorm.msisdn
    : secondaryNorm.isDjezzy
      ? secondaryNorm.msisdn
      : "";
  const isDjezzy = Boolean(effectiveMsisdn);

  const [isChecking, setIsChecking] = useState(false);
  const [verifiedMsisdn, setVerifiedMsisdn] = useState<string | null>(
    applied && effectiveMsisdn ? effectiveMsisdn : null
  );
  const [statusMessage, setStatusMessage] = useState<{
    type: "eligible" | "ineligible" | "error";
    text: string;
  } | null>(null);

  const prevMsisdnRef = useRef<string>(effectiveMsisdn);

  useEffect(() => {
    if (prevMsisdnRef.current && prevMsisdnRef.current !== effectiveMsisdn) {
      if (applied) {
        onAppliedChange(false);
      }
      setVerifiedMsisdn(null);
      setStatusMessage(null);
    }
    prevMsisdnRef.current = effectiveMsisdn;
  }, [effectiveMsisdn, applied, onAppliedChange]);

  const { discount: previewDiscount } = computeDjezzyDiscount(nonPromoSubtotal);

  const formatDZD = (v: number) =>
    new Intl.NumberFormat("en-DZ", {
      style: "currency",
      currency: "DZD",
    }).format(v);

  const handleCheck = async () => {
    if (!isDjezzy || !effectivePhone) return;
    setIsChecking(true);
    setStatusMessage(null);
    try {
      const res = await checkDjezzyStudentProfile(effectivePhone);
      const data = res.data;
      if (data?.eligible) {
        setVerifiedMsisdn(data.msisdn || effectiveMsisdn);
        onAppliedChange(true);
        setStatusMessage({
          type: "eligible",
          text: "Djezzy Student CAMPUCE verified (-30%)",
        });
      } else {
        setVerifiedMsisdn(null);
        onAppliedChange(false);
        setStatusMessage({
          type: "ineligible",
          text: "Not subscribed to Djezzy Student CAMPUCE",
        });
      }
    } catch (err) {
      onAppliedChange(false);
      setStatusMessage({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to verify Djezzy number",
      });
    } finally {
      setIsChecking(false);
    }
  };

  if (!phone?.trim() && !secondaryPhone?.trim() && !applied) {
    return null;
  }

  return (
    <div className="flex flex-col gap-1.5 rounded-md border bg-muted/30 p-2.5 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 font-medium">
          <GraduationCap className="h-4 w-4 text-red-600" />
          <span>Djezzy Student CAMPUCE</span>
        </div>

        {applied ? (
          <div className="flex items-center gap-1.5">
            <Badge className="bg-emerald-600 hover:bg-emerald-600 text-white gap-1">
              <CheckCircle2 className="h-3.5 w-3.5" />
              {previewDiscount > 0
                ? `-${formatDZD(previewDiscount)}`
                : "Verified (-30%)"}
            </Badge>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-6 w-6"
              onClick={() => onAppliedChange(false)}
              title="Remove Djezzy Student discount"
            >
              <X className="h-3.5 w-3.5" />
            </Button>
          </div>
        ) : verifiedMsisdn && verifiedMsisdn === effectiveMsisdn ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-7 text-xs"
            onClick={() => onAppliedChange(true)}
          >
            Apply Student -30%
          </Button>
        ) : (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-7 text-xs"
            disabled={!isDjezzy || isChecking}
            onClick={handleCheck}
          >
            {isChecking ? (
              <>
                <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                Checking...
              </>
            ) : isDjezzy ? (
              "Verify Djezzy Student (-30%)"
            ) : (
              "Requires 07 Djezzy number"
            )}
          </Button>
        )}
      </div>

      {applied && nonPromoSubtotal === 0 && (
        <span className="text-xs text-muted-foreground">
          Cart has only promo/pack items — 30% applies to non-promo items only.
        </span>
      )}

      {!applied && statusMessage && (
        <div
          className={`flex items-center gap-1 text-xs ${
            statusMessage.type === "eligible"
              ? "text-emerald-600"
              : statusMessage.type === "ineligible"
                ? "text-amber-600"
                : "text-destructive"
          }`}
        >
          {statusMessage.type !== "eligible" && (
            <XCircle className="h-3.5 w-3.5 shrink-0" />
          )}
          <span>{statusMessage.text}</span>
        </div>
      )}
    </div>
  );
}
