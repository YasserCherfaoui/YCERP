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

export interface AnalysisRequestItem {
  request_id: number;
  inventory_item_id: number;
  franchise_id: number;
  franchise_name: string;
  product_id: number;
  product_name: string;
  color: string;
  size: number;
  qr_code: string;
  quantity_at_submission: number;
  live_quantity: number;
  requested_quantity: number;
  delta: number;
  has_drift: boolean;
  franchise_note: string;
}

export interface SwapPairGroup {
  franchise_id: number;
  franchise_name: string;
  product_id: number;
  product_name: string;
  minus_items: AnalysisRequestItem[];
  plus_items: AnalysisRequestItem[];
  net_delta: number;
  is_exact_swap: boolean;
}

export interface BulkSurplusItem extends AnalysisRequestItem {
  franchise_count_on_product: number;
}

export interface LedgerQuirkItem extends AnalysisRequestItem {
  ledger_sum: number;
  projection_diff: number;
  has_reversal_entries: boolean;
}

export interface RecentBillIssueSummary {
  bill_issue_id: number;
  entry_bill_id: number;
  franchise_id: number;
  franchise_name: string;
  created_at: string;
  missing_qty: number;
  broken_qty: number;
  extra_qty: number;
}

export interface DiscrepancyAnalysisSummary {
  total_requests: number;
  positive_count: number;
  negative_count: number;
  zero_count: number;
  drifted_count: number;
  total_positive_units: number;
  total_negative_units: number;
  net_units: number;
  swap_pair_count: number;
  bulk_surplus_count: number;
  ledger_quirk_count: number;
  missing_note_count: number;
}

export interface DiscrepancyAnalysisResult {
  summary: DiscrepancyAnalysisSummary;
  swap_pairs: SwapPairGroup[];
  bulk_surpluses: BulkSurplusItem[];
  ledger_quirks: LedgerQuirkItem[];
  zero_delta_requests: AnalysisRequestItem[];
  recent_bill_issues: RecentBillIssueSummary[];
}

export interface InvestigationFinding {
  kind: string;
  severity: "info" | "warning" | "high" | string;
  title: string;
  detail: string;
  occurred_at?: string;
  reference_id?: number;
}

export interface InvestigationManualEdit {
  log_id: number;
  created_at: string;
  transaction_type: string;
  quantity_before: number;
  quantity_change: number;
  quantity_after: number;
  comment: string;
  matches_opposite: boolean;
}

export interface InvestigationBillCheck {
  exit_bill_id: number;
  entry_bill_id?: number;
  created_at: string;
  exit_qty: number;
  entry_qty: number;
  entry_bill_count: number;
  issue_summary: string;
}

export interface RequestInvestigationResult {
  request_id: number;
  franchise_name: string;
  product_name: string;
  qr_code: string;
  quantity_at_submission: number;
  live_quantity: number;
  requested_quantity: number;
  delta: number;
  ledger_sum: number;
  has_reversal_entries: boolean;
  recommendation: string;
  findings: InvestigationFinding[];
  prior_manual_edits: InvestigationManualEdit[];
  swap_candidates: AnalysisRequestItem[];
  bill_checks: InvestigationBillCheck[];
}
