import { baseUrl } from "@/app/constants";
import {
  ApproveStockReconciliationPayload,
  BulkActionResult,
  BulkApprovePayload,
  BulkRejectPayload,
  CreateStockReconciliationPayload,
  DiscrepancyAnalysisResult,
  DriftConflictData,
  ListStockReconciliationParams,
  RejectStockReconciliationPayload,
  RequestInvestigationResult,
  StockReconciliationListResponse,
  StockReconciliationRequest,
  UpdateStockReconciliationPayload,
} from "@/models/data/stock-reconciliation.model";
import type { APIError } from "@/models/responses/api-response.model";
import { APIResponse } from "@/models/responses/api-response.model";

const getAuthHeaders = () => {
  const token = localStorage.getItem("token");
  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
  };
};

export type StockReconciliationAPIError = Error & {
  apiError?: APIError;
  status?: number;
  driftData?: DriftConflictData;
};

const handleApiError = async (response: Response) => {
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    const err = new Error(
      errorData.message || "API request failed"
    ) as StockReconciliationAPIError;
    err.status = response.status;
    if (errorData.error) {
      err.apiError = errorData.error as APIError;
    }
    if (errorData.data?.has_drift) {
      err.driftData = errorData.data as DriftConflictData;
    }
    throw err;
  }
};

const buildQuery = (params?: ListStockReconciliationParams) => {
  const sp = new URLSearchParams();
  if (params?.company_id) sp.append("company_id", String(params.company_id));
  if (params?.franchise_id)
    sp.append("franchise_id", String(params.franchise_id));
  if (params?.inventory_item_id)
    sp.append("inventory_item_id", String(params.inventory_item_id));
  if (params?.status && params.status !== "all")
    sp.append("status", params.status);
  if (params?.search?.trim()) sp.append("search", params.search.trim());
  if (params?.page) sp.append("page", String(params.page));
  if (params?.limit) sp.append("limit", String(params.limit));
  const qs = sp.toString();
  return qs ? `?${qs}` : "";
};

// --- Franchise endpoints ---

export const createFranchiseReconciliationRequest = async (
  payload: CreateStockReconciliationPayload
): Promise<APIResponse<StockReconciliationRequest>> => {
  const response = await fetch(
    `${baseUrl}/franchise/stock-reconciliation-requests`,
    {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify(payload),
    }
  );
  await handleApiError(response);
  return response.json();
};

export const listFranchiseReconciliationRequests = async (
  params?: ListStockReconciliationParams
): Promise<APIResponse<StockReconciliationListResponse>> => {
  const response = await fetch(
    `${baseUrl}/franchise/stock-reconciliation-requests${buildQuery(params)}`,
    {
      method: "GET",
      headers: getAuthHeaders(),
    }
  );
  await handleApiError(response);
  return response.json();
};

export const getFranchiseReconciliationPendingCount = async (): Promise<
  APIResponse<{ count: number }>
> => {
  const response = await fetch(
    `${baseUrl}/franchise/stock-reconciliation-requests/pending-count`,
    {
      method: "GET",
      headers: getAuthHeaders(),
    }
  );
  await handleApiError(response);
  return response.json();
};

export const updateFranchiseReconciliationRequest = async (
  id: number,
  payload: UpdateStockReconciliationPayload
): Promise<APIResponse<StockReconciliationRequest>> => {
  const response = await fetch(
    `${baseUrl}/franchise/stock-reconciliation-requests/${id}`,
    {
      method: "PUT",
      headers: getAuthHeaders(),
      body: JSON.stringify(payload),
    }
  );
  await handleApiError(response);
  return response.json();
};

export const cancelFranchiseReconciliationRequest = async (
  id: number
): Promise<APIResponse<StockReconciliationRequest>> => {
  const response = await fetch(
    `${baseUrl}/franchise/stock-reconciliation-requests/${id}/cancel`,
    {
      method: "POST",
      headers: getAuthHeaders(),
    }
  );
  await handleApiError(response);
  return response.json();
};

