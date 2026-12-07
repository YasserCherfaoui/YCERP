import { baseUrl } from "@/app/constants";
import { AddOrderHistoryRequest } from "@/components/feature-specific/orders/add-order-history-dialog";
import { UpdateWooOrderSchema } from "@/components/feature-specific/orders/update-order-dialog";
import { Exchange } from "@/models/data/exchange.model";
import { Return } from "@/models/data/return.model";
import { OrderHistory, WooOrder } from "@/models/data/woo-order.model";
import { APIResponse } from "@/models/responses/api-response.model";
import { WooOrdersResponse } from "@/models/responses/woo_orders.model";
import { CreateOrdersFromCSVResponse } from "@/models/responses/woocommerce.model";
import {
  DownloadedYalidineParcelLabelsResponse,
  MergeYalidineParcelLabelsRequest,
  PendingYalidineParcelLabelsResponse,
  YalidineParcelLabel,
} from "@/models/data/yalidine-label-batch.model";
import { CenterListResponse } from "@/models/responses/yalidine.cache";
import { CreateOrderSchema, ExchangeWooOrderSchema } from "@/schemas/order";
import { AssignRequest, DeclareEmptyExchangeRequest, ShuffleRequest, UpdateWooCommerceOrderStatusRequest } from "@/schemas/woocommerce";

const getAuthToken = () => localStorage.getItem("token") || "";
export const getWooCommerceOrders = async (
    params: {
        _page: number;
        limit?: number;
        status?: string;
        taken_by_id?: number;
        wilaya?: string;
        phone_number?: string;
        shipping_provider?: string;
        delivery_company_id?: number;
        yalidine_status?:string;
        employee_id?:number;
        delivery_date?:string;
        confirmed_variant_id?: number;
        company_id?: number;
        franchise_id?: number;
        start?: string;
        end?: string;
    }
): Promise<APIResponse<WooOrdersResponse>> => {
    let url = `${baseUrl}/woocommerce/?page=${params._page + 1}`;
    if (params.limit) url += `&limit=${params.limit}`;
    if (params.status) url += `&status=${encodeURIComponent(params.status)}`;
    if (params.taken_by_id) url += `&taken_by_id=${params.taken_by_id}`;
    if (params.wilaya) url += `&wilaya=${encodeURIComponent(params.wilaya)}`;
    if (params.phone_number) url += `&phone_number=${encodeURIComponent(params.phone_number)}`;
    if (params.shipping_provider) url += `&shipping_provider=${encodeURIComponent(params.shipping_provider)}`;
    if (params.delivery_company_id) url += `&delivery_company_id=${params.delivery_company_id}`;
    if (params.yalidine_status) url += `&yalidine_status=${encodeURIComponent(params.yalidine_status)}`;
    if (params.employee_id) url += `&employee_id=${params.employee_id}`;
    if (params.delivery_date) url += `&delivery_date=${encodeURIComponent(params.delivery_date)}`;
    if (params.confirmed_variant_id) url += `&product_variant_id=${params.confirmed_variant_id}`;
    if (params.company_id) url += `&company_id=${params.company_id}`;
    if (params.franchise_id) url += `&franchise_id=${params.franchise_id}`;
    if (params.start) url += `&start=${encodeURIComponent(params.start)}`;
    if (params.end) url += `&end=${encodeURIComponent(params.end)}`;
    const response = await fetch(url, {
        method: "GET",
        headers: {
            "Content-Type": "application/json",
            "Authorization": "Bearer " + getAuthToken(),
        },
    });
    if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to fetch WooCommerce orders");
    }
    const data: APIResponse<WooOrdersResponse> = await response.json();
    return data;
};

export type YalidineReconciliationMatchState = "match" | "mismatch" | "incomplete";

export interface YalidineReconciliationRow {
  order_id: number;
  tracking_number: string;
  my_erp_status: string;
  latest_yalidine_order_history: string;
  yalidine_status: string;
  /** True only when both DB and API have a status and they are equal */
  is_match: boolean;
  /** match: equal non-empty; mismatch: differ or only one side; incomplete: both empty */
  match_state?: YalidineReconciliationMatchState;
}

/** Same filter shape as GET /woocommerce — string IDs match backend query params */
export type YalidineReconciliationFilters = {
  status: string;
  company_id: string;
  taken_by_id?: string;
  wilaya?: string;
  phone_number?: string;
  shipping_provider?: string;
  yalidine_status?: string;
  product_variant_id?: string;
  start?: string;
  end?: string;
};

export interface YalidineReconciliationCompareResponse {
  rows: YalidineReconciliationRow[];
  meta?: {
    total_items: number;
    total_pages: number;
    current_page: number;
    per_page: number;
  };
}

