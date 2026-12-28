import { apiFetch } from "@/lib/api-fetch";
import {
  FidelityCoupon,
  FidelityCustomerSummary,
  FidelityReturnPreviewRequest,
  FidelitySettings,
  FidelitySettlement,
} from "@/models/data/fidelity.model";

const base = (companyId: number) => `/companies/${companyId}/fidelity`;

export const getFidelitySettings = (companyId: number) =>
  apiFetch<FidelitySettings>(`${base(companyId)}/settings`);

export const updateFidelitySettings = (companyId: number, data: FidelitySettings) =>
  apiFetch<FidelitySettings>(`${base(companyId)}/settings`, {
    method: "PUT",
    body: JSON.stringify(data),
  });

export const getFidelityCustomer = (companyId: number, phone: string) =>
  apiFetch<FidelityCustomerSummary>(
    `${base(companyId)}/customers/${encodeURIComponent(phone)}`
  );

export const createFidelityCoupon = (
  companyId: number,
  phone: string,
  data: { amount: number; idempotency_key?: string }
) =>
  apiFetch<FidelityCoupon>(
    `${base(companyId)}/customers/${encodeURIComponent(phone)}/coupons`,
    { method: "POST", body: JSON.stringify(data) }
  );

export const mergeFidelityCoupons = (companyId: number, phone: string, codes: string[]) =>
  apiFetch<FidelityCoupon>(
    `${base(companyId)}/customers/${encodeURIComponent(phone)}/coupons/merge`,
    { method: "POST", body: JSON.stringify({ codes }) }
  );

/** Returns the coupon in any state, so callers must check its status. */
export const getFidelityCoupon = (companyId: number, code: string) =>
  apiFetch<FidelityCoupon>(`${base(companyId)}/coupons/${encodeURIComponent(code)}`);

export const previewFidelityReturn = (
  companyId: number,
  data: FidelityReturnPreviewRequest
) =>
  apiFetch<FidelitySettlement>(`${base(companyId)}/returns/preview`, {
    method: "POST",
    body: JSON.stringify(data),
  });
