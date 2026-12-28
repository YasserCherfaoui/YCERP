import { baseUrl } from "@/app/constants";
import {
    Inventory,
    InventoryItem,
    InventoryItemTransactionLog,
    PaginatedInventoryTransactionLogsResponse,
    InventoryDiscrepanciesResponse,
    InventorySnapshotResponse,
    InventoryItemBalanceAtResponse,
    InventoryReferenceResponse,
    VariantLocationSummary,
} from "@/models/data/inventory.model";
import { APIResponse } from "@/models/responses/api-response.model";
import { CompanyInventoryItemsResponse, InventoryWithCostResponse } from "@/models/responses/inventory-with-cost.model";
import { UpdateInventoryItemSchema } from "@/schemas/inventory-schema";

export const getCompanyInventory = async (companyId: number): Promise<APIResponse<InventoryWithCostResponse>> => {
    const response = await fetch(`${baseUrl}/company/${companyId}/inventory`, {
        method: 'GET',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
    });

    if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to fetch inventory.");
    }
    const apiResponse: APIResponse<InventoryWithCostResponse> = await response.json();
    return apiResponse;
}

export type CompanyInventoryItemsParams = {
    page?: number;
    limit?: number;
    search?: string;
    sort?: string;
    order?: "asc" | "desc";
    stock?: "out_of_stock" | "broken";
};

export const getCompanyInventoryItems = async (
    companyId: number,
    params: CompanyInventoryItemsParams = {}
): Promise<APIResponse<CompanyInventoryItemsResponse>> => {
    const query = new URLSearchParams();
    if (params.page) query.set("page", String(params.page));
    if (params.limit) query.set("limit", String(params.limit));
    if (params.search) query.set("search", params.search);
    if (params.sort) query.set("sort", params.sort);
    if (params.order) query.set("order", params.order);
    if (params.stock) query.set("stock", params.stock);
    const suffix = query.toString();
    const response = await fetch(
        `${baseUrl}/company/${companyId}/inventory/items${suffix ? `?${suffix}` : ""}`,
        {
            method: "GET",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${localStorage.getItem("token")}`,
            },
        }
    );
    if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to fetch inventory items.");
    }
    return response.json();
};

export const getFranchiseInventoryItems = async (
    franchiseId: number,
    params: CompanyInventoryItemsParams = {}
): Promise<APIResponse<CompanyInventoryItemsResponse>> => {
    const query = new URLSearchParams();
    if (params.page) query.set("page", String(params.page));
    if (params.limit) query.set("limit", String(params.limit));
    if (params.search) query.set("search", params.search);
    if (params.sort) query.set("sort", params.sort);
    if (params.order) query.set("order", params.order);
    if (params.stock) query.set("stock", params.stock);
    const suffix = query.toString();
    const response = await fetch(
        `${baseUrl}/franchise/${franchiseId}/inventory/items${suffix ? `?${suffix}` : ""}`,
        {
            method: "GET",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${localStorage.getItem("token")}`,
            },
        }
    );
    if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to fetch inventory items.");
    }
    return response.json();
};

export const getCompanyVariantLocations = async (
    companyId: number
): Promise<APIResponse<VariantLocationSummary[]>> => {
    const response = await fetch(`${baseUrl}/company/${companyId}/inventory/variant-locations`, {
        method: "GET",
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
    });
    if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to fetch variant locations.");
    }
    return response.json();
};

export const getUserInventory = async (companyId: number): Promise<APIResponse<Inventory>> => {
    const response = await fetch(`${baseUrl}/company/${companyId}/inventory`, {
        method: 'GET',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
    });

    if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to fetch inventory.");
    }
    const apiResponse: APIResponse<Inventory> = await response.json();
    return apiResponse;
}

export const updateCompanyInventoryItem = async (itemID: number, data: UpdateInventoryItemSchema): Promise<APIResponse<InventoryItem>> => {
    const response = await fetch(`${baseUrl}/inventory/item/${itemID}`, {
        method: 'PUT',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify(data)

    });

    if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to update inventory item.");
    }
    const apiResponse: APIResponse<InventoryItem> = await response.json();
    return apiResponse;

}

export const getInventoryItemTransactionLogs = async (
    itemId: number
): Promise<APIResponse<InventoryItemTransactionLog[]>> => {
    const response = await fetch(`${baseUrl}/inventory/item/${itemId}/transactions`, {
        method: 'GET',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
    });

    if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to fetch inventory item transactions.");
    }
    const apiResponse: APIResponse<InventoryItemTransactionLog[]> = await response.json();
    return apiResponse;
}

export const getInventoryItemTransactionLogsPage = async (
    itemId: number,
    limit = 20,
    offset = 0
): Promise<APIResponse<PaginatedInventoryTransactionLogsResponse>> => {
    const params = new URLSearchParams({
        limit: String(limit),
        offset: String(offset),
    });
    const response = await fetch(`${baseUrl}/inventory/item/${itemId}/transactions?${params}`, {
        method: 'GET',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
    });

    if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to fetch inventory item transactions.");
    }
    const apiResponse: APIResponse<PaginatedInventoryTransactionLogsResponse> = await response.json();
    return apiResponse;
}

export const getInventoryReference = async (
    referenceType: string,
    referenceId: number
): Promise<APIResponse<InventoryReferenceResponse>> => {
    const response = await fetch(
        `${baseUrl}/inventory/reference/${encodeURIComponent(referenceType)}/${referenceId}`,
        {
            method: "GET",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${localStorage.getItem("token")}`,
            },
        }
    );
    if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to fetch reference details.");
    }
    return response.json();
};

export const getCompanyInventoryTransactionLogs = async (comapnyID: number): Promise<APIResponse<InventoryItemTransactionLog[]>> => {
    const response = await fetch(`${baseUrl}/inventory/transactions/${comapnyID}`, {
        method: 'GET',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
    });

    if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to fetch inventory transactions.");
    }
    const apiResponse: APIResponse<InventoryItemTransactionLog[]> = await response.json();
    return apiResponse;

}
export const getFranchiseInventoryTransactionLogs = async (franchiseID: number): Promise<APIResponse<InventoryItemTransactionLog[]>> => {
    const response = await fetch(`${baseUrl}/inventory/transactions/franchise/${franchiseID}`, {
        method: 'GET',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
    });

    if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to fetch inventory transactions.");
    }
    const apiResponse: APIResponse<InventoryItemTransactionLog[]> = await response.json();
    return apiResponse;

}

export const getInventoryTotalCost = async (companyId: number): Promise<APIResponse<{ total: number }>> => {
    const response = await fetch(`${baseUrl}/inventory/totals/${companyId}`, {
        method: 'GET',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
    });

    if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to fetch inventory total cost.");
    }
    const apiResponse: APIResponse<{ total: number }> = await response.json();
    return apiResponse;
}

export const getFranchiseInventoryTotalCost = async (franchiseID: number): Promise<APIResponse<{ total_first_price: number, total_franchise_price: number }>> => {
    const response = await fetch(`${baseUrl}/inventory/totals/franchise/${franchiseID}`, {
        method: 'GET',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
    });

    if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to fetch inventory total cost.");
    }
    const apiResponse: APIResponse<{
        total_first_price: number,
        total_franchise_price: number,
    }> = await response.json();
    return apiResponse;
}

export const alignInventoryDiscrepancies = async (
    inventoryId: number,
    itemId?: number
): Promise<APIResponse<{ drift_found: number; aligned: number; no_op: number }>> => {
    const params = new URLSearchParams({
        inventory_id: String(inventoryId),
    });
    if (itemId != null) {
        params.set("item_id", String(itemId));
    }
    const response = await fetch(`${baseUrl}/inventory/audit/discrepancies/align?${params}`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
    });
    if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to align inventory ledger drift.");
    }
    return response.json();
};

export const getInventoryDiscrepancies = async (
    inventoryId: number,
    limit = 10,
    offset = 0
): Promise<APIResponse<InventoryDiscrepanciesResponse>> => {
    const params = new URLSearchParams({
        inventory_id: String(inventoryId),
        limit: String(limit),
        offset: String(offset),
    });
    const response = await fetch(`${baseUrl}/inventory/audit/discrepancies?${params}`, {
        method: "GET",
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
    });
    if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to fetch inventory discrepancies.");
    }
    const apiResponse: APIResponse<InventoryDiscrepanciesResponse> = await response.json();
    return apiResponse;
};

export const getInventorySnapshot = async (
    inventoryId: number,
    date?: string
): Promise<APIResponse<InventorySnapshotResponse>> => {
    const params = new URLSearchParams({
        inventory_id: String(inventoryId),
    });
    if (date) {
        params.set("date", date);
    }
    const response = await fetch(`${baseUrl}/inventory/snapshot?${params}`, {
        method: "GET",
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
    });
    if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to fetch inventory snapshot.");
    }
    return response.json();
};

export const getInventoryItemBalanceAt = async (
    itemId: number,
    at?: string
): Promise<APIResponse<InventoryItemBalanceAtResponse>> => {
    const params = new URLSearchParams();
    if (at) {
        params.set("at", at);
    }
    const query = params.toString();
    const url = query
        ? `${baseUrl}/inventory/item/${itemId}/balance?${query}`
        : `${baseUrl}/inventory/item/${itemId}/balance`;
    const response = await fetch(url, {
        method: "GET",
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
    });
    if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to fetch item balance.");
    }
    return response.json();
};

export const getInventoryByVariant = async (productVariantId: number): Promise<APIResponse<InventoryItem[]>> => {
    const response = await fetch(`${baseUrl}/inventory/variant/${productVariantId}`, {
        method: 'GET',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
    });

    if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to fetch inventory by variant.");
    }
    const apiResponse: APIResponse<InventoryItem[]> = await response.json();
    return apiResponse;
}

export const clearBrokenCounts = async (
    inventoryItemIds: number[]
): Promise<APIResponse<{ cleared: number }>> => {
    const response = await fetch(`${baseUrl}/inventory/broken-count/clear`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
        body: JSON.stringify({ inventory_item_ids: inventoryItemIds }),
    });
    if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to clear broken counts.");
    }
    return response.json();
};