export interface YalidineReconciliationFixResponse {
  checked: number;
  matched: number;
  fixed: number;
  history_inserted: number;
  status_updated: number;
  errors: number;
}

export interface DuplicateYalidineParcel {
  tracking: string;
  order_key: string;
  last_status: string;
  date_creation: string;
  keeper: boolean;
  deletable: boolean;
}

export interface DuplicateYalidineOrder {
  woo_order_id: number;
  order_number: string;
  tracking_number: string;
  tracking_attached: boolean;
  parcels: DuplicateYalidineParcel[];
}

export interface DuplicateYalidineCompareResponse {
  orders: DuplicateYalidineOrder[];
}

export interface DuplicateYalidineFixResponse {
  deleted: string[];
  failed: string[];
  kept: string[];
  attached_order_ids: number[];
}

export const compareDuplicateYalidineParcels = async (
  orderIds: number[]
): Promise<APIResponse<DuplicateYalidineCompareResponse>> => {
  const currentToken = localStorage.getItem("token");
  const response = await fetch(`${baseUrl}/woocommerce/yalidine-duplicate-parcels/compare`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer " + currentToken,
    },
    body: JSON.stringify({ order_ids: orderIds }),
  });
  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.message || "Failed to compare duplicate Yalidine parcels");
  }
  return await response.json();
};

export const fixDuplicateYalidineParcels = async (
  orderIds: number[]
): Promise<APIResponse<DuplicateYalidineFixResponse>> => {
  const currentToken = localStorage.getItem("token");
  const response = await fetch(`${baseUrl}/woocommerce/yalidine-duplicate-parcels/fix`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer " + currentToken,
    },
    body: JSON.stringify({ order_ids: orderIds }),
  });
  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.message || "Failed to delete duplicate Yalidine parcels");
  }
  return await response.json();
};

export const compareYalidineReconciliation = async (body: {
  filters: YalidineReconciliationFilters;
  /** 0-based page of batches (independent from orders table page size) */
  page: number;
  /** How many orders to load from the API for this batch (max 100) */
  limit: number;
}): Promise<APIResponse<YalidineReconciliationCompareResponse>> => {
  const currentToken = localStorage.getItem("token");
  const response = await fetch(`${baseUrl}/woocommerce/yalidine-reconciliation/compare`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": "Bearer " + currentToken,
    },
    body: JSON.stringify({
      filters: body.filters,
      page: body.page,
      limit: body.limit,
    }),
  });

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.message || "Failed to compare Yalidine statuses");
  }

  return await response.json();
};

export const fixYalidineReconciliation = async (body: {
  filters: YalidineReconciliationFilters;
  page: number;
  limit: number;
}): Promise<APIResponse<YalidineReconciliationFixResponse>> => {
  const currentToken = localStorage.getItem("token");
  const response = await fetch(`${baseUrl}/woocommerce/yalidine-reconciliation/fix`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": "Bearer " + currentToken,
    },
    body: JSON.stringify({
      filters: body.filters,
      page: body.page,
      limit: body.limit,
    }),
  });

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.message || "Failed to fix Yalidine discrepancies");
  }

  return await response.json();
};

export type DeletedParcelMatchState = "orphaned" | "ok" | "not_applicable";

export interface DeletedParcelReconciliationRow {
  order_id: number;
  tracking_number: string;
  yalidine_tracking: string;
  my_erp_status: string;
  latest_yalidine_order_history: string;
  yalidine_parcel_exists: boolean;
  yalidine_status: string;
  is_orphaned: boolean;
  can_fix: boolean;
  match_state?: DeletedParcelMatchState;
}

export interface DeletedParcelReconciliationCompareResponse {
  rows: DeletedParcelReconciliationRow[];
  meta?: {
    total_items: number;
    total_pages: number;
    current_page: number;
    per_page: number;
  };
}

export interface DeletedParcelReconciliationFixResponse {
  checked: number;
  orphaned: number;
  fixed: number;
  tracking_updated: number;
  status_updated: number;
  errors: number;
}

export const compareDeletedParcelReconciliation = async (body: {
  filters: YalidineReconciliationFilters;
  page: number;
  limit: number;
}): Promise<APIResponse<DeletedParcelReconciliationCompareResponse>> => {
  const currentToken = localStorage.getItem("token");
  const response = await fetch(
    `${baseUrl}/woocommerce/yalidine-reconciliation/deleted-parcel/compare`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + currentToken,
      },
      body: JSON.stringify({
        filters: body.filters,
        page: body.page,
        limit: body.limit,
      }),
    }
  );

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.message || "Failed to compare deleted Yalidine parcels");
  }

  return await response.json();
};

