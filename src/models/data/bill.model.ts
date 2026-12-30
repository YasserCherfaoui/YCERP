import { Company } from "./company.model";
import { Franchise } from "./franchise.model";
import { ProductVariant } from "./product.model";

export type ExitBillStatus = "pending" | "preparing" | "prepared";

export type BillItem = {
    product_variant_id: number;
    quantity: number;
    qr_code: string;
    variant_name: string;
    price: number;
}

export type ExitBill = {
    ID: number;
    CreatedAt: string;
    UpdatedAt: string;
    DeletedAt?: string;
    franchise_id: number;
    franchise?: Franchise;
    company_id: number;
    company?: Company;
    bill_items: Array<BillItemModel>;
    franchise_total_amount: number;
    company_total_amount: number;
    cogs: number;
    status: ExitBillStatus | string;
    entry_bill?:EntryBill;
}

export type CompanyExitBillsPagination = {
    page: number;
    limit: number;
    total: number;
    total_pages: number;
};

export type CompanyExitBillsList = {
    bills: ExitBill[];
    pagination: CompanyExitBillsPagination;
};

export type GetCompanyExitBillsParams = {
    status?: ExitBillStatus | string;
    franchise_id?: number;
    start_date?: string;
    end_date?: string;
    search?: string;
    page?: number;
    limit?: number;
};

export type BillItemModel = {
    /** Prefer lowercase; API often returns GORM `ID`. */
    id?: number;
    ID?: number;
    CreatedAt: string;
    UpdatedAt: string;
    DeletedAt?: string;
    exit_bill_id?: number;
    entry_bill_id?: number;
    missing_bill_id?: number;
    broken_bill_id?: number;
    product_variant: ProductVariant;
    product_variant_id: number;
    quantity: number;
    franchise_price?: number;
    first_price?: number;
}

export type EntryBill = {
    ID: number;
    CreatedAt: string;
    UpdatedAt: string;
    DeletedAt?: string;
    franchise_id: number;
    franchise?: Franchise;
    company_id: number;
    company?: Company;
    exit_bill_id: number;
    exit_bill?: ExitBill;
    confirmed_bill_items: Array<BillItemModel>;
    bill_issue?: BillIssue;
    total: number;

}

export type BillIssueStatus = "pending_approval" | "approved" | "rejected";

export type BillIssueMissingResolution = "leave_deducted" | "restore_company";

export type BillIssueExtraResolution =
    | "ignore"
    | "keep_franchise_only"
    | "keep_and_deduct_company";

export type BillIssue = {
    ID: number;
    CreatedAt: string;
    UpdatedAt: string;
    DeletedAt?: string;
    entry_bill_id: number;
    entry_bill?: EntryBill;
    status?: BillIssueStatus | string;
    reviewed_by_admin_id?: number;
    reviewed_at?: string;
    admin_note?: string;
    missing_resolution?: BillIssueMissingResolution | string;
    extra_resolution?: BillIssueExtraResolution | string;
    broken_recorded?: boolean;
    missing_items: Array<BillItemModel>;
    broken_items: Array<BillItemModel>;
    extra_items: Array<BillItemModel>;
}

export type PendingFranchiseSummary = {
    franchise_id: number;
    franchise_name: string;
    pending_count: number;
};

export type BillIssueLockStatus = {
    locked: boolean;
    franchise_id?: number;
    pending_count: number;
    pending_franchises?: PendingFranchiseSummary[];
    contact_phone: string;
    whatsapp_url: string;
};