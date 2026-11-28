import { Franchise } from "@/models/data/franchise.model";
import { Product, ProductPack } from "@/models/data/product.model";
import {
  bogoEligibleForFranchiseSale,
  combinableEligibleForFranchiseSale,
  computeCompanyCartTotals,
  computeFranchiseCartTotals,
  InventoryRowForPair,
  pairableEligibleForFranchiseSale,
  SaleLineForPair,
} from "@/utils/pricing-utils";

/**
 * Normalizes an Algerian mobile number to Djezzy's 12-digit MSISDN ("2137XXXXXXXX").
 * Returns { msisdn, isDjezzy } matching backend/djezzy/msisdn.go.
 */
export function normalizeDjezzyMsisdn(raw?: string | null): {
  msisdn: string;
  isDjezzy: boolean;
} {
  if (!raw) return { msisdn: "", isDjezzy: false };
  const digits = raw.replace(/\D/g, "");
  let s = digits;
  if (s.startsWith("00213") && s.length === 14) {
    s = s.slice(2);
  } else if (s.startsWith("2130") && s.length === 13) {
    s = "213" + s.slice(4);
  } else if (s.startsWith("213") && s.length === 12) {
    // already 213XXXXXXXXX
  } else if (s.startsWith("0") && s.length === 10) {
    s = "213" + s.slice(1);
  } else if (s.length === 9) {
    s = "213" + s;
  } else {
    return { msisdn: "", isDjezzy: false };
  }
  if (s.length !== 12 || !s.startsWith("2137")) {
    return { msisdn: s, isDjezzy: false };
  }
  return { msisdn: s, isDjezzy: true };
}

/**
 * Computes the 30% Djezzy Student CAMPUCE discount on a combined non-promo
 * subtotal, rounding the post-discount subtotal to the nearest 100 DZD (half-up).
 * Matches backend/djezzy/pricing.go exactly.
 */
export function computeDjezzyDiscount(nonPromoSubtotal: number): {
  roundedAfter: number;
  discount: number;
} {
  if (nonPromoSubtotal <= 0) {
    return { roundedAfter: 0, discount: 0 };
  }
  let roundedAfter = Math.floor((nonPromoSubtotal * 70 + 5000) / 10000) * 100;
  if (roundedAfter < 0) roundedAfter = 0;
  if (roundedAfter > nonPromoSubtotal) roundedAfter = nonPromoSubtotal;
  return {
    roundedAfter,
    discount: nonPromoSubtotal - roundedAfter,
  };
}

/**
 * Sums non-promo units in a Company / Moderator POS cart (excluding multi-packs,
 * single-product packs, products with promo_price > 0, custom price edits, and per-line discounts).
 */
export function computeCompanyNonPromoSubtotal(
  saleItems: SaleLineForPair[],
  inventoryItems: InventoryRowForPair[],
  multiPacks: ProductPack[]
): number {
  const cart = computeCompanyCartTotals(saleItems, inventoryItems, multiPacks);
  let nonPromoSubtotal = 0;
  for (let i = 0; i < saleItems.length; i++) {
    const item = saleItems[i];
    const inv = inventoryItems.find(
      (x) => x.product_variant_id === item.product_variant_id
    );
    if (!inv) continue;
    const remQty = cart.multi.remainingSaleItems[i]?.quantity ?? 0;
    if (remQty <= 0 || cart.singlePack.activeProductIds.has(inv.product_id)) {
      continue;
    }
    const p = inv.product;
    const hasPromoPrice = Boolean(p?.promo_price && p.promo_price > 0);
    const isCustomDiscounted =
      (p != null && item.price !== p.price) || (item.discount ?? 0) > 0;
    if (!hasPromoPrice && !isCustomDiscounted) {
      nonPromoSubtotal += item.price * remQty;
    }
  }
  return nonPromoSubtotal;
}

/**
 * Sums non-promo units in a Franchise POS cart (excluding multi-packs, single-packs,
 * combinable, pairable, BOGO, products with promo_price > 0, and custom discounts).
 */
export function computeFranchiseNonPromoSubtotal(
  saleItems: SaleLineForPair[],
  inventoryItems: InventoryRowForPair[],
  franchise: Franchise,
  multiPacks: ProductPack[]
): number {
  const cart = computeFranchiseCartTotals(
    saleItems,
    inventoryItems,
    franchise,
    multiPacks
  );
  const co = franchise.company;
  let nonPromoSubtotal = 0;

  for (let i = 0; i < saleItems.length; i++) {
    const item = saleItems[i];
    const inv = inventoryItems.find(
      (x) => x.product_variant_id === item.product_variant_id
    );
    if (!inv) continue;
    const remQty = cart.multi.remainingSaleItems[i]?.quantity ?? 0;
    if (remQty <= 0) continue;

    const p = inv.product;
    const pid = inv.product_id;
    const totalQty = pid != null ? cart.remainingProductTotalQty[pid] ?? 0 : 0;

    if (pid != null && cart.singlePack.activeProductIds.has(pid)) continue;
    if (cart.combTotals.active && combinableEligibleForFranchiseSale(franchise, co, p)) continue;
    if (cart.pairTotals.active && pairableEligibleForFranchiseSale(franchise, co, p)) continue;
    if (bogoEligibleForFranchiseSale(franchise, co, p, totalQty)) continue;

    const hasPromoPrice = Boolean(p?.promo_price && p.promo_price > 0);
    const isCustomDiscounted =
      (p != null && item.price !== p.price) || (item.discount ?? 0) > 0;
    if (!hasPromoPrice && !isCustomDiscounted) {
      nonPromoSubtotal += item.price * remQty;
    }
  }
  return nonPromoSubtotal;
}

/**
 * Sums non-promo confirmed order items (products without promo_price > 0).
 */
export function computeOrderNonPromoSubtotal(
  orderItems: Array<{ product_variant_id: number; quantity: number }>,
  resolveProductByVariantId: (variantId: number) => Product | undefined
): number {
  let nonPromoSubtotal = 0;
  for (const item of orderItems) {
    if (!item.product_variant_id || (item.quantity ?? 0) <= 0) continue;
    const product = resolveProductByVariantId(item.product_variant_id);
    if (!product) continue;
    if (product.promo_price != null && product.promo_price > 0) continue;
    nonPromoSubtotal += (product.price ?? 0) * item.quantity;
  }
  return nonPromoSubtotal;
}
