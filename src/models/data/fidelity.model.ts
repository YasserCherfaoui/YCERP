export interface FidelitySettings {
  is_enabled: boolean;
  earn_percent: number;
  min_withdraw_points: number;
  withdraw_step: number;
  shopify_sync_enabled: boolean;
}

export type FidelitySourceType = "sale" | "woo_order" | string;

export interface FidelityLot {
  id: number;
  source_type: FidelitySourceType;
  source_id: number;
  net_amount_dzd: number;
  returned_amount_dzd: number;
  earn_percent_snapshot: number;
  points_earned: number;
  points_available: number;
  points_reserved: number;
  points_redeemed: number;
  points_revoked: number;
  clawback_deducted_dzd: number;
  status: string;
  created_at: string;
}

export interface FidelityCouponAllocation {
  id: number;
  lot_id: number;
  amount_allocated: number;
  lot?: FidelityLot;
}

export type FidelityCouponStatus = "active" | "redeemed" | "voided" | "merged";

export interface FidelityCoupon {
  id: number;
  code: string;
  creator_phone: string;
  amount_dzd: number;
  status: FidelityCouponStatus;
  redeemed_source_type: FidelitySourceType;
  redeemed_source_id: number | null;
  redeemed_by_phone: string;
  redeemed_amount_dzd: number;
  redeemed_at: string | null;
  void_reason: string;
  shopify_sync_status: string;
  shopify_last_error?: string;
  created_at: string;
  allocations?: FidelityCouponAllocation[];
}

export interface FidelityTransaction {
  id: number;
  tx_type: string;
  points_delta: number;
  balance_after: number;
  source_type: FidelitySourceType;
  source_id: number | null;
  note: string;
  created_by_type: string;
  created_at: string;
}

export interface FidelityClawback {
  id: number;
  original_source_type: FidelitySourceType;
  original_source_id: number;
  returned_amount_dzd: number;
  target_points: number;
  revoked_unspent_points: number;
  voided_coupon_points: number;
  cash_deduction_dzd: number;
  reversed_at: string | null;
  created_at: string;
}

export interface FidelityCustomerSummary {
  customer_phone: string;
  balance: number;
  withdrawable: number;
  /** Points held by coupons that are still active. */
  reserved: number;
  settings: FidelitySettings;
  lots: FidelityLot[] | null;
  coupons: FidelityCoupon[] | null;
  transactions: FidelityTransaction[] | null;
  clawbacks: FidelityClawback[] | null;
}

/** What a return does to the customer's points and to the cash handed back. */
export interface FidelitySettlement {
  used_coupon: boolean;
  discount_share: number;
  gross_cash_refund: number;
  revoked_unspent: number;
  voided_coupon_points: number;
  voided_coupons: { code: string; amount_dzd?: number }[] | null;
  cash_deduction_dzd: number;
  net_cash_refund: number;
  coupon_points_returned: number;
  coupon_creator_phone?: string;
}

export interface FidelityReturnLine {
  product_variant_id: number;
  quantity: number;
  discount?: number;
}

export interface FidelityReturnPreviewRequest {
  sale_id?: number;
  woo_order_id?: number;
  return_items?: FidelityReturnLine[];
  cost?: number;
  exchange_items?: FidelityReturnLine[];
  exchange_discount?: number;
}
