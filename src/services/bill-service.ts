import { baseUrl } from "@/app/constants";
import { BillIssue, BillIssueLockStatus, CompanyExitBillsList, ExitBill, GetCompanyExitBillsParams } from "@/models/data/bill.model";
import { FranchisePayment } from "@/models/data/franchise.model";
import type { APIError } from "@/models/responses/api-response.model";
import { APIResponse } from "@/models/responses/api-response.model";
import { CreateExitBillSchema, CreateFranchisePayment, PrepareExitBillSchema, UpdateExitBillSchema } from "@/schemas/bill";

export const createExitBill = async (data: CreateExitBillSchema): Promise<APIResponse<ExitBill>> => {
    const response = await fetch(`${baseUrl}/bills/exit`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify(data)
    });

    if (!response.ok) {
        const errorData = await response.json();
        const err = new Error(errorData.message || "Failed to create exit bill.") as Error & {
            apiError?: APIError;
        };
        if (errorData.error) {
            err.apiError = errorData.error as APIError;
        }
        throw err;
    }

    const apiResponse: APIResponse<ExitBill> = await response.json();
    return apiResponse;

}

/** Max page size allowed by the API (`utils.ParseLimit`). */
export const COMPANY_EXIT_BILLS_MAX_LIMIT = 200;

export const getCompanyExitBills = async (
    companyID: number,
    options?: GetCompanyExitBillsParams
): Promise<APIResponse<CompanyExitBillsList>> => {
    const params = new URLSearchParams();
    if (options?.status) {
        params.set("status", options.status);
    }
    if (options?.franchise_id != null) {
        params.set("franchise_id", String(options.franchise_id));
    }
    if (options?.start_date) {
        params.set("start_date", options.start_date);
    }
    if (options?.end_date) {
        params.set("end_date", options.end_date);
    }
    if (options?.search) {
        params.set("search", options.search);
    }
    params.set("page", String(options?.page ?? 1));
    params.set("limit", String(options?.limit ?? 10));
    const query = params.toString();
    const response = await fetch(
        `${baseUrl}/bills/exit/company/${companyID}?${query}`,
        {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        }
    );

    if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to fetch exit bills.");
    }

    const apiResponse: APIResponse<CompanyExitBillsList> = await response.json();
    return apiResponse;

}

export const prepareExitBill = async (
    exitBillID: number,
    data: PrepareExitBillSchema
): Promise<APIResponse<ExitBill>> => {
    const response = await fetch(`${baseUrl}/bills/exit/${exitBillID}/prepare`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify(data)
    });

    if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to prepare exit bill.");
    }

    const apiResponse: APIResponse<ExitBill> = await response.json();
    return apiResponse;
}

export const removeExitBill = async (billID: number): Promise<APIResponse<void>> => {
    const response = await fetch(`${baseUrl}/bills/exit/${billID}`, {
        method: 'DELETE',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
    });

    if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to remove exit bill.");
    }

    const apiResponse: APIResponse<void> = await response.json();
    return apiResponse;

}

export const deleteEntryBill = async (billID: number): Promise<APIResponse<void>> => {
    const response = await fetch(`${baseUrl}/bills/entry/${billID}`, {
        method: 'DELETE',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
    });

    if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to remove entry bill.");
    }

    const apiResponse: APIResponse<void> = await response.json();
    return apiResponse;

}

export const recordFranchisePayment = async (data: CreateFranchisePayment): Promise<APIResponse<FranchisePayment>> => {
    const response = await fetch(`${baseUrl}/franchises/payments`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify(data)
    });

    if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to record franchise payment.");
    }

    const apiResponse: APIResponse<any> = await response.json();
    return apiResponse;
}

export const downloadExitBillPDF = async (exitBillID: number): Promise<void> => {
    try {
        const response = await fetch(`${baseUrl}/bills/exit/${exitBillID}/print`, {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.message || "Failed to download exit bill PDF.");
        }

        // Convert the response to a blob
        const blob = await response.blob();
        
        // Create a URL for the blob
        const url = window.URL.createObjectURL(blob);
        
        // Open the PDF in a new tab
        const newWindow = window.open(url, '_blank');
        
        if (!newWindow) {
            throw new Error("Popup blocked. Please allow popups for this site.");
        }
        
        // Trigger the print dialog once the PDF is loaded
        newWindow.addEventListener('load', () => {
            newWindow.print();
        });
        
        // Clean up the URL object after a delay to ensure the PDF has loaded
        setTimeout(() => {
            window.URL.revokeObjectURL(url);
        }, 1000);
    } catch (error) {
        console.error("Error printing exit bill PDF:", error);
        throw error;
    }
};

export const updateExitBill = async (data: UpdateExitBillSchema): Promise<APIResponse<ExitBill>> => {
    const response = await fetch(`${baseUrl}/bills/exit`, {
        method: 'PUT',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify(data)
    });

    if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to update exit bill.");
    }

    const apiResponse: APIResponse<ExitBill> = await response.json();
    return apiResponse;
}

export const getBillIssueLockStatus = async (): Promise<APIResponse<BillIssueLockStatus>> => {
    const response = await fetch(`${baseUrl}/bills/issues/lock-status`, {
        method: 'GET',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
    });

    if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || "Failed to fetch bill issue lock status.");
    }

    return response.json();
};

export const getPendingBillIssues = async (): Promise<APIResponse<BillIssue[]>> => {
    const response = await fetch(`${baseUrl}/bills/issues/pending`, {
        method: 'GET',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
    });

    if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || "Failed to fetch pending bill issues.");
    }

    return response.json();
};

export interface ApproveBillIssuePayload {
    admin_note: string;
    missing_resolution?: "leave_deducted" | "restore_company";
    extra_resolution?: "ignore" | "keep_franchise_only" | "keep_and_deduct_company";
    record_broken_items?: boolean;
}

export const approveBillIssue = async (
    billIssueID: number,
    payload: ApproveBillIssuePayload | string
): Promise<APIResponse<BillIssue>> => {
    const body = typeof payload === "string" ? { admin_note: payload } : payload;
    const response = await fetch(`${baseUrl}/bills/issues/${billIssueID}/approve`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify(body)
    });

    if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || "Failed to approve bill issue.");
    }

    return response.json();
};

export const rejectBillIssue = async (billIssueID: number, adminNote: string): Promise<APIResponse<BillIssue>> => {
    const response = await fetch(`${baseUrl}/bills/issues/${billIssueID}/reject`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({ admin_note: adminNote })
    });

    if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || "Failed to reject bill issue.");
    }

    return response.json();
};