export const fixDeletedParcelReconciliation = async (body: {
  filters: YalidineReconciliationFilters;
  page: number;
  limit: number;
}): Promise<APIResponse<DeletedParcelReconciliationFixResponse>> => {
  const currentToken = localStorage.getItem("token");
  const response = await fetch(
    `${baseUrl}/woocommerce/yalidine-reconciliation/deleted-parcel/fix`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + currentToken,
      },
      body: JSON.stringify({
        filters: body.filters,
        page: body.page,
        limit: body.limit,
      }),
    }
  );

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.message || "Failed to fix deleted Yalidine parcel orphans");
  }

  return await response.json();
};

export interface MissingLivreRow {
  order_id: number;
  tracking_number: string;
  shipping_provider: string;
  my_erp_status: string;
  latest_yalidine_order_history: string;
  yalidine_status: string;
  updated_at: string;
  can_fix: boolean;
}

export interface MissingLivreCompareResponse {
  rows: MissingLivreRow[];
  meta?: {
    total_items: number;
    total_pages: number;
    current_page: number;
    per_page: number;
  };
}

export interface MissingLivreFixResponse {
  checked: number;
  matched: number;
  fixed: number;
  history_inserted: number;
  status_updated: number;
  errors: number;
  skipped_no_live: number;
}

export const compareMissingLivreReconciliation = async (body: {
  company_id: number;
  start: string;
  end: string;
  page: number;
  limit: number;
  shipping_provider?: "yalidine" | "noest";
}): Promise<APIResponse<MissingLivreCompareResponse>> => {
  const currentToken = localStorage.getItem("token");
  const response = await fetch(
    `${baseUrl}/woocommerce/yalidine-reconciliation/missing-livre/compare`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + currentToken,
      },
      body: JSON.stringify(body),
    }
  );

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.message || "Failed to load orders missing Livré history");
  }

  return await response.json();
};

export const fixMissingLivreReconciliation = async (body: {
  company_id: number;
  start: string;
  end: string;
  page: number;
  limit: number;
  shipping_provider?: "yalidine" | "noest";
}): Promise<APIResponse<MissingLivreFixResponse>> => {
  const currentToken = localStorage.getItem("token");
  const response = await fetch(
    `${baseUrl}/woocommerce/yalidine-reconciliation/missing-livre/fix`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + currentToken,
      },
      body: JSON.stringify(body),
    }
  );

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.message || "Failed to reconcile missing Livré histories");
  }

  return await response.json();
};

export interface DeliveryFeeRow {
  order_id: number;
  tracking_number: string;
  shipping_provider: string;
  first_delivery_cost: number;
  yalidine_delivery_fee: number | null;
  mismatch: boolean;
  can_correct: boolean;
}

export interface DeliveryFeeCompareResponse {
  rows: DeliveryFeeRow[];
  meta?: {
    total_items: number;
    total_pages: number;
    current_page: number;
    per_page: number;
  };
}

export interface DeliveryFeeCorrectResponse {
  requested: number;
  corrected: number;
  skipped_no_live: number;
  errors: number;
}

export const compareDeliveryFeeCorrection = async (body: {
  company_id: number;
  start: string;
  end: string;
  page: number;
  limit: number;
  shipping_provider?: "yalidine" | "noest";
}): Promise<APIResponse<DeliveryFeeCompareResponse>> => {
  const currentToken = localStorage.getItem("token");
  const response = await fetch(
    `${baseUrl}/woocommerce/yalidine-reconciliation/delivery-fee/compare`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + currentToken,
      },
      body: JSON.stringify(body),
    }
  );

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.message || "Failed to load delivery fee comparison");
  }

  return await response.json();
};

export const correctDeliveryFees = async (body: {
  company_id: number;
  order_ids: number[];
}): Promise<APIResponse<DeliveryFeeCorrectResponse>> => {
  const currentToken = localStorage.getItem("token");
  const response = await fetch(
    `${baseUrl}/woocommerce/yalidine-reconciliation/delivery-fee/correct`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + currentToken,
      },
      body: JSON.stringify(body),
    }
  );

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.message || "Failed to correct delivery fees");
  }

  return await response.json();
};

export const getWooCommerceOrder = async (orderID: number): Promise<APIResponse<WooOrder>> => {
    const response = await fetch(`${baseUrl}/woocommerce/${orderID}`, {
        method: "GET",
        headers: {
            "Content-Type": "application/json",
            "Authorization": "Bearer " + getAuthToken(),
        },
    });
    if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to fetch WooCommerce order");
    }
    const data: APIResponse<WooOrder> = await response.json();
    return data;
};
export const cancelWooCommerceOrder = async (orderID: number): Promise<APIResponse<void>> => {
    const response = await fetch(`${baseUrl}/woocommerce/${orderID}`, {
        method: "DELETE",
        headers: {
            "Content-Type": "application/json",
            "Authorization": "Bearer " + getAuthToken(),
        },
    });
    if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to cancel WooCommerce order");
    }
    const data: APIResponse<void> = await response.json();
    return data;
};

export const assignWooCommerceOrder = async (request: AssignRequest): Promise<APIResponse<void>> => {
    const response = await fetch(`${baseUrl}/woocommerce/assign`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "Authorization": "Bearer " + getAuthToken(),
        },
        body: JSON.stringify(request),
    });
    if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to assign WooCommerce order");
    }
    const data: APIResponse<void> = await response.json();
    return data;
};

export const shuffleWooCommerceOrders = async (request: ShuffleRequest): Promise<APIResponse<void>> => {
    const response = await fetch(`${baseUrl}/woocommerce/shuffle`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "Authorization": "Bearer " + getAuthToken(),
        },
        body: JSON.stringify(request),
    });
    if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to shuffle WooCommerce orders");
    }
    const data: APIResponse<void> = await response.json();
    return data;
};

export const confirmWooCommerceOrder = async (request: CreateOrderSchema): Promise<APIResponse<WooOrder>> => {
    const response = await fetch(`${baseUrl}/woocommerce/confirm`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "Authorization": "Bearer " + getAuthToken(),
        },
        body: JSON.stringify(request),
    });
    if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to confirm WooCommerce order");
    }
    const data: APIResponse<WooOrder> = await response.json();
    return data;
};

export const confirmWooCommerceOrderFromScratch = async (request: CreateOrderSchema): Promise<APIResponse<WooOrder>> => {
    const response = await fetch(`${baseUrl}/woocommerce/confirm-from-scratch`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "Authorization": "Bearer " + getAuthToken(),
        },
        body: JSON.stringify(request),
    });
    if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to confirm WooCommerce order from scratch");
    }
    const data: APIResponse<WooOrder> = await response.json();
    return data;
};

export const dispatchWooCommerceOrder = async (orderID: number): Promise<APIResponse<void>> => {
    const response = await fetch(`${baseUrl}/woocommerce/dispatch/${orderID}`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "Authorization": "Bearer " + getAuthToken(),
        },
    });
    if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to dispatch WooCommerce order");
    }
    const data: APIResponse<void> = await response.json();
    return data;
};

export const exportWooCommerceOrder = async (orderID: number): Promise<APIResponse<void>> => {
    const response = await fetch(`${baseUrl}/woocommerce/export`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "Authorization": "Bearer " + getAuthToken(),
        },
        body: JSON.stringify({ order_ids: [orderID] }),
    });
    if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to export WooCommerce order");
    }
    const data: APIResponse<void> = await response.json();
    return data;
};

export const dispatchWooCommerceOrders = async (orderIDs: number[]): Promise<APIResponse<void>> => {
    const response = await fetch(`${baseUrl}/woocommerce/dispatch`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "Authorization": "Bearer " + getAuthToken(),
        },
        body: JSON.stringify({ order_ids: orderIDs }),
    });
    if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to dispatch WooCommerce orders");
    }
    const data: APIResponse<void> = await response.json();
    return data;
};

export const exportWooCommerceOrders = async (orderIDs: number[]): Promise<APIResponse<void>> => {
    const response = await fetch(`${baseUrl}/woocommerce/export`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "Authorization": "Bearer " + getAuthToken(),
        },
        body: JSON.stringify({ order_ids: orderIDs }),
    });
    if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to export WooCommerce orders");
    }
    const data: APIResponse<void> = await response.json();
    return data;
};

export const refreshWooCommerceStatus = async () => {
    const response = await fetch(`${baseUrl}/woocommerce/update-status`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "Authorization": "Bearer " + getAuthToken(),
        },
    });
    if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to refresh WooCommerce status");
    }
    const data: APIResponse<void> = await response.json();
    return data;
}

export const getNoestStatuses = async (companyId: number): Promise<APIResponse<{ status: string; count: number }[]>> => {
    const response = await fetch(`${baseUrl}/woocommerce/noest/statuses?company_id=${companyId}`, {
        headers: {
            "Authorization": "Bearer " + getAuthToken(),
        },
    });
    if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to load NOEST statuses");
    }
    return response.json();
}

export const refreshNoestStatuses = async (companyId: number): Promise<APIResponse<{
    checked: number;
    with_activity: number;
    updated: number;
}>> => {
    const response = await fetch(`${baseUrl}/woocommerce/noest/refresh-statuses`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "Authorization": "Bearer " + getAuthToken(),
        },
        body: JSON.stringify({ company_id: companyId }),
    });
    if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to refresh NOEST statuses");
    }
    return response.json();
};

