import { Company } from "@/models/data/company.model";
import { Exchange } from "@/models/data/exchange.model";
import { Franchise } from "@/models/data/franchise.model";
import { ProductVariant } from "./product.model";
import { Sale } from "./sale.model";

export interface Return {
    ID: number;
    CreatedAt: string;
    UpdatedAt: string;
    DeletedAt: string | null;
    sale_id: number | null;
    order_id: number | null;
    company_id: number | null;
    franchise_id: number | null;
    origin_franchise_id?: number | null;

    sale: Sale | null;
    // order: Order | null;
    company: Company | null;
    franchise: Franchise | null;
    origin_franchise?: Franchise | null;
    reason: string;
    type: string;
    comment: string;
    cost: number;
    amount: number;
    previous_discount: number;
    fidelity_cash_deduction?: number;
    fidelity_coupon_refund?: number;
    total: number;
    items: ReturnItem[];
    exchange: Exchange | null;
}

export interface ReturnItem {
    ID: number;
    CreatedAt: string;
    UpdatedAt: string;
    DeletedAt: string | null;
    return_id: number;
    product_variant_id: number;
    product_variant: ProductVariant | null;
    franchise_price?: number | null;
    return_price?: number | null;
    quantity: number;
}

export interface CrossFranchiseSaleItem {
    product_variant_id: number;
    product_name: string;
    color: string;
    size: number;
    qr_code: string;
    sold_quantity: number;
    already_returned_quantity: number;
    remaining_quantity: number;
    price: number;
    discount: number;
}

export interface CrossFranchiseSale {
    id: number;
    created_at: string;
    origin_franchise_id: number;
    origin_franchise_name: string;
    amount: number;
    discount: number;
    total: number;
    fidelity_coupon_code?: string;
    fidelity_discount: number;
    items: CrossFranchiseSaleItem[];
}