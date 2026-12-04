import type {
  CartItem,
  FavoriteOrder,
  LocalOrderRecord,
  OccasionTag,
  Product,
  Promotion,
} from '../types';
import {
  calculateWeightPriceMad,
  getEffectivePricePerKg,
  getEffectiveUnitPrice,
} from './assortmentMath';

export const MAX_IMAGE_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB
export const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
]);
export const ALLOWED_IMAGE_EXTENSIONS = new Set(['jpg', 'jpeg', 'png', 'webp']);

const OCCASION_SET = new Set<OccasionTag>([
  'Family',
  'Ramadan',
  'Office',
  'Wedding',
  'Party',
  'Personal',
]);

const ORDER_STATUS_SET = new Set([
  'draft',
  'whatsapp_handoff',
  'confirmed',
  'preparing',
  'ready',
  'delivered',
  'cancelled',
]);

const LANGUAGE_SET = new Set(['fr', 'ar', 'en']);

/**
 * Strips ASCII control characters (including CR/LF/null bytes) and bounds length
 * for single-line text fields.
 */
export function sanitizeSingleLine(value: string, maxLength = 160): string {
  return value
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength);
}

/**
 * Strips dangerous control characters while preserving intentional newlines
 * for multi-line descriptions, ingredients, and order notes.
 */
export function sanitizeMultiline(value: string, maxLength = 800): string {
  return value
    .replace(/\r\n/g, '\n')
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim()
    .slice(0, maxLength);
}

/**
 * Normalizes a URL-safe slug to lowercase alphanumeric + hyphens.
 */
export function sanitizeSlug(value: string, fallback = 'item'): string {
  const cleaned = value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 80);
  return cleaned || fallback;
}

/**
 * Clamps an unknown numeric value to [min, max], returning fallback if non-finite.
 */
export function clampFiniteNumber(
  value: unknown,
  min: number,
  max: number,
  fallback: number
): number {
  const num = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, num));
}

/**
 * Validates standard email formatting without permissive characters that could inject
 * query/header parameters into `mailto:` URIs (`?`, `&`, `=`, `/`, `#`, `%`, control chars).
 */