export const syncDispatchingOrders = async (): Promise<APIResponse<{
    updated_to_deliviring: number;
    updated_orders: number;
    updated_inventory: number;
    broadcasted: number;
    total_dispaching: number;
}>> => {
    const response = await fetch(`${baseUrl}/woocommerce/sync-dispatching`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "Authorization": "Bearer " + getAuthToken(),
        },
    });
    if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || errorData.error || "Failed to sync dispatching orders");
    }
    const data: APIResponse<{
        updated_to_deliviring: number;
        updated_orders: number;
        updated_inventory: number;
        broadcasted: number;
        total_dispaching: number;
    }> = await response.json();
    return data;
}

export const addOrderHistory = async (request: AddOrderHistoryRequest): Promise<APIResponse<OrderHistory>> => {
    const response = await fetch(`${baseUrl}/woocommerce/create-order-history`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "Authorization": "Bearer " + getAuthToken(),
        },
        body: JSON.stringify(request),
    });
    if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to add order history");
    }
    const data: APIResponse<OrderHistory> = await response.json();
    return data;
}

export const createOrdersFromCSV = async (file: File, company_id: number): Promise<APIResponse<CreateOrdersFromCSVResponse>> => {
  const formData = new FormData();
  formData.append('file', file);

  const response = await fetch(`${baseUrl}/woocommerce/create-from-csv/${company_id}`, {
    method: 'POST',
    headers: {
      'Authorization': 'Bearer ' + getAuthToken(),
    },
    body: formData,
  });

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.message || 'Failed to create orders from CSV');
  }

  const data: APIResponse<CreateOrdersFromCSVResponse> = await response.json();
  return data;
};



export const updateWooCommerceOrder = async (request: UpdateWooOrderSchema): Promise<APIResponse<WooOrder>> => {
  const response = await fetch(`${baseUrl}/woocommerce/update`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": "Bearer " + getAuthToken(),
    },
    body: JSON.stringify(request),
  });
  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.message || "Failed to update WooCommerce order");
  }
  const data: APIResponse<WooOrder> = await response.json();
  return data;
};

export const printDeliveryEmployeeTable = async (request: {
  delivery_employee_id: number;
  delivery_date: string;
}): Promise<void> => {
  const response = await fetch(`${baseUrl}/woocommerce/print-delivery-employee-table`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": "Bearer " + getAuthToken(),
    },
    body: JSON.stringify(request),
  });

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.message || "Failed to print delivery employee table");
  }

  // Get the PDF blob
  const blob = await response.blob();
  
  // Create a URL for the blob
  const url = window.URL.createObjectURL(blob);
  
  // Create a temporary link element
  const link = document.createElement('a');
  link.href = url;
  link.download = 'delivery_table.pdf';
  
  // Append to body, click and remove
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  
  // Clean up the URL
  window.URL.revokeObjectURL(url);
};

export const getYalidineCenter = async (id:string): Promise<APIResponse<CenterListResponse>> => {
  const response = await fetch(`${baseUrl}/woocommerce/stop-desk/${id}`, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
      "Authorization": "Bearer " + getAuthToken(),
    },
  });
  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.message || "Failed to get Yalidine center");
  }
  const data: APIResponse<CenterListResponse> = await response.json();
  return data;
}

export const exchangeWooCommerceOrder = async (request: ExchangeWooOrderSchema): Promise<APIResponse<{
  order: WooOrder;
  return: Return;
  exchange: Exchange;
}>> => {
  const response = await fetch(`${baseUrl}/woocommerce/exchange`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": "Bearer " + getAuthToken(),
    },
    body: JSON.stringify(request),
  });

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.message || "Failed to exchange WooCommerce order");
  }

  const data: APIResponse<{
    order: WooOrder;
    return: Return;
    exchange: Exchange;
  }> = await response.json();
  return data;
};


export const updateWooCommerceOrderStatus = async (request: UpdateWooCommerceOrderStatusRequest): Promise<APIResponse<void>> => {
  const response = await fetch(`${baseUrl}/woocommerce/update-order-status`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": "Bearer " + getAuthToken(),
    },
    body: JSON.stringify(request),
  });
  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.message || "Failed to update WooCommerce order status");
  }
  const data: APIResponse<void> = await response.json();
  return data;
}

