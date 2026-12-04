import {
  DEFAULT_SETTINGS,
  SEED_CATEGORIES,
  SEED_PRODUCTS,
  SEED_PROMOTIONS,
} from '../data/seedCatalog';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type { ApplicationSettings, Category, Product, Promotion } from '../types';
import {
  clampFiniteNumber,
  extractErrorMessage,
  isSafeImageSrc,
  isValidEmail,
  resolveImageMimeType,
  sanitizeMultiline,
  sanitizeSingleLine,
  sanitizeSlug,
  validateImageUploadFile,
} from '../utils/security';
import { isSafeExternalUrl, isValidWhatsappNumber, sanitizeWhatsappNumber } from '../utils/whatsapp';

const PUBLIC_SETTINGS_COLUMNS = [
  'id',
  'store_name',
  'logo_url',
  'whatsapp_number',
  'contact_email',
  'contact_address_fr',
  'contact_address_ar',
  'contact_address_en',
  'business_description_fr',
  'business_description_ar',
  'business_description_en',
  'instagram_url',
  'tiktok_url',
  'facebook_url',
  'default_order_language',
  'whatsapp_greeting_fr',
  'whatsapp_greeting_ar',
  'whatsapp_greeting_en',
  'delivery_info_fr',
  'delivery_info_ar',
  'delivery_info_en',
  'min_assortment_kg',
  'app_version',
  'updated_at',
].join(', ');

function assertSupabaseForAdminMutation(): NonNullable<typeof supabase> {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Configuration Supabase requise pour enregistrer les modifications.');
  }
  return supabase;
}

export async function fetchPublicStorefrontData(): Promise<{
  categories: Category[];
  products: Product[];
  promotions: Promotion[];
  settings: ApplicationSettings;
}> {
  if (!isSupabaseConfigured || !supabase) {
    return {
      categories: SEED_CATEGORIES,
      products: SEED_PRODUCTS,
      promotions: SEED_PROMOTIONS,
      settings: DEFAULT_SETTINGS,
    };
  }

  const [catRes, prodRes, promoProdRes, settingsRes] = await Promise.all([
    supabase.from('categories').select('*').order('display_order', { ascending: true }),
    supabase.from('products').select('*').order('created_at', { ascending: true }),
    supabase.from('promotion_products').select('promotion_id, product_id, custom_promo_price_per_kg'),
    supabase
      .from('application_settings')
      .select(PUBLIC_SETTINGS_COLUMNS)
      .eq('id', 1)
      .maybeSingle(),
  ]);

  if (catRes.error) throw catRes.error;
  if (prodRes.error) throw prodRes.error;

  // Query promotions sorted by display_order (falling back gracefully if migration hasn't been applied yet)
  let promoRes = await supabase
    .from('promotions')
    .select('*')
    .order('display_order', { ascending: true })
    .order('created_at', { ascending: false });

  if (promoRes.error && /display_order/i.test(promoRes.error.message || '')) {
    promoRes = await supabase
      .from('promotions')
      .select('*')
      .order('created_at', { ascending: false });
  }

  if (promoRes.error) throw promoRes.error;

  const promoProductLinks = promoProdRes.data ?? [];
  const promotions: Promotion[] = (promoRes.data ?? [])
    .map((promo, index) => ({
      ...promo,
      title: promo.title || promo.title_fr || promo.title_en || promo.title_ar || '',
      title_fr: promo.title_fr || '',
      title_ar: promo.title_ar || '',
      title_en: promo.title_en || '',
      subtitle_fr: promo.subtitle_fr || '',
      subtitle_ar: promo.subtitle_ar || '',
      subtitle_en: promo.subtitle_en || '',
      banner_image_url: promo.banner_image_url || '',
      start_date: promo.start_date ?? null,
      end_date: promo.end_date ?? null,
      display_order:
        typeof promo.display_order === 'number' && Number.isFinite(promo.display_order)
          ? promo.display_order
          : index,
      discount_percentage:
        promo.discount_percentage !== null && promo.discount_percentage !== undefined
          ? Number(promo.discount_percentage)
          : null,
      promotional_price:
        promo.promotional_price !== null && promo.promotional_price !== undefined
          ? Number(promo.promotional_price)
          : null,
      product_ids: promoProductLinks
        .filter((link) => link.promotion_id === promo.id)
        .map((link) => link.product_id),
    }))
    .sort((a, b) => a.display_order - b.display_order);

  const products: Product[] = (prodRes.data ?? []).map((p) => ({
    ...p,
    price_per_kg: Number(p.price_per_kg),
    unit_price: Number(p.unit_price),
  }));

  const loadedSettingsRow = settingsRes.data as Partial<ApplicationSettings> | null;
  const settings: ApplicationSettings = loadedSettingsRow
    ? {
        ...DEFAULT_SETTINGS,
        ...loadedSettingsRow,
        app_version: loadedSettingsRow.app_version || DEFAULT_SETTINGS.app_version,
        min_assortment_kg: Number(loadedSettingsRow.min_assortment_kg ?? 1.0),
      }
    : DEFAULT_SETTINGS;

  return {
    categories: catRes.data ?? [],
    products,
    promotions,
    settings,
  };
}

export async function uploadAssetToStorage(
  bucket: 'product-images' | 'category-images' | 'promotion-banners' | 'brand-assets',
  file: File
): Promise<string> {
  const check = validateImageUploadFile(file);
  if (!check.valid) {
    throw new Error(check.error || 'Fichier image non autorisé.');
  }

  const client = assertSupabaseForAdminMutation();

  const contentType = resolveImageMimeType(file) || 'image/jpeg';
  const extMap: Record<string, string> = {
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp',
  };
  const ext = extMap[contentType] || 'jpg';
  const randBytes = new Uint8Array(4);
  crypto.getRandomValues(randBytes);
  const randHex = Array.from(randBytes, (b) => b.toString(16).padStart(2, '0')).join('');
  const filePath = `uploads/${Date.now()}-${randHex}.${ext}`;

  const { error: uploadError } = await client.storage.from(bucket).upload(filePath, file, {
    cacheControl: '3600',
    contentType,
    upsert: false,
  });

  if (uploadError) {
    throw new Error(extractErrorMessage(uploadError, 'Erreur lors du téléversement de l’image.'));
  }

  const { data } = client.storage.from(bucket).getPublicUrl(filePath);
  return data.publicUrl;
}

type StorageBucketName = 'product-images' | 'category-images' | 'promotion-banners' | 'brand-assets';

export function extractStorageObjectPath(publicUrl: string | null | undefined, bucket: StorageBucketName): string | null {
  if (!publicUrl || typeof publicUrl !== 'string') return null;
  const trimmed = publicUrl.trim();
  const configuredUrl = (import.meta.env.VITE_SUPABASE_URL || '').trim().replace(/\/+$/, '');
  if (!configuredUrl || !trimmed.startsWith('https://')) return null;

  try {
    const target = new URL(trimmed);
    const configured = new URL(configuredUrl);
    if (target.origin !== configured.origin) return null;

    const prefix = `/storage/v1/object/public/${bucket}/`;
    if (!target.pathname.startsWith(prefix)) return null;

    const rawPath = decodeURIComponent(target.pathname.slice(prefix.length));
    if (!rawPath || rawPath.includes('..') || rawPath.startsWith('/')) return null;
    return rawPath;
  } catch {
    return null;
  }
}

export async function deleteAssetFromStorage(
  bucket: StorageBucketName,
  publicUrl: string | null | undefined
): Promise<void> {
  const objectPath = extractStorageObjectPath(publicUrl, bucket);
  if (!objectPath) return;

  const client = assertSupabaseForAdminMutation();
  const { error } = await client.storage.from(bucket).remove([objectPath]);
  if (error) {
    throw new Error(extractErrorMessage(error, 'Erreur lors de la suppression du fichier.'));
  }
}