// --- Company Admin endpoints ---

export const listCompanyReconciliationRequests = async (
  params?: ListStockReconciliationParams
): Promise<APIResponse<StockReconciliationListResponse>> => {
  const response = await fetch(
    `${baseUrl}/stock-reconciliation-requests${buildQuery(params)}`,
    {
      method: "GET",
      headers: getAuthHeaders(),
    }
  );
  await handleApiError(response);
  return response.json();
};

export const getCompanyReconciliationPendingCount = async (filters?: {
  company_id?: number;
  franchise_id?: number;
}): Promise<APIResponse<{ count: number }>> => {
  const response = await fetch(
    `${baseUrl}/stock-reconciliation-requests/pending-count${buildQuery(filters)}`,
    {
      method: "GET",
      headers: getAuthHeaders(),
    }
  );
  await handleApiError(response);
  return response.json();
};

export const getCompanyReconciliationRequest = async (
  id: number
): Promise<APIResponse<StockReconciliationRequest>> => {
  const response = await fetch(
    `${baseUrl}/stock-reconciliation-requests/${id}`,
    {
      method: "GET",
      headers: getAuthHeaders(),
    }
  );
  await handleApiError(response);
  return response.json();
};

export const approveReconciliationRequest = async (
  id: number,
  payload: ApproveStockReconciliationPayload
): Promise<APIResponse<StockReconciliationRequest>> => {
  const response = await fetch(
    `${baseUrl}/stock-reconciliation-requests/${id}/approve`,
    {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify(payload),
    }
  );
  await handleApiError(response);
  return response.json();
};

export const rejectReconciliationRequest = async (
  id: number,
  payload: RejectStockReconciliationPayload
): Promise<APIResponse<StockReconciliationRequest>> => {
  const response = await fetch(
    `${baseUrl}/stock-reconciliation-requests/${id}/reject`,
    {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify(payload),
    }
  );
  await handleApiError(response);
  return response.json();
};

export const bulkApproveReconciliationRequests = async (
  payload: BulkApprovePayload
): Promise<APIResponse<BulkActionResult>> => {
  const response = await fetch(
    `${baseUrl}/stock-reconciliation-requests/bulk-approve`,
    {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify(payload),
    }
  );
  await handleApiError(response);
  return response.json();
};

export const bulkRejectReconciliationRequests = async (
  payload: BulkRejectPayload
): Promise<APIResponse<BulkActionResult>> => {
  const response = await fetch(
    `${baseUrl}/stock-reconciliation-requests/bulk-reject`,
    {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify(payload),
    }
  );
  await handleApiError(response);
  return response.json();
};

export const getReconciliationAnalysis = async (params?: {
  company_id?: number;
  franchise_id?: number;
  status?: string;
  bulk_threshold?: number;
}): Promise<APIResponse<DiscrepancyAnalysisResult>> => {
  const sp = new URLSearchParams();
  if (params?.company_id) sp.append("company_id", String(params.company_id));
  if (params?.franchise_id)
    sp.append("franchise_id", String(params.franchise_id));
  if (params?.status) sp.append("status", params.status);
  if (params?.bulk_threshold)
    sp.append("bulk_threshold", String(params.bulk_threshold));
  const qs = sp.toString() ? `?${sp.toString()}` : "";
  const response = await fetch(
    `${baseUrl}/stock-reconciliation-requests/analysis${qs}`,
    {
      method: "GET",
      headers: getAuthHeaders(),
    }
  );
  await handleApiError(response);
  return response.json();
};

export const investigateReconciliationRequest = async (
  id: number
): Promise<APIResponse<RequestInvestigationResult>> => {
  const response = await fetch(
    `${baseUrl}/stock-reconciliation-requests/${id}/investigate`,
    {
      method: "GET",
      headers: getAuthHeaders(),
    }
  );
  await handleApiError(response);
  return response.json();
};