export const cloneWooCommerceOrder = async (order: WooOrder): Promise<APIResponse<WooOrder>> => {
  // Map WooOrder to CreateOrderSchema
  // Prefer confirmed_order_items if available, otherwise use line_items
  const itemsToClone = order.confirmed_order_items && order.confirmed_order_items.length > 0
    ? order.confirmed_order_items
    : order.line_items || [];

  const cloneData: CreateOrderSchema = {
    company_id: order.company_id || 0,
    shipping: {
      full_name: order.shipping_name || order.billing_name || "",
      phone_number: order.customer_phone || "",
      phone_number_2: order.customer_phone_2 || undefined,
      address: order.shipping_address_1 || order.billing_address_1 || "",
      city: order.shipping_city || order.billing_city || "",
      state: order.shipping_city || "",
      wilaya: order.woo_shipping?.wilaya_name || "",
      commune: order.woo_shipping?.commune_name || "",
      delivery_id: order.woo_shipping?.delivery_company_id || undefined,
      comments: order.comments || undefined,
    },
    order_items: itemsToClone.map((item) => {
      // Handle ConfirmedOrderItem (has product_variant_id)
      if ('product_variant_id' in item && item.product_variant_id) {
        return {
          product_id: item.product_id || 0,
          product_variant_id: item.product_variant_id,
          discount: 0,
          quantity: item.quantity || 0,
        };
      }
      // Handle WooOrderItem (has variation_id)
      const lineItem = item as any;
      return {
        product_id: lineItem.product_id || 0,
        product_variant_id: lineItem.variation_id || 0,
        discount: 0,
        quantity: lineItem.quantity || 0,
      };
    }).filter(item => item.product_id > 0 && item.product_variant_id > 0), // Filter out invalid items
    total: order.final_price || order.amount || Number(order.total) || 0,
    status: "unconfirmed",
    discount: order.discount || 0,
    taken_by_id: order.taken_by_id || undefined,
    shipping_provider: (order.woo_shipping?.shipping_provider as "yalidine" | "my_companies" | "noest") || "yalidine",
    delivery_type: (order.woo_shipping?.delivery_type as "home" | "stopdesk") || "home",
    selected_commune: order.woo_shipping?.selected_commune || undefined,
    selected_center: order.woo_shipping?.selected_center || undefined,
    first_delivery_cost: order.woo_shipping?.first_delivery_cost || undefined,
    second_delivery_cost: order.woo_shipping?.second_delivery_cost || undefined,
  };

  return confirmWooCommerceOrderFromScratch(cloneData);
}

export const declareEmptyExchange = async (request: DeclareEmptyExchangeRequest): Promise<APIResponse<void>> => {
  const response = await fetch(`${baseUrl}/woocommerce/declare-empty-exchange`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": "Bearer " + getAuthToken(),
    },
    body: JSON.stringify(request),
  });
  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.message || "Failed to declare empty exchange");
  }
  const data: APIResponse<void> = await response.json();
  return data;
}

export const getOrderStatusCount = async (params?: {
  date_from?: string;
  date_to?: string;
  wilaya?: string;
  shipping_provider?: string;
  company_id?: number;
}): Promise<APIResponse<{
  status_counts: { status: string; count: number }[];
  total_orders: number;
  date_from: string;
  date_to: string;
  wilaya?: string;
  shipping_provider?: string;
  company_id?: number;
}>> => {
  const currentToken = localStorage.getItem("token");
  let url = `${baseUrl}/orders/status-count`;
  const queryParams = new URLSearchParams();
  
  if (params?.date_from) queryParams.append('date_from', params.date_from);
  if (params?.date_to) queryParams.append('date_to', params.date_to);
  if (params?.wilaya) queryParams.append('wilaya', params.wilaya);
  if (params?.shipping_provider) queryParams.append('shipping_provider', params.shipping_provider);
  if (params?.company_id) queryParams.append('company_id', params.company_id.toString());
  
  if (queryParams.toString()) {
    url += `?${queryParams.toString()}`;
  }

  const response = await fetch(url, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
      "Authorization": "Bearer " + currentToken,
    },
  });

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.message || "Failed to fetch order status count");
  }

  const data = await response.json();
  return data;
}

export const getManagerOrderStatusCount = async (params?: {
  date_from?: string;
  date_to?: string;
  wilaya?: string;
  shipping_provider?: string;
  company_id?: number;
  manager_id?: number;
}, endpoint: "manager-status-count" | "taken-by-status-count" = "manager-status-count"): Promise<APIResponse<{
  managers: {
    manager_id: number;
    manager_name: string;
    manager_email: string;
    status_counts: { status: string; count: number }[];
    total_orders: number;
  }[];
  date_from: string;
  date_to: string;
  wilaya?: string;
  shipping_provider?: string;
  company_id?: number;
}>> => {
  const currentToken = localStorage.getItem("token");
  let url = `${baseUrl}/orders/${endpoint}`;
  const queryParams = new URLSearchParams();
  
  if (params?.date_from) queryParams.append('date_from', params.date_from);
  if (params?.date_to) queryParams.append('date_to', params.date_to);
  if (params?.wilaya) queryParams.append('wilaya', params.wilaya);
  if (params?.shipping_provider) queryParams.append('shipping_provider', params.shipping_provider);
  if (params?.company_id) queryParams.append('company_id', params.company_id.toString());
  if (params?.manager_id) queryParams.append('manager_id', params.manager_id.toString());
  
  if (queryParams.toString()) {
    url += `?${queryParams.toString()}`;
  }

  const response = await fetch(url, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
      "Authorization": "Bearer " + currentToken,
    },
  });

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.message || "Failed to fetch manager order status count");
  }

  const data = await response.json();
  return data;
};

