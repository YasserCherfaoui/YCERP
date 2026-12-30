import { useDebounce } from "@/hooks/use-debounce";
import {
  FidelityReturnPreviewRequest,
  FidelitySettlement,
} from "@/models/data/fidelity.model";
import {
  getFidelityCoupon,
  getFidelitySettings,
  previewFidelityReturn,
} from "@/services/fidelity-service";
import { keepPreviousData, useQuery } from "@tanstack/react-query";

export function useFidelitySettings(companyId?: number) {
  return useQuery({
    queryKey: ["fidelity-settings", companyId],
    queryFn: () => getFidelitySettings(companyId!),
    enabled: Boolean(companyId),
    staleTime: 5 * 60 * 1000,
  });
}

/**
 * What the coupon applied to a form takes off a purchase of goodsTotal DZD, or 0
 * if there is none. For an order that already has a coupon, pass it as existing:
 * it keeps the discount it was given, even though the coupon is now used.
 */
export function useFidelityCouponAmount(
  companyId?: number,
  code?: string,
  existing?: { fidelity_coupon_code?: string; fidelity_discount?: number }
): (goodsTotal: number) => number {
  const isExisting = Boolean(code) && code === existing?.fidelity_coupon_code;
  const { data } = useQuery({
    queryKey: ["fidelity-coupon", companyId, code],
    queryFn: () => getFidelityCoupon(companyId!, code!),
    enabled: Boolean(companyId && code) && !isExisting,
  });
  let amount = 0;
  if (isExisting) amount = existing?.fidelity_discount ?? 0;
  else if (code) amount = data?.data?.amount_dzd ?? 0;
  return (goodsTotal) => Math.min(amount, Math.max(0, goodsTotal));
}

/**
 * Asks the backend what a return would do to points and cash. Pass null while
 * there is nothing to preview.
 */
export function useFidelityReturnPreview(
  companyId: number | undefined,
  request: FidelityReturnPreviewRequest | null
): { settlement?: FidelitySettlement; isFetching: boolean; error: Error | null } {
  // Debounce the serialized form: the request object is new on every render.
  const body = useDebounce(request ? JSON.stringify(request) : "", 350);
  const enabled = Boolean(companyId && request && body);
  const { data, isFetching, error } = useQuery({
    queryKey: ["fidelity-return-preview", companyId, body],
    queryFn: () => previewFidelityReturn(companyId!, JSON.parse(body)),
    enabled,
    placeholderData: keepPreviousData,
    // Points move between openings of the dialog, so never reuse an old answer.
    staleTime: 0,
    gcTime: 0,
    retry: false,
  });
  return {
    settlement: enabled ? data?.data : undefined,
    isFetching: enabled && isFetching,
    error: enabled ? error : null,
  };
}