export function isValidEmail(email: string): boolean {
  const trimmed = email.trim();
  if (!trimmed || trimmed.length > 254) return false;
  if (/[\u0000-\u001F\u007F\s/?#&=%\\,;:"'<>()[\]]/.test(trimmed)) return false;
  return /^[A-Za-z0-9.!#$'*+/=?^_`{|}~-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+$/.test(trimmed) &&
    !/[/?#&=]/.test(trimmed);
}

/**
 * Builds a verified `mailto:` URI free of injected headers/query parameters,
 * returning an empty string if the email is missing or invalid.
 */
export function buildMailtoHref(email?: string | null): string {
  if (typeof email !== 'string') return '';
  const trimmed = email.trim();
  if (!isValidEmail(trimmed)) return '';
  return `mailto:${trimmed}`;
}

/**
 * Allows only safe image URLs:
 * - Relative local asset paths starting with `/` (rejecting `//`, `..`, backslashes, and encoded traversal)
 * - Explicit `https:` URLs (`http:` permitted only on loopback hosts for local dev)
 * - Raster base64 data URLs (`image/jpeg`, `image/png`, `image/webp`, `image/gif`), blocking SVG scripts
 */
export function isSafeImageSrc(src?: string | null): boolean {
  if (typeof src !== 'string') return false;
  const trimmed = src.trim();
  if (!trimmed || trimmed.length > 7_000_000) return false;
  // eslint-disable-next-line no-control-regex
  if (/[\u0000-\u001F\u007F]/.test(trimmed)) return false;

  if (trimmed.startsWith('/')) {
    if (
      trimmed.startsWith('//') ||
      trimmed.includes('\\') ||
      trimmed.includes('..') ||
      /%2e|%2f|%5c/i.test(trimmed)
    ) {
      return false;
    }
    return true;
  }

  if (/^data:image\/(jpeg|jpg|png|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) {
    return true;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.username || parsed.password) return false;
    if (parsed.protocol === 'https:') return true;
    return (
      parsed.protocol === 'http:' &&
      (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1')
    );
  } catch {
    return false;
  }
}

const EXT_TO_MIME: Record<string, 'image/jpeg' | 'image/png' | 'image/webp'> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
};

/**
 * Resolves a canonical storage MIME type (`image/jpeg`, `image/png`, `image/webp`)
 * from a File's MIME type and extension, returning null for unsupported formats.
 */
export function resolveImageMimeType(
  file: File
): 'image/jpeg' | 'image/png' | 'image/webp' | null {
  if (!file || typeof file.name !== 'string') return null;
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  if (!ALLOWED_IMAGE_EXTENSIONS.has(ext)) return null;

  const rawMime = (file.type || '').toLowerCase().trim();
  if (!rawMime) {
    return EXT_TO_MIME[ext] ?? null;
  }
  if (rawMime === 'image/jpg' || rawMime === 'image/pjpeg') {
    return 'image/jpeg';
  }
  if (ALLOWED_IMAGE_MIME_TYPES.has(rawMime)) {
    return rawMime as 'image/jpeg' | 'image/png' | 'image/webp';
  }
  return null;
}

/**
 * Validates uploaded image files by MIME allowlist, extension allowlist, and size ceiling.
 * Rejects SVG (`image/svg+xml`) and non-image payloads that can execute active content.
 */
export function validateImageUploadFile(file: File): { valid: boolean; error?: string } {
  if (!file || typeof file.name !== 'string') {
    return { valid: false, error: 'Fichier image invalide.' };
  }
  if (file.size <= 0) {
    return { valid: false, error: 'Le fichier image est vide.' };
  }
  if (file.size > MAX_IMAGE_UPLOAD_BYTES) {
    return {
      valid: false,
      error: 'L’image dépasse la taille maximale autorisée (5 Mo).',
    };
  }
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  if (!ALLOWED_IMAGE_EXTENSIONS.has(ext)) {
    return {
      valid: false,
      error: 'Extension de fichier non autorisée (.jpg, .jpeg, .png, .webp).',
    };
  }
  if (!resolveImageMimeType(file)) {
    return {
      valid: false,
      error: 'Format non autorisé. Utilisez uniquement JPG, PNG ou WebP.',
    };
  }
  return { valid: true };
}

/**
 * Extracts a human-readable message from standard Errors as well as plain Supabase
 * PostgrestError / StorageError objects (`{ message, code, details, hint }`).
 */
export function extractErrorMessage(err: unknown, fallback: string): string {
  if (!err) return fallback;

  let rawMessage = '';
  let code = '';
  let details = '';

  if (err instanceof Error) {
    rawMessage = err.message || '';
  } else if (typeof err === 'object') {
    const obj = err as Record<string, unknown>;
    if (typeof obj.message === 'string') rawMessage = obj.message;
    if (typeof obj.code === 'string') code = obj.code;
    if (typeof obj.details === 'string') details = obj.details;
  } else if (typeof err === 'string') {
    rawMessage = err;
  }

  const trimmed = rawMessage.trim();
  if (!trimmed) return fallback;

  if (code === '42501' || /row-level security/i.test(trimmed)) {
    return 'Accès refusé par la sécurité Supabase (RLS). Vérifiez que ce compte est enregistré comme administrateur.';
  }
  if (/bucket not found/i.test(trimmed)) {
    return 'Bucket de stockage Supabase introuvable. Exécutez la configuration Storage dans supabase/schema.sql.';
  }
  if (code === 'PGRST204' || code === '42703') {
    return `Schéma Supabase incomplet (${trimmed}). Exécutez la migration 20261204_image_first_promotions.sql.`;
  }

  return details && !trimmed.includes(details) && details.length < 140
    ? `${trimmed} (${details})`
    : trimmed;
}

/**
 * Validates and normalizes an individual or assortment CartItem from untrusted storage/UI.
 */
export function sanitizeCartItem(raw: unknown): CartItem | null {
  if (!raw || typeof raw !== 'object') return null;
  const candidate = raw as Record<string, unknown>;
  const id = typeof candidate.id === 'string' ? sanitizeSingleLine(candidate.id, 100) : '';
  if (!id) return null;

  const quantity = Math.round(clampFiniteNumber(candidate.quantity, 1, 100, 0));
  if (quantity < 1) return null;

  const unitPriceMad = Math.round(clampFiniteNumber(candidate.unitPriceMad, 0, 100_000, -1) * 100) / 100;
  if (unitPriceMad < 0) return null;

  if (candidate.type === 'individual') {
    const productId =
      typeof candidate.productId === 'string' ? sanitizeSingleLine(candidate.productId, 80) : '';
    const purchaseMode =
      candidate.purchaseMode === 'weight' || candidate.purchaseMode === 'unit'
        ? candidate.purchaseMode
        : null;
    if (!productId || !purchaseMode) return null;

    const weightGrams = Math.round(clampFiniteNumber(candidate.weightGrams, 50, 50_000, 500));
    return {
      id,
      type: 'individual',
      productId,
      purchaseMode,
      weightGrams,
      quantity,
      unitPriceMad,
    };
  }

  if (candidate.type === 'assortment' && candidate.assortment && typeof candidate.assortment === 'object') {
    const rawAssort = candidate.assortment as Record<string, unknown>;
    const title =
      typeof rawAssort.title === 'string'
        ? sanitizeSingleLine(rawAssort.title, 80) || 'Assortiment'
        : 'Assortiment';
    const totalWeightGrams = Math.round(
      clampFiniteNumber(rawAssort.totalWeightGrams, 500, 6000, 0)
    );
    if (totalWeightGrams < 500) return null;
    const distributionMode =
      rawAssort.distributionMode === 'manual' ? 'manual' : 'automatic';

    if (!Array.isArray(rawAssort.categories)) return null;
    const categories = rawAssort.categories
      .map((cat) => {
        if (!cat || typeof cat !== 'object') return null;
        const c = cat as Record<string, unknown>;
        const categoryId =
          typeof c.categoryId === 'string' ? sanitizeSingleLine(c.categoryId, 80) : '';
        if (!categoryId || !Array.isArray(c.items)) return null;
        const allocatedGrams = Math.round(clampFiniteNumber(c.allocatedGrams, 0, 6000, 0));
        const items = c.items
          .map((it) => {
            if (!it || typeof it !== 'object') return null;
            const p = it as Record<string, unknown>;
            const productId =
              typeof p.productId === 'string' ? sanitizeSingleLine(p.productId, 80) : '';
            const weightGrams = Math.round(clampFiniteNumber(p.weightGrams, 1, 6000, 0));
            const priceMad =
              Math.round(clampFiniteNumber(p.priceMad, 0, 100_000, -1) * 100) / 100;
            if (!productId || weightGrams < 1 || priceMad < 0) return null;
            return { productId, weightGrams, priceMad };
          })
          .filter((x): x is { productId: string; weightGrams: number; priceMad: number } => x !== null);
        return { categoryId, allocatedGrams, items };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);

    return {
      id,
      type: 'assortment',
      quantity,
      unitPriceMad,
      assortment: {
        title,
        totalWeightGrams,
        distributionMode,
        categories,
      },
    };
  }

  return null;
}

export function validateStoredCart(raw: unknown): CartItem[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .slice(0, 50)
    .map(sanitizeCartItem)
    .filter((item): item is CartItem => item !== null);
}

export function validateStoredFavorites(raw: unknown): FavoriteOrder[] {
  if (!Array.isArray(raw)) return [];
  const list: FavoriteOrder[] = [];
  for (const entry of raw.slice(0, 50)) {
    if (!entry || typeof entry !== 'object') continue;
    const f = entry as Record<string, unknown>;
    const id = typeof f.id === 'string' ? sanitizeSingleLine(f.id, 80) : '';
    const name = typeof f.name === 'string' ? sanitizeSingleLine(f.name, 80) : '';
    const occasion =
      typeof f.occasion === 'string' && OCCASION_SET.has(f.occasion as OccasionTag)
        ? (f.occasion as OccasionTag)
        : 'Family';
    const items = validateStoredCart(f.items);
    if (!id || !name || items.length === 0) continue;
    const totalMad =
      Math.round(
        items.reduce((sum, item) => sum + item.unitPriceMad * item.quantity, 0) * 100
      ) / 100;
    const createdAt =
      typeof f.createdAt === 'string' && !Number.isNaN(Date.parse(f.createdAt))
        ? f.createdAt
        : new Date().toISOString();
    list.push({ id, name, occasion, items, totalMad, createdAt });
  }
  return list;
}

export function validateStoredFavoriteProductIds(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const ids: string[] = [];
  for (const entry of raw.slice(0, 100)) {
    if (typeof entry !== 'string') continue;
    const clean = sanitizeSingleLine(entry, 80);
    if (!clean || seen.has(clean)) continue;
    seen.add(clean);
    ids.push(clean);
  }
  return ids;
}

export function validateStoredOrderHistory(raw: unknown): LocalOrderRecord[] {
  if (!Array.isArray(raw)) return [];
  const list: LocalOrderRecord[] = [];
  for (const entry of raw.slice(0, 40)) {
    if (!entry || typeof entry !== 'object') continue;
    const o = entry as Record<string, unknown>;
    const id = typeof o.id === 'string' ? sanitizeSingleLine(o.id, 80) : '';
    const reference =
      typeof o.reference === 'string' ? sanitizeSingleLine(o.reference, 40) : '';
    const items = validateStoredCart(o.items);
    if (!id || !reference || items.length === 0) continue;
    const totalMad =
      Math.round(
        items.reduce((sum, item) => sum + item.unitPriceMad * item.quantity, 0) * 100
      ) / 100;
    const customerNotes =
      typeof o.customerNotes === 'string' ? sanitizeMultiline(o.customerNotes, 500) : '';
    const whatsappMessage =
      typeof o.whatsappMessage === 'string' ? sanitizeMultiline(o.whatsappMessage, 4000) : '';
    const language =
      typeof o.language === 'string' && LANGUAGE_SET.has(o.language)
        ? (o.language as 'fr' | 'ar' | 'en')
        : 'fr';
    const status =
      typeof o.status === 'string' && ORDER_STATUS_SET.has(o.status)
        ? (o.status as LocalOrderRecord['status'])
        : 'whatsapp_handoff';
    const createdAt =
      typeof o.createdAt === 'string' && !Number.isNaN(Date.parse(o.createdAt))
        ? o.createdAt
        : new Date().toISOString();
    list.push({
      id,
      reference,
      items,
      totalMad,
      customerNotes,
      language,
      whatsappMessage,
      status,
      createdAt,
    });
  }
  return list;
}

/**
 * Recomputes authoritative item and order totals against current catalog products & promotions,
 * guarding against tampered client prices/quantities before order persistence or handoff.
 */
export function recomputeAuthoritativeCart(
  items: CartItem[],
  products: Product[],
  promotions: Promotion[]
): { items: CartItem[]; totalMad: number } {
  const productMap = new Map(products.map((p) => [p.id, p]));
  const normalized: CartItem[] = [];

  for (const rawItem of items.slice(0, 50)) {
    const clean = sanitizeCartItem(rawItem);
    if (!clean) continue;

    if (clean.type === 'individual') {
      const product = productMap.get(clean.productId);
      if (!product) {
        normalized.push(clean);
        continue;
      }
      const weightGrams =
        clean.purchaseMode === 'weight'
          ? Math.round(
              clampFiniteNumber(
                clean.weightGrams,
                Math.max(50, product.min_weight_grams || 250),
                50_000,
                500
              )
            )
          : Math.max(50, product.unit_weight_grams || 500);

      const unitPriceMad =
        clean.purchaseMode === 'weight'
          ? calculateWeightPriceMad(
              getEffectivePricePerKg(product, promotions).pricePerKg,
              weightGrams
            )
          : getEffectiveUnitPrice(product, promotions).unitPrice;

      normalized.push({
        ...clean,
        weightGrams,
        unitPriceMad,
      });
    } else {
      const recomputedCategories = clean.assortment.categories.map((cat) => ({
        ...cat,
        items: cat.items.map((pItem) => {
          const product = productMap.get(pItem.productId);
          if (!product) return pItem;
          const { pricePerKg } = getEffectivePricePerKg(product, promotions);
          return {
            ...pItem,
            priceMad: calculateWeightPriceMad(pricePerKg, pItem.weightGrams),
          };
        }),
      }));

      const boxPriceMad =
        Math.round(
          recomputedCategories.reduce(
            (sum, cat) => sum + cat.items.reduce((cs, it) => cs + it.priceMad, 0),
            0
          ) * 100
        ) / 100;

      normalized.push({
        ...clean,
        unitPriceMad: boxPriceMad,
        assortment: {
          ...clean.assortment,
          categories: recomputedCategories,
        },
      });
    }
  }

  const totalMad =
    Math.round(
      normalized.reduce((sum, item) => sum + item.unitPriceMad * item.quantity, 0) * 100
    ) / 100;

  return { items: normalized, totalMad };
}