export const getTakenByOrderStatusCount = (params?: Parameters<typeof getManagerOrderStatusCount>[0]) =>
  getManagerOrderStatusCount(params, "taken-by-status-count");

export interface WooLineItemGroup {
  name: string;
  sku: string;
  total_quantity: number;
  orders_count: number;
}

export interface WooLineItemsSummary {
  orders_count: number;
  total_quantity: number;
  line_items: WooLineItemGroup[];
  start_date: string;
  end_date: string;
}

export const getWooLineItemsSummary = async (params: {
  company_id: number;
  start_date: string;
  end_date: string;
}): Promise<APIResponse<WooLineItemsSummary>> => {
  const currentToken = localStorage.getItem("token");
  const query = new URLSearchParams({
    company_id: String(params.company_id),
    start_date: params.start_date,
    end_date: params.end_date,
  });
  const response = await fetch(
    `${baseUrl}/woocommerce/line-items-summary?${query.toString()}`,
    {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + currentToken,
      },
    }
  );
  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.message || "Failed to fetch line items summary");
  }
  return response.json();
};

export type PackingCheckStatus = "in_progress" | "passed" | "failed";
export type PackingScanOutcome =
  | "match"
  | "unexpected"
  | "over_quantity"
  | "unknown_qr";

export interface PackingExpectedLine {
  product_variant_id: number;
  product_name: string;
  color: string;
  size: number;
  qr_code: string;
  expected_qty: number;
  scanned_qty: number;
  remaining: number;
}

export interface PackingMismatch {
  scan_id: number;
  scanned_code: string;
  outcome: PackingScanOutcome;
  product_variant_id?: number;
}

export interface PackingLastCheck {
  id: number;
  status: PackingCheckStatus;
  user_name: string;
  completed_at?: string | null;
  ip_address: string;
  created_at: string;
}

export interface PackingOrderSummary {
  id: number;
  number: string;
  order_status: string;
  tracking_number: string;
  customer_name: string;
  customer_phone: string;
}

export interface ParcelPackingCheckScan {
  ID: number;
  scanned_code: string;
  product_variant_id?: number | null;
  confirmed_order_item_id?: number | null;
  outcome: PackingScanOutcome;
  voided_at?: string | null;
  voided_by_user_id?: number | null;
  CreatedAt?: string;
}

export interface ParcelPackingCheck {
  ID: number;
  woo_order_id: number;
  company_id: number;
  tracking_number: string;
  status: PackingCheckStatus;
  completed_at?: string | null;
  user_id: number;
  user_type: string;
  user_name: string;
  ip_address: string;
  user_agent: string;
  scans?: ParcelPackingCheckScan[];
  CreatedAt?: string;
}

export interface PackingLookupResponse {
  order: PackingOrderSummary;
  lines: PackingExpectedLine[];
  last_check: PackingLastCheck | null;
}

export interface PackingCheckProgress {
  check: ParcelPackingCheck;
  order: PackingOrderSummary;
  lines: PackingExpectedLine[];
  mismatches: PackingMismatch[];
  ready_to_pass: boolean;
  last_check: PackingLastCheck | null;
  scans: ParcelPackingCheckScan[];
}