// =============================================================================
// ADMIN CRUD: CATEGORIES
// =============================================================================
export async function upsertCategory(category: Partial<Category> & { id?: string }): Promise<Category> {
  const client = assertSupabaseForAdminMutation();

  const imageUrl = (category.image_url || '').trim();
  if (imageUrl && !isSafeImageSrc(imageUrl)) {
    throw new Error('URL d’image de catégorie non autorisée.');
  }

  const sanitized = {
    slug: sanitizeSlug(category.slug || category.name_fr || 'categorie', 'categorie'),
    name_fr: sanitizeSingleLine(category.name_fr || '', 120),
    name_ar: sanitizeSingleLine(category.name_ar || '', 120),
    name_en: sanitizeSingleLine(category.name_en || '', 120),
    description_fr: sanitizeMultiline(category.description_fr || '', 600),
    description_ar: sanitizeMultiline(category.description_ar || '', 600),
    description_en: sanitizeMultiline(category.description_en || '', 600),
    image_url: imageUrl,
    is_active: Boolean(category.is_active ?? true),
    allow_in_assortment: Boolean(category.allow_in_assortment ?? true),
    display_order: Math.round(clampFiniteNumber(category.display_order, 0, 9999, 0)),
  };

  if (!sanitized.name_fr || !sanitized.name_ar || !sanitized.name_en) {
    throw new Error('Les noms FR, AR et EN de la catégorie sont obligatoires.');
  }

  if (category.id) {
    const { data, error } = await client
      .from('categories')
      .update(sanitized)
      .eq('id', category.id)
      .select()
      .single();
    if (error) throw error;
    return data;
  }

  const { data, error } = await client
    .from('categories')
    .insert(sanitized)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function deleteCategory(id: string): Promise<void> {
  const client = assertSupabaseForAdminMutation();
  const { error } = await client.from('categories').delete().eq('id', id);
  if (error) throw error;
}

// =============================================================================
// ADMIN CRUD: PRODUCTS
// =============================================================================
export async function upsertProduct(product: Partial<Product> & { id?: string }): Promise<Product> {
  const client = assertSupabaseForAdminMutation();

  const imageUrl = (product.image_url || '').trim();
  if (imageUrl && !isSafeImageSrc(imageUrl)) {
    throw new Error('URL d’image du produit non autorisée.');
  }

  const sellingMode =
    product.selling_mode === 'weight' || product.selling_mode === 'unit' || product.selling_mode === 'both'
      ? product.selling_mode
      : 'both';

  const payload = {
    category_id: sanitizeSingleLine(product.category_id || '', 80),
    slug: sanitizeSlug(product.slug || product.name_fr || 'produit', 'produit'),
    name_fr: sanitizeSingleLine(product.name_fr || '', 120),
    name_ar: sanitizeSingleLine(product.name_ar || '', 120),
    name_en: sanitizeSingleLine(product.name_en || '', 120),
    description_fr: sanitizeMultiline(product.description_fr || '', 800),
    description_ar: sanitizeMultiline(product.description_ar || '', 800),
    description_en: sanitizeMultiline(product.description_en || '', 800),
    ingredients_fr: sanitizeSingleLine(product.ingredients_fr || '', 300),
    ingredients_ar: sanitizeSingleLine(product.ingredients_ar || '', 300),
    ingredients_en: sanitizeSingleLine(product.ingredients_en || '', 300),
    calories_per_100g:
      product.calories_per_100g !== null && product.calories_per_100g !== undefined
        ? Math.round(clampFiniteNumber(product.calories_per_100g, 0, 5000, 0))
        : null,
    nutrition_notes: sanitizeSingleLine(product.nutrition_notes || '', 300),
    image_url: imageUrl,
    selling_mode: sellingMode,
    price_per_kg: Math.round(clampFiniteNumber(product.price_per_kg, 0, 50_000, 0) * 100) / 100,
    unit_price: Math.round(clampFiniteNumber(product.unit_price, 0, 50_000, 0) * 100) / 100,
    unit_label_fr: sanitizeSingleLine(product.unit_label_fr || 'Boîte 500g', 60) || 'Boîte 500g',
    unit_label_ar: sanitizeSingleLine(product.unit_label_ar || 'علبة 500غ', 60) || 'علبة 500غ',
    unit_label_en: sanitizeSingleLine(product.unit_label_en || '500g Box', 60) || '500g Box',
    unit_weight_grams: Math.round(clampFiniteNumber(product.unit_weight_grams, 50, 50_000, 500)),
    min_weight_grams: Math.round(clampFiniteNumber(product.min_weight_grams, 50, 10_000, 250)),
    weight_step_grams: Math.round(clampFiniteNumber(product.weight_step_grams, 50, 2000, 50)),
    is_available: Boolean(product.is_available ?? true),
    is_featured: Boolean(product.is_featured ?? false),
    is_popular: Boolean(product.is_popular ?? false),
    is_seasonal: Boolean(product.is_seasonal ?? false),
    allow_in_assortment: Boolean(product.allow_in_assortment ?? true),
  };

  if (!payload.category_id) {
    throw new Error('Veuillez sélectionner une catégorie.');
  }
  if (!payload.name_fr || !payload.name_ar || !payload.name_en) {
    throw new Error('Les noms FR, AR et EN du produit sont obligatoires.');
  }

  if (product.id) {
    const { data, error } = await client
      .from('products')
      .update(payload)
      .eq('id', product.id)
      .select()
      .single();
    if (error) throw error;
    return data;
  }

  const { data, error } = await client.from('products').insert(payload).select().single();
  if (error) throw error;
  return data;
}

export async function deleteProduct(id: string): Promise<void> {
  const client = assertSupabaseForAdminMutation();
  const { error } = await client.from('products').delete().eq('id', id);
  if (error) {
    throw new Error(extractErrorMessage(error, 'Erreur lors de la suppression du produit.'));
  }
}

export async function syncProductPromotionLinks(
  productId: string,
  promotionIds: string[]
): Promise<void> {
  const client = assertSupabaseForAdminMutation();
  const { error: delErr } = await client
    .from('promotion_products')
    .delete()
    .eq('product_id', productId);
  if (delErr) {
    throw new Error(extractErrorMessage(delErr, 'Impossible de mettre à jour les promotions liées.'));
  }

  const uniquePromoIds = Array.from(new Set(promotionIds.filter(Boolean)));
  if (uniquePromoIds.length > 0) {
    const rows = uniquePromoIds.map((promotion_id) => ({
      promotion_id,
      product_id: productId,
    }));
    const { error: insErr } = await client.from('promotion_products').insert(rows);
    if (insErr) {
      throw new Error(
        extractErrorMessage(insErr, 'Impossible d’associer les promotions au produit.')
      );
    }
  }
}

// =============================================================================
// ADMIN CRUD: PROMOTIONS (IMAGE-FIRST + STORAGE LIFECYCLE)
// =============================================================================
function normalizePromoDateInput(value: string | null | undefined, isEndBoundary: boolean): string | null {
  if (!value || typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return isEndBoundary ? `${trimmed}T23:59:59.999Z` : `${trimmed}T00:00:00.000Z`;
  }
  const parsed = Date.parse(trimmed);
  return Number.isFinite(parsed) ? new Date(parsed).toISOString() : null;
}

function isPromoSchemaMigrationError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const obj = err as Record<string, unknown>;
  const code = typeof obj.code === 'string' ? obj.code : '';
  const msg = typeof obj.message === 'string' ? obj.message : '';
  return (
    code === 'PGRST204' ||
    code === '42703' ||
    code === '23502' ||
    /display_order|title|start_date|end_date|schema cache|null value/i.test(msg)
  );
}

