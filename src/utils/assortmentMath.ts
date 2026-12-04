import type {
  AssortmentCategoryAllocation,
  Language,
  Product,
  Promotion,
} from '../types';

export const WEIGHT_OPTIONS_KG: number[] = [
  1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5, 5.5, 6,
];

function parsePromotionBoundaryMs(value: string | null | undefined, isEndBoundary: boolean): number | null {
  if (!value || typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    const iso = isEndBoundary ? `${trimmed}T23:59:59.999Z` : `${trimmed}T00:00:00.000Z`;
    const parsed = Date.parse(iso);
    return Number.isFinite(parsed) ? parsed : null;
  }
  const parsed = Date.parse(trimmed);
  return Number.isFinite(parsed) ? parsed : null;
}

export type PromotionScheduleStatus = 'active' | 'inactive' | 'scheduled' | 'expired';

export function getPromotionScheduleStatus(
  promo: Promotion,
  now = new Date()
): PromotionScheduleStatus {
  if (!promo.is_active) return 'inactive';
  const nowMs = now.getTime();
  const startMs = parsePromotionBoundaryMs(promo.start_date, false);
  const endMs = parsePromotionBoundaryMs(promo.end_date, true);
  if (startMs !== null && nowMs < startMs) return 'scheduled';
  if (endMs !== null && nowMs > endMs) return 'expired';
  return 'active';
}

export function isPromotionCurrentlyValid(promo: Promotion, now = new Date()): boolean {
  return getPromotionScheduleStatus(promo, now) === 'active';
}

export function getActivePromotionForProduct(
  product: Product,
  promotions: Promotion[]
): Promotion | null {
  const now = new Date();
  const matching = promotions.filter((promo) => {
    if (!isPromotionCurrentlyValid(promo, now)) return false;
    const inProductList = promo.product_ids?.includes(product.id) ?? false;
    const inTargetCategory = promo.target_category_id === product.category_id;
    return inProductList || inTargetCategory;
  });
  if (matching.length === 0) return null;
  // Return highest discount first
  return matching.sort((a, b) => (b.discount_percentage ?? 0) - (a.discount_percentage ?? 0))[0];
}

export function getEffectivePricePerKg(
  product: Product,
  promotions: Promotion[]
): { pricePerKg: number; originalPricePerKg: number; activePromo: Promotion | null } {
  const promo = getActivePromotionForProduct(product, promotions);
  const base = Number(product.price_per_kg) || 0;
  if (!promo) {
    return { pricePerKg: base, originalPricePerKg: base, activePromo: null };
  }
  if (promo.promotional_price !== null && promo.promotional_price > 0 && promo.promotional_price < base) {
    return {
      pricePerKg: Number(promo.promotional_price),
      originalPricePerKg: base,
      activePromo: promo,
    };
  }
  if (promo.discount_percentage !== null && promo.discount_percentage > 0) {
    const discounted = Math.round(base * (1 - promo.discount_percentage / 100) * 100) / 100;
    return {
      pricePerKg: discounted,
      originalPricePerKg: base,
      activePromo: promo,
    };
  }
  return { pricePerKg: base, originalPricePerKg: base, activePromo: null };
}

export function getEffectiveUnitPrice(
  product: Product,
  promotions: Promotion[]
): { unitPrice: number; originalUnitPrice: number; activePromo: Promotion | null } {
  const promo = getActivePromotionForProduct(product, promotions);
  const base = Number(product.unit_price) || 0;
  if (!promo) {
    return { unitPrice: base, originalUnitPrice: base, activePromo: null };
  }
  if (promo.discount_percentage !== null && promo.discount_percentage > 0) {
    const discounted = Math.round(base * (1 - promo.discount_percentage / 100) * 100) / 100;
    return { unitPrice: discounted, originalUnitPrice: base, activePromo: promo };
  }
  return { unitPrice: base, originalUnitPrice: base, activePromo: null };
}

export function calculateWeightPriceMad(pricePerKg: number, weightGrams: number): number {
  return Math.round(((pricePerKg * weightGrams) / 1000) * 100) / 100;
}

/**
 * Distributes totalGrams equally across selected category IDs using 50g-aligned steps
 * when possible, guaranteeing the sum of all allocations equals totalGrams.
 */
export function distributeWeightEqually(
  totalGrams: number,
  categoryIds: string[]
): Record<string, number> {
  const result: Record<string, number> = {};
  if (categoryIds.length === 0) return result;

  const count = categoryIds.length;
  const totalSteps = Math.floor(totalGrams / 50);
  const baseSteps = Math.floor(totalSteps / count);
  let remainderSteps = totalSteps % count;
  const exactRemainderGrams = totalGrams - totalSteps * 50;

  categoryIds.forEach((catId, index) => {
    let grams = baseSteps * 50;
    if (remainderSteps > 0) {
      grams += 50;
      remainderSteps -= 1;
    }
    if (index === 0 && exactRemainderGrams > 0) {
      grams += exactRemainderGrams;
    }
    result[catId] = grams;
  });

  return result;
}

export function formatWeight(grams: number, language: Language): string {
  if (grams >= 1000) {
    const kg = grams / 1000;
    const formatted = Number.isInteger(kg) ? kg.toString() : kg.toFixed(2).replace(/\.?0+$/, '');
    return language === 'ar' ? `${formatted} كلغ` : `${formatted} kg`;
  }
  return language === 'ar' ? `${grams} غ` : `${grams}g`;
}

export function formatMad(amount: number, language: Language): string {
  const clean = Number.isInteger(amount) ? amount.toString() : amount.toFixed(2).replace(/\.00$/, '');
  return language === 'ar' ? `${clean} د.م` : `${clean} DH`;
}

export function getCategoryAllocatedTotal(alloc: AssortmentCategoryAllocation): number {
  return alloc.items.reduce((sum, item) => sum + item.weightGrams, 0);
}

export function isAssortmentComplete(
  totalWeightGrams: number,
  allocations: AssortmentCategoryAllocation[]
): boolean {
  if (allocations.length === 0) return false;
  const allocatedSum = allocations.reduce((s, c) => s + c.allocatedGrams, 0);
  if (allocatedSum !== totalWeightGrams) return false;
  return allocations.every(
    (cat) => cat.allocatedGrams > 0 && getCategoryAllocatedTotal(cat) === cat.allocatedGrams
  );
}