async function packingRequest<T>(
  path: string,
  init?: RequestInit
): Promise<APIResponse<T>> {
  const currentToken = localStorage.getItem("token");
  const response = await fetch(`${baseUrl}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer " + currentToken,
    },
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(
      (data as APIResponse<unknown>).message || "Packing check request failed"
    );
  }
  return data as APIResponse<T>;
}

export const lookupPackingCheck = async (params: {
  tracking_number: string;
  company_id: number;
}): Promise<APIResponse<PackingLookupResponse>> => {
  const query = new URLSearchParams({
    tracking_number: params.tracking_number,
    company_id: String(params.company_id),
  });
  return packingRequest<PackingLookupResponse>(
    `/woocommerce/packing-checks/lookup?${query.toString()}`
  );
};

export const startPackingCheck = async (body: {
  tracking_number: string;
  company_id: number;
}): Promise<APIResponse<PackingCheckProgress>> => {
  return packingRequest<PackingCheckProgress>("/woocommerce/packing-checks", {
    method: "POST",
    body: JSON.stringify(body),
  });
};

export const getPackingCheck = async (
  id: number,
  company_id: number
): Promise<APIResponse<PackingCheckProgress>> => {
  return packingRequest<PackingCheckProgress>(
    `/woocommerce/packing-checks/${id}?company_id=${company_id}`
  );
};

export const scanPackingCheck = async (
  id: number,
  company_id: number,
  qr_code: string
): Promise<APIResponse<PackingCheckProgress>> => {
  return packingRequest<PackingCheckProgress>(
    `/woocommerce/packing-checks/${id}/scans?company_id=${company_id}`,
    {
      method: "POST",
      body: JSON.stringify({ qr_code }),
    }
  );
};

export const voidPackingCheckScan = async (
  id: number,
  scan_id: number,
  company_id: number
): Promise<APIResponse<PackingCheckProgress>> => {
  return packingRequest<PackingCheckProgress>(
    `/woocommerce/packing-checks/${id}/scans/${scan_id}?company_id=${company_id}`,
    { method: "DELETE" }
  );
};

export const adjustPackingCheckQuantity = async (
  id: number,
  product_variant_id: number,
  company_id: number,
  quantity: number
): Promise<APIResponse<PackingCheckProgress>> => {
  return packingRequest<PackingCheckProgress>(
    `/woocommerce/packing-checks/${id}/variants/${product_variant_id}?company_id=${company_id}`,
    {
      method: "PATCH",
      body: JSON.stringify({ quantity }),
    }
  );
};

export const completePackingCheck = async (
  id: number,
  company_id: number
): Promise<APIResponse<PackingCheckProgress>> => {
  return packingRequest<PackingCheckProgress>(
    `/woocommerce/packing-checks/${id}/complete?company_id=${company_id}`,
    { method: "POST" }
  );
};

function authToken(): string {
  return localStorage.getItem("token") || "";
}

async function downloadPdfBlob(response: Response, fallbackName: string): Promise<void> {
  if (!response.ok) {
    let message = "Failed to download PDF";
    try {
      const errorData = await response.json();
      message = errorData.message || message;
    } catch {
      // ignore
    }
    throw new Error(message);
  }
  const blob = await response.blob();
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  const disposition = response.headers.get("Content-Disposition");
  const filename =
    disposition?.split("filename=")[1]?.replace(/"/g, "").trim() || fallbackName;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.URL.revokeObjectURL(url);
}

export const getPendingYalidineParcelLabels = async (
  companyId: number
): Promise<APIResponse<PendingYalidineParcelLabelsResponse>> => {
  const response = await fetch(
    `${baseUrl}/woocommerce/yalidine-parcel-labels/pending?company_id=${companyId}`,
    {
      method: "GET",
      headers: {
        Authorization: "Bearer " + authToken(),
      },
    }
  );
  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.message || "Failed to load pending labels");
  }
  return response.json();
};

export const getDownloadedYalidineParcelLabels = async (
  companyId: number
): Promise<APIResponse<DownloadedYalidineParcelLabelsResponse>> => {
  const response = await fetch(
    `${baseUrl}/woocommerce/yalidine-parcel-labels/downloaded?company_id=${companyId}`,
    {
      method: "GET",
      headers: {
        Authorization: "Bearer " + authToken(),
      },
    }
  );
  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.message || "Failed to load downloaded labels");
  }
  return response.json();
};

export const retryParcelLabel = async (
  labelId: number,
  companyId: number
): Promise<APIResponse<YalidineParcelLabel>> => {
  const response = await fetch(
    `${baseUrl}/woocommerce/yalidine-parcel-labels/${labelId}/retry?company_id=${companyId}`,
    {
      method: "POST",
      headers: {
        Authorization: "Bearer " + authToken(),
      },
    }
  );
  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.error?.description || errorData.message || "Failed to retry label upload");
  }
  return response.json();
};

export const retryPendingParcelLabels = async (
  companyId: number
): Promise<APIResponse<{ queued: number }>> => {
  const response = await fetch(
    `${baseUrl}/woocommerce/yalidine-parcel-labels/retry-pending?company_id=${companyId}`,
    {
      method: "POST",
      headers: {
        Authorization: "Bearer " + authToken(),
      },
    }
  );
  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.error?.description || errorData.message || "Failed to restart pending uploads");
  }
  return response.json();
};

export const downloadYalidineParcelLabel = async (
  labelId: number,
  companyId: number
): Promise<void> => {
  const response = await fetch(
    `${baseUrl}/woocommerce/yalidine-parcel-labels/${labelId}/download?company_id=${companyId}`,
    {
      method: "GET",
      headers: {
        Authorization: "Bearer " + authToken(),
      },
    }
  );
  await downloadPdfBlob(response, `yalidine-label-${labelId}.pdf`);
};

export const mergeYalidineParcelLabels = async (
  companyId: number,
  body: MergeYalidineParcelLabelsRequest
): Promise<void> => {
  const response = await fetch(
    `${baseUrl}/woocommerce/yalidine-parcel-labels/merge?company_id=${companyId}`,
    {
      method: "POST",
      headers: {
        Authorization: "Bearer " + authToken(),
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    }
  );
  await downloadPdfBlob(response, "yalidine-labels-merged.pdf");
};