export async function upsertPromotion(
  promo: Partial<Promotion> & { id?: string; product_ids?: string[] },
  options?: { imageFile?: File | null; previousImageUrl?: string | null }
): Promise<Promotion> {
  const client = assertSupabaseForAdminMutation();

  let uploadedNewUrl: string | null = null;
  if (options?.imageFile) {
    uploadedNewUrl = await uploadAssetToStorage('promotion-banners', options.imageFile);
  }

  const bannerUrl = (uploadedNewUrl ?? promo.banner_image_url ?? '').trim();
  if (!bannerUrl || !isSafeImageSrc(bannerUrl)) {
    if (uploadedNewUrl) {
      await deleteAssetFromStorage('promotion-banners', uploadedNewUrl).catch(() => {});
    }
    throw new Error('Veuillez téléverser une image promotionnelle valide.');
  }

  const startDateIso = normalizePromoDateInput(promo.start_date, false);
  const endDateIso = normalizePromoDateInput(promo.end_date, true);
  if (startDateIso && endDateIso && Date.parse(endDateIso) < Date.parse(startDateIso)) {
    if (uploadedNewUrl) {
      await deleteAssetFromStorage('promotion-banners', uploadedNewUrl).catch(() => {});
    }
    throw new Error('La date de fin doit être postérieure ou égale à la date de début.');
  }

  const internalTitle = sanitizeSingleLine(promo.title || promo.title_fr || '', 120);
  const payload = {
    title: internalTitle,
    title_fr: sanitizeSingleLine(promo.title_fr || internalTitle, 120),
    title_ar: sanitizeSingleLine(promo.title_ar || '', 120),
    title_en: sanitizeSingleLine(promo.title_en || '', 120),
    subtitle_fr: sanitizeSingleLine(promo.subtitle_fr || '', 240),
    subtitle_ar: sanitizeSingleLine(promo.subtitle_ar || '', 240),
    subtitle_en: sanitizeSingleLine(promo.subtitle_en || '', 240),
    banner_image_url: bannerUrl,
    discount_percentage:
      promo.discount_percentage !== null && promo.discount_percentage !== undefined
        ? Math.round(clampFiniteNumber(promo.discount_percentage, 0, 90, 0) * 100) / 100
        : null,
    promotional_price:
      promo.promotional_price !== null && promo.promotional_price !== undefined
        ? Math.round(clampFiniteNumber(promo.promotional_price, 0, 50_000, 0) * 100) / 100
        : null,
    target_category_id: promo.target_category_id || null,
    start_date: startDateIso,
    end_date: endDateIso,
    is_active: Boolean(promo.is_active ?? true),
    display_order: Math.round(clampFiniteNumber(promo.display_order, 0, 9999, 0)),
  };

  // Legacy-compatible payload in case migration 20261204_image_first_promotions.sql hasn't been applied yet
  const legacyPayload = {
    title_fr: payload.title_fr || internalTitle || 'Offre spéciale',
    title_ar: payload.title_ar || internalTitle || 'عرض خاص',
    title_en: payload.title_en || internalTitle || 'Special offer',
    subtitle_fr: payload.subtitle_fr,
    subtitle_ar: payload.subtitle_ar,
    subtitle_en: payload.subtitle_en,
    banner_image_url: payload.banner_image_url,
    discount_percentage: payload.discount_percentage,
    promotional_price: payload.promotional_price,
    target_category_id: payload.target_category_id,
    start_date: startDateIso ?? new Date().toISOString(),
    end_date: endDateIso ?? '2099-12-31T23:59:59.999Z',
    is_active: payload.is_active,
  };

  const writePromotionRow = async (
    body: Record<string, unknown>,
    existingId?: string
  ): Promise<Promotion> => {
    if (existingId) {
      const { data, error } = await client
        .from('promotions')
        .update(body)
        .eq('id', existingId)
        .select()
        .single();
      if (error) throw error;
      return data;
    }
    const { data, error } = await client.from('promotions').insert(body).select().single();
    if (error) throw error;
    return data;
  };

  let savedId = promo.id;
  let savedPromo: Promotion;

  try {
    try {
      savedPromo = await writePromotionRow(payload, savedId);
    } catch (primaryErr) {
      if (!isPromoSchemaMigrationError(primaryErr)) {
        throw primaryErr;
      }
      savedPromo = await writePromotionRow(legacyPayload, savedId);
    }
    savedId = savedPromo.id;

    const { error: unlinkErr } = await client
      .from('promotion_products')
      .delete()
      .eq('promotion_id', savedId);
    if (unlinkErr) throw unlinkErr;

    if (promo.product_ids && promo.product_ids.length > 0) {
      const links = promo.product_ids.map((product_id) => ({
        promotion_id: savedId,
        product_id,
      }));
      const { error: linkErr } = await client.from('promotion_products').insert(links);
      if (linkErr) throw linkErr;
    }
  } catch (err) {
    if (uploadedNewUrl) {
      await deleteAssetFromStorage('promotion-banners', uploadedNewUrl).catch(() => {});
    }
    throw new Error(extractErrorMessage(err, 'Erreur lors de la sauvegarde de la promotion.'));
  }

  const prevUrl = (options?.previousImageUrl ?? '').trim();
  if (prevUrl && prevUrl !== bannerUrl) {
    await deleteAssetFromStorage('promotion-banners', prevUrl).catch(() => {
      // Non-fatal cleanup warning; DB save already succeeded
    });
  }

  return {
    ...savedPromo,
    title: savedPromo.title || savedPromo.title_fr || '',
    display_order: Number(savedPromo.display_order ?? payload.display_order),
    product_ids: promo.product_ids ?? [],
  };
}

