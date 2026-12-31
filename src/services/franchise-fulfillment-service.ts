import { baseUrl } from "@/app/constants";
import { FranchiseCommissionsResponse } from "@/models/data/franchise-commission.model";
import { Return } from "@/models/data/return.model";
import { ShipFromStore } from "@/models/data/ship-from-store.model";
import { WooOrder } from "@/models/data/woo-order.model";
import { APIResponse } from "@/models/responses/api-response.model";
import { QueryClient } from "@tanstack/react-query";

/** Patch has_shipping_label in-place so the orders table does not refetch/reorder. */
export function markOrderHasShippingLabelInCache(
  queryClient: QueryClient,
  orderId: number
) {
  queryClient.setQueriesData<APIResponse<WooOrder[]>>(
    { queryKey: ["company-franchise-fulfillment-orders"] },
    (old) => {
      if (!old?.data) return old;
      return {
        ...old,
        data: old.data.map((order) =>
          order.id === orderId ? { ...order, has_shipping_label: true } : order
        ),
      };
    }
  );
}

const authHeaders = () => ({
  "Content-Type": "application/json",
  Authorization: `Bearer ${localStorage.getItem("token")}`,
});

export interface FranchiseFulfillmentListParams {
  company_id?: number;
  franchise_id?: number;
  start?: string;
  end?: string;
  status?: string;
  franchise_order_status?: string;
  limit?: number;
  offset?: number;
}

function buildSearch(params: FranchiseFulfillmentListParams): string {
  const search = new URLSearchParams();
  if (params.company_id != null) search.set("company_id", String(params.company_id));
  if (params.franchise_id != null) search.set("franchise_id", String(params.franchise_id));
  if (params.start) search.set("start", params.start);
  if (params.end) search.set("end", params.end);
  if (params.status) search.set("status", params.status);
  if (params.franchise_order_status) {
    search.set("franchise_order_status", params.franchise_order_status);
  }
  if (params.limit != null) search.set("limit", String(params.limit));
  if (params.offset != null) search.set("offset", String(params.offset));
  return search.toString();
}

async function parseError(response: Response, fallback: string): Promise<never> {
  const errorData = await response.json().catch(() => ({}));
  throw new Error(errorData.message || fallback);
}

export const listCompanyFranchiseFulfillmentShipments = async (
  params: FranchiseFulfillmentListParams
): Promise<APIResponse<ShipFromStore[]>> => {
  const qs = buildSearch(params);
  const response = await fetch(`${baseUrl}/franchise-fulfillment/shipments?${qs}`, {
    method: "GET",
    headers: authHeaders(),
  });
  if (!response.ok) {
    await parseError(response, "Failed to fetch shipments.");
  }
  return response.json();
};

export const listCompanyFranchiseFulfillmentOrders = async (
  params: FranchiseFulfillmentListParams
): Promise<APIResponse<WooOrder[]>> => {
  const qs = buildSearch(params);
  const response = await fetch(`${baseUrl}/franchise-fulfillment/orders?${qs}`, {
    method: "GET",
    headers: authHeaders(),
  });
  if (!response.ok) {
    await parseError(response, "Failed to fetch orders.");
  }
  return response.json();
};

export const listCompanyFranchiseFulfillmentCommissions = async (
  params: FranchiseFulfillmentListParams
): Promise<APIResponse<FranchiseCommissionsResponse>> => {
  const qs = buildSearch(params);
  const response = await fetch(`${baseUrl}/franchise-fulfillment/commissions?${qs}`, {
    method: "GET",
    headers: authHeaders(),
  });
  if (!response.ok) {
    await parseError(response, "Failed to fetch commissions.");
  }
  return response.json();
};

export interface BulkMarkCommissionsPaidResult {
  updated_count: number;
  skipped_count: number;
}

export const bulkMarkFranchiseCommissionsPaid = async (
  ids: number[],
  companyId?: number
): Promise<APIResponse<BulkMarkCommissionsPaidResult>> => {
  const search = companyId != null ? `?company_id=${companyId}` : "";
  const response = await fetch(
    `${baseUrl}/franchise-fulfillment/commissions/bulk-status${search}`,
    {
      method: "POST",
      headers: authHeaders(),
      body: JSON.stringify({ ids, status: "paid" }),
    }
  );
  if (!response.ok) {
    await parseError(response, "Failed to mark commissions as paid.");
  }
  return response.json();
};

export const uploadWooOrderShippingLabel = async (
  orderId: number,
  file: File,
  companyId?: number
): Promise<APIResponse<{ has_shipping_label: boolean }>> => {
  const formData = new FormData();
  formData.append("file", file);
  const qs =
    companyId != null ? `?company_id=${encodeURIComponent(String(companyId))}` : "";
  const response = await fetch(
    `${baseUrl}/franchise-fulfillment/orders/${orderId}/shipping-label${qs}`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
      body: formData,
    }
  );
  if (!response.ok) {
    await parseError(response, "Failed to upload shipping label.");
  }
  return response.json();
};

export interface FranchiseLedgerEntryRow {
  id: number;
  created_at: string;
  franchise_id: number;
  company_id: number;
  return_id?: number | null;
  entry_type: string;
  amount: number;
  comment: string;
}

export interface InterFranchiseReturnRow extends Return {
  ledger_entries: FranchiseLedgerEntryRow[];
}

export interface InterFranchiseReturnsResponse {
  items: InterFranchiseReturnRow[];
  total: number;
  page: number;
  limit: number;
  total_pages: number;
}

export const listCompanyInterFranchiseReturns = async (params?: {
  company_id?: number;
  franchise_id?: number;
  type?: string;
  start_date?: string;
  end_date?: string;
  page?: number;
  limit?: number;
}): Promise<APIResponse<InterFranchiseReturnsResponse>> => {
  const sp = new URLSearchParams();
  if (params?.company_id != null) sp.set("company_id", String(params.company_id));
  if (params?.franchise_id != null) sp.set("franchise_id", String(params.franchise_id));
  if (params?.type && params.type !== "all") sp.set("type", params.type);
  if (params?.start_date) sp.set("start_date", params.start_date);
  if (params?.end_date) sp.set("end_date", params.end_date);
  if (params?.page) sp.set("page", String(params.page));
  if (params?.limit) sp.set("limit", String(params.limit));
  const qs = sp.toString() ? `?${sp.toString()}` : "";
  const response = await fetch(
    `${baseUrl}/franchise-fulfillment/inter-franchise-returns${qs}`,
    {
      method: "GET",
      headers: authHeaders(),
    }
  );
  if (!response.ok) {
    await parseError(response, "Failed to fetch inter-franchise returns.");
  }
  return response.json();
};

export const getCompanyWooOrderShippingLabelUrl = async (
  orderId: number,
  companyId?: number
): Promise<APIResponse<{ signed_url: string }>> => {
  const qs =
    companyId != null ? `?company_id=${encodeURIComponent(String(companyId))}` : "";
  const response = await fetch(
    `${baseUrl}/franchise-fulfillment/orders/${orderId}/shipping-label${qs}`,
    {
      method: "GET",
      headers: authHeaders(),
    }
  );
  if (!response.ok) {
    await parseError(response, "Failed to fetch shipping label.");
  }
  return response.json();
};
