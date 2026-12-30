import { InventoryItem } from "@/models/data/inventory.model";
import { Product, ProductVariant } from "@/models/data/product.model";

export type StockReconciliationStatus =
  | "pending"
  | "approved"
  | "rejected"
  | "cancelled";

export interface StockReconciliationActor {
  ID: number;
  full_name?: string;
  email?: string;
}

export interface StockReconciliationRequest {
  ID: number;
  CreatedAt: string;
  UpdatedAt: string;
  company_id: number;
  franchise_id: number;
  franchise?: {
    ID: number;
    name: string;
  };
  inventory_id: number;
  inventory_item_id: number;
  inventory_item?: InventoryItem;
  product_id: number;
  product?: Product;
  product_variant_id: number;
  product_variant?: ProductVariant;

  quantity_at_submission: number;
  requested_quantity: number;
  approved_quantity?: number | null;
  quantity_at_approval?: number | null;
  quantity_change?: number | null;
  current_quantity: number;
  has_drift: boolean;

  status: StockReconciliationStatus;
  franchise_note: string;
  admin_note: string;

  submitted_by_franchise_administrator_id: number;
  submitted_by_franchise_administrator?: StockReconciliationActor;
  resolved_by_administrator_id?: number | null;
  resolved_by_administrator?: StockReconciliationActor | null;
  resolved_at?: string | null;
  transaction_log_id?: number | null;
}

export interface StockReconciliationListResponse {
  items: StockReconciliationRequest[];
  total: number;
  page: number;
  limit: number;
  total_pages: number;
}

export interface ListStockReconciliationParams {
  company_id?: number;
  franchise_id?: number;
  inventory_item_id?: number;
  status?: string;
  search?: string;
  page?: number;
  limit?: number;
}

export interface CreateStockReconciliationPayload {
  inventory_item_id: number;
  requested_quantity: number;
  franchise_note: string;
}

export interface UpdateStockReconciliationPayload {
  requested_quantity: number;
  franchise_note: string;
}

export interface ApproveStockReconciliationPayload {
  approved_quantity?: number;
  admin_note?: string;
  acknowledge_drift?: boolean;
}

export interface RejectStockReconciliationPayload {
  admin_note: string;
}

export interface DriftConflictData {
  has_drift: boolean;
  quantity_at_submission: number;
  current_quantity: number;
  requested_quantity: number;
}

export interface BulkActionFailure {
  id: number;
  code: string;
  error: string;
}

export interface BulkActionResult {
  succeeded: number[];
  failed: BulkActionFailure[];
}

export interface BulkApprovePayload {
  request_ids: number[];
  admin_note?: string;
  acknowledge_drift?: boolean;
}

export interface BulkRejectPayload {
  request_ids: number[];
  admin_note: string;
}