export async function setPromotionActiveStatus(id: string, isActive: boolean): Promise<void> {
  const client = assertSupabaseForAdminMutation();
  const { error } = await client
    .from('promotions')
    .update({ is_active: isActive })
    .eq('id', id);
  if (error) {
    throw new Error(extractErrorMessage(error, 'Impossible de modifier le statut de la promotion.'));
  }
}

export async function updatePromotionOrders(
  updates: Array<{ id: string; display_order: number }>
): Promise<void> {
  const client = assertSupabaseForAdminMutation();
  await Promise.all(
    updates.map(async ({ id, display_order }) => {
      const cleanOrder = Math.round(clampFiniteNumber(display_order, 0, 9999, 0));
      const { error } = await client
        .from('promotions')
        .update({ display_order: cleanOrder })
        .eq('id', id);
      if (error) {
        throw new Error(
          extractErrorMessage(error, 'Impossible de réorganiser les bannières promotionnelles.')
        );
      }
    })
  );
}

export async function deletePromotion(id: string, bannerImageUrl?: string | null): Promise<void> {
  const client = assertSupabaseForAdminMutation();
  const { error } = await client.from('promotions').delete().eq('id', id);
  if (error) {
    throw new Error(extractErrorMessage(error, 'Erreur lors de la suppression de la promotion.'));
  }

  if (bannerImageUrl) {
    await deleteAssetFromStorage('promotion-banners', bannerImageUrl).catch(() => {});
  }
}

// =============================================================================
// ADMIN: APPLICATION SETTINGS
// =============================================================================
export async function updateApplicationSettings(
  settings: Partial<ApplicationSettings>
): Promise<ApplicationSettings> {
  const client = assertSupabaseForAdminMutation();

  const sanitizedSettings: Partial<ApplicationSettings> = {};

  if (settings.store_name !== undefined) {
    const cleanName = sanitizeSingleLine(settings.store_name, 100);
    if (!cleanName) throw new Error('Le nom de la boutique est obligatoire.');
    sanitizedSettings.store_name = cleanName;
  }
  if (settings.logo_url !== undefined) {
    const logoUrl = settings.logo_url.trim();
    if (logoUrl && !isSafeImageSrc(logoUrl)) {
      throw new Error('URL du logo non autorisée.');
    }
    sanitizedSettings.logo_url = logoUrl;
  }
  if (settings.whatsapp_number !== undefined) {
    const cleanPhone = sanitizeWhatsappNumber(settings.whatsapp_number);
    if (!isValidWhatsappNumber(cleanPhone)) {
      throw new Error('Le numéro WhatsApp doit contenir entre 8 et 15 chiffres.');
    }
    sanitizedSettings.whatsapp_number = cleanPhone;
  }
  if (settings.contact_email !== undefined) {
    const cleanEmail = settings.contact_email.trim();
    if (cleanEmail && !isValidEmail(cleanEmail)) {
      throw new Error('L’adresse email de contact est invalide.');
    }
    sanitizedSettings.contact_email = cleanEmail;
  }
  for (const field of ['instagram_url', 'tiktok_url', 'facebook_url'] as const) {
    if (settings[field] !== undefined) {
      const url = (settings[field] || '').trim();
      if (url && !isSafeExternalUrl(url)) {
        throw new Error(`URL invalide pour ${field.replace('_url', '')}.`);
      }
      sanitizedSettings[field] = url;
    }
  }
  if (settings.min_assortment_kg !== undefined) {
    sanitizedSettings.min_assortment_kg =
      Math.round(clampFiniteNumber(settings.min_assortment_kg, 0.5, 6.0, 1.0) * 10) / 10;
  }
  if (settings.default_order_language !== undefined) {
    sanitizedSettings.default_order_language =
      settings.default_order_language === 'ar' || settings.default_order_language === 'en'
        ? settings.default_order_language
        : 'fr';
  }
  if (settings.app_version !== undefined) {
    sanitizedSettings.app_version = sanitizeSingleLine(settings.app_version, 24);
  }
  if (settings.contact_address_fr !== undefined) {
    sanitizedSettings.contact_address_fr = sanitizeSingleLine(settings.contact_address_fr, 200);
  }
  if (settings.contact_address_ar !== undefined) {
    sanitizedSettings.contact_address_ar = sanitizeSingleLine(settings.contact_address_ar, 200);
  }
  if (settings.contact_address_en !== undefined) {
    sanitizedSettings.contact_address_en = sanitizeSingleLine(settings.contact_address_en, 200);
  }
  if (settings.business_description_fr !== undefined) {
    sanitizedSettings.business_description_fr = sanitizeMultiline(settings.business_description_fr, 600);
  }
  if (settings.business_description_ar !== undefined) {
    sanitizedSettings.business_description_ar = sanitizeMultiline(settings.business_description_ar, 600);
  }
  if (settings.business_description_en !== undefined) {
    sanitizedSettings.business_description_en = sanitizeMultiline(settings.business_description_en, 600);
  }
  if (settings.whatsapp_greeting_fr !== undefined) {
    sanitizedSettings.whatsapp_greeting_fr = sanitizeSingleLine(settings.whatsapp_greeting_fr, 160);
  }
  if (settings.whatsapp_greeting_ar !== undefined) {
    sanitizedSettings.whatsapp_greeting_ar = sanitizeSingleLine(settings.whatsapp_greeting_ar, 160);
  }
  if (settings.whatsapp_greeting_en !== undefined) {
    sanitizedSettings.whatsapp_greeting_en = sanitizeSingleLine(settings.whatsapp_greeting_en, 160);
  }
  if (settings.delivery_info_fr !== undefined) {
    sanitizedSettings.delivery_info_fr = sanitizeSingleLine(settings.delivery_info_fr, 240);
  }
  if (settings.delivery_info_ar !== undefined) {
    sanitizedSettings.delivery_info_ar = sanitizeSingleLine(settings.delivery_info_ar, 240);
  }
  if (settings.delivery_info_en !== undefined) {
    sanitizedSettings.delivery_info_en = sanitizeSingleLine(settings.delivery_info_en, 240);
  }

  const { data, error } = await client
    .from('application_settings')
    .upsert({ ...sanitizedSettings, id: 1 })
    .select(PUBLIC_SETTINGS_COLUMNS)
    .single();

  if (error) throw error;

  const updatedRow = data as unknown as Partial<ApplicationSettings>;
  return {
    ...DEFAULT_SETTINGS,
    ...updatedRow,
    app_version: updatedRow.app_version || sanitizedSettings.app_version || DEFAULT_SETTINGS.app_version,
  };
}
