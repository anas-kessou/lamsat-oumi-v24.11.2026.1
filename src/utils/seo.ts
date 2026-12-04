import type { ApplicationSettings, Category, Language, Product, Promotion } from '../types';
import { getEffectivePricePerKg, getEffectiveUnitPrice } from './assortmentMath';
import { isSafeExternalUrl, getLocalizedDescription, getLocalizedName, getLocalizedStoreName } from './whatsapp';

export const DEFAULT_PUBLIC_SITE_URL = 'https://lamsatoumi.ma';

export function getCanonicalBaseUrl(): string {
  const configured = import.meta.env.VITE_SITE_URL as string | undefined;
  if (configured && /^https?:\/\//i.test(configured.trim())) {
    return configured.trim().replace(/\/+$/, '');
  }
  if (typeof window !== 'undefined' && window.location.origin) {
    return window.location.origin.replace(/\/+$/, '');
  }
  return DEFAULT_PUBLIC_SITE_URL;
}

export function resolveAbsoluteAssetUrl(baseUrl: string, assetPath?: string | null): string {
  if (!assetPath) return `${baseUrl}/icons/icon-512x512.png`;
  const trimmed = assetPath.trim();
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (trimmed.startsWith('/')) return `${baseUrl}${trimmed}`;
  return `${baseUrl}/${trimmed}`;
}

export interface RouteSeoMetadata {
  title: string;
  description: string;
  canonicalUrl: string;
  robots: string;
  ogType: 'website' | 'product';
  ogLocale: string;
  ogImage: string;
  jsonLd: Record<string, unknown>;
}

function buildProductSchema(
  product: Product,
  category: Category | undefined,
  promotions: Promotion[],
  language: Language,
  baseUrl: string,
  storeName: string
): Record<string, unknown> {
  const name = getLocalizedName(product, language);
  const description = getLocalizedDescription(product, language);
  const image = resolveAbsoluteAssetUrl(baseUrl, product.image_url);
  const url = `${baseUrl}/catalog?product=${encodeURIComponent(product.slug)}`;

  const { pricePerKg } = getEffectivePricePerKg(product, promotions);
  const { unitPrice } = getEffectiveUnitPrice(product, promotions);
  const displayedPrice = product.selling_mode === 'unit' ? unitPrice : pricePerKg;

  return {
    '@type': 'Product',
    '@id': `${url}#product`,
    url,
    name,
    description,
    image,
    sku: product.slug,
    category: category ? getLocalizedName(category, language) : undefined,
    brand: {
      '@type': 'Brand',
      name: storeName,
    },
    offers: {
      '@type': 'Offer',
      url,
      priceCurrency: 'MAD',
      price: displayedPrice.toFixed(2),
      availability: product.is_available
        ? 'https://schema.org/InStock'
        : 'https://schema.org/OutOfStock',
      itemCondition: 'https://schema.org/NewCondition',
    },
  };
}

export function buildRouteSeoMetadata(params: {
  pathname: string;
  search: string;
  language: Language;
  settings: ApplicationSettings;
  categories: Category[];
  products: Product[];
  promotions: Promotion[];
  activeProduct: Product | null;
}): RouteSeoMetadata {
  const { pathname, search, language, settings, categories, products, promotions, activeProduct } =
    params;

  const baseUrl = getCanonicalBaseUrl();
  const storeName = getLocalizedStoreName(settings.store_name, language);
  const ogLocale = language === 'ar' ? 'ar_MA' : language === 'en' ? 'en_US' : 'fr_MA';
  const defaultOgImage = `${baseUrl}/icons/icon-512x512.png`;

  const searchParams = new URLSearchParams(search);
  const categorySlug = pathname === '/catalog' ? searchParams.get('category') : null;
  const productSlug = pathname === '/catalog' ? searchParams.get('product') : null;
  const activeCategory = categorySlug
    ? categories.find((c) => c.slug === categorySlug && c.is_active)
    : undefined;
  const resolvedProduct =
    activeProduct ?? (productSlug ? products.find((p) => p.slug === productSlug) ?? null : null);

  const socialProfiles = [settings.instagram_url, settings.tiktok_url, settings.facebook_url].filter(
    (u) => Boolean(u && isSafeExternalUrl(u))
  );

  const addressLabel =
    language === 'ar'
      ? settings.contact_address_ar
      : language === 'en'
      ? settings.contact_address_en
      : settings.contact_address_fr;

  const businessDesc =
    language === 'ar'
      ? settings.business_description_ar
      : language === 'en'
      ? settings.business_description_en
      : settings.business_description_fr;

  const organizationId = `${baseUrl}/#organization`;
  const websiteId = `${baseUrl}/#website`;

  const organizationNode: Record<string, unknown> = {
    '@type': ['Organization', 'Bakery'],
    '@id': organizationId,
    name: storeName,
    url: baseUrl,
    logo: defaultOgImage,
    image: defaultOgImage,
    description: businessDesc,
    areaServed: {
      '@type': 'Country',
      name: 'Morocco',
    },
    address: addressLabel
      ? {
          '@type': 'PostalAddress',
          addressLocality: addressLabel,
          addressCountry: 'MA',
        }
      : undefined,
    email: settings.contact_email || undefined,
    sameAs: socialProfiles.length > 0 ? socialProfiles : undefined,
  };

  const websiteNode: Record<string, unknown> = {
    '@type': 'WebSite',
    '@id': websiteId,
    name: storeName,
    url: baseUrl,
    inLanguage: language === 'ar' ? 'ar' : language === 'en' ? 'en' : 'fr',
    publisher: { '@id': organizationId },
  };

  let title = `${storeName} — Pâtisserie Marocaine Artisanale & Traiteur`;
  let description = businessDesc;
  let canonicalUrl = `${baseUrl}/`;
  let robots = 'index, follow, max-image-preview:large';
  let ogType: 'website' | 'product' = 'website';
  let ogImage = defaultOgImage;

  const breadcrumbs: Array<{ name: string; item: string }> = [
    {
      name: language === 'ar' ? 'الرئيسية' : language === 'en' ? 'Home' : 'Accueil',
      item: `${baseUrl}/`,
    },
  ];

  const extraNodes: Record<string, unknown>[] = [];

  if (pathname === '/catalog') {
    if (activeCategory) {
      const catName = getLocalizedName(activeCategory, language);
      const catDesc = getLocalizedDescription(activeCategory, language) || businessDesc;
      canonicalUrl = `${baseUrl}/catalog?category=${encodeURIComponent(activeCategory.slug)}`;
      title =
        language === 'ar'
          ? `${catName} — ${storeName}`
          : language === 'en'
          ? `${catName} | Moroccan Pastries — ${storeName}`
          : `${catName} | Pâtisserie Marocaine — ${storeName}`;
      description = catDesc;
      ogImage = resolveAbsoluteAssetUrl(baseUrl, activeCategory.image_url);
      breadcrumbs.push({
        name: language === 'ar' ? 'القائمة' : language === 'en' ? 'Catalog' : 'Catalogue',
        item: `${baseUrl}/catalog`,
      });
      breadcrumbs.push({
        name: catName,
        item: canonicalUrl,
      });
    } else {
      canonicalUrl = `${baseUrl}/catalog`;
      title =
        language === 'ar'
          ? `قائمة الحلويات والمملحات — ${storeName}`
          : language === 'en'
          ? `Catalog of Moroccan Pastries & Savory Bites — ${storeName}`
          : `Catalogue Pâtisseries Marocaines & Salés — ${storeName}`;
      description =
        language === 'ar'
          ? 'تصفح مجموعتنا من الحلويات المغربية باللوز والعسل والمملحات المنزلية بالوزن أو بالوحدة.'
          : language === 'en'
          ? 'Explore our handcrafted Moroccan almond pastries, traditional biscuits, and savory bites sold by weight or box.'
          : 'Découvrez nos pâtisseries marocaines aux amandes et au miel, biscuits traditionnels et mignardises salées vendus au poids ou à la boîte.';
      breadcrumbs.push({
        name: language === 'ar' ? 'القائمة' : language === 'en' ? 'Catalog' : 'Catalogue',
        item: canonicalUrl,
      });
    }

    const visibleProducts = products
      .filter((p) => p.is_available && (!activeCategory || p.category_id === activeCategory.id))
      .slice(0, 16);

    if (visibleProducts.length > 0) {
      const catById = new Map(categories.map((c) => [c.id, c]));
      extraNodes.push({
        '@type': 'ItemList',
        name: title,
        numberOfItems: visibleProducts.length,
        itemListElement: visibleProducts.map((prod, index) => ({
          '@type': 'ListItem',
          position: index + 1,
          item: buildProductSchema(
            prod,
            catById.get(prod.category_id),
            promotions,
            language,
            baseUrl,
            storeName
          ),
        })),
      });
    }
  } else if (pathname === '/assortment') {
    canonicalUrl = `${baseUrl}/assortment`;
    title =
      language === 'ar'
        ? `تشكيلة مخصصة حسب الوزن — ${storeName}`
        : language === 'en'
        ? `Custom Assortment Builder (1 kg to 6 kg) — ${storeName}`
        : `Composer votre Assortiment Sur Mesure (1 kg à 6 kg) — ${storeName}`;
    description =
      language === 'ar'
        ? 'صمّم علبة الحلويات أو المملحات المغربية بالوزن الدقيق مع حساب تلقائي للسعر والطلب عبر واتساب.'
        : language === 'en'
        ? 'Compose your bespoke Moroccan pastry and savory assortment box from 1 kg to 6 kg with instant pricing and WhatsApp ordering.'
        : 'Créez votre coffret de pâtisserie marocaine et salés sur mesure de 1 kg à 6 kg avec calcul précis du poids et commande via WhatsApp.';
    breadcrumbs.push({
      name: language === 'ar' ? 'تشكيلة مخصصة' : language === 'en' ? 'Assortment' : 'Assortiment',
      item: canonicalUrl,
    });
  } else if (pathname === '/about') {
    canonicalUrl = `${baseUrl}/about`;
    title =
      language === 'ar'
        ? `حول ${storeName}`
        : language === 'en'
        ? `About ${storeName} — Moroccan Pastries & Catering`
        : `À propos de ${storeName} — Pâtisserie Marocaine & Traiteur`;
    description = businessDesc || description;
    breadcrumbs.push({
      name: language === 'ar' ? 'حول لمسة أمي' : language === 'en' ? 'About' : 'À propos',
      item: canonicalUrl,
    });
  } else if (pathname === '/favorites') {
    canonicalUrl = `${baseUrl}/favorites`;
    robots = 'noindex, nofollow';
    title =
      language === 'ar'
        ? `الطلبات المفضلة — ${storeName}`
        : language === 'en'
        ? `Saved Favorites — ${storeName}`
        : `Mes Favoris — ${storeName}`;
  } else if (pathname === '/history') {
    canonicalUrl = `${baseUrl}/history`;
    robots = 'noindex, nofollow';
    title =
      language === 'ar'
        ? `سجل الطلبات — ${storeName}`
        : language === 'en'
        ? `Order History — ${storeName}`
        : `Historique des Commandes — ${storeName}`;
  } else {
    canonicalUrl = `${baseUrl}/`;
    title =
      language === 'ar'
        ? `${storeName} — حلويات ومملحات مغربية منزلية أصيلة`
        : language === 'en'
        ? `${storeName} — Artisanal Moroccan Pastries & Savory Catering`
        : `${storeName} — Pâtisserie Marocaine Artisanale & Traiteur`;

    const featured = products
      .filter((p) => p.is_available && (p.is_featured || p.is_popular))
      .slice(0, 6);
    if (featured.length > 0) {
      const catById = new Map(categories.map((c) => [c.id, c]));
      extraNodes.push({
        '@type': 'ItemList',
        name: language === 'ar' ? 'إبداعات الدار' : language === 'en' ? 'Signature Creations' : 'Créations Signature',
        numberOfItems: featured.length,
        itemListElement: featured.map((prod, index) => ({
          '@type': 'ListItem',
          position: index + 1,
          item: buildProductSchema(
            prod,
            catById.get(prod.category_id),
            promotions,
            language,
            baseUrl,
            storeName
          ),
        })),
      });
    }
  }

  if (resolvedProduct) {
    const prodCategory = categories.find((c) => c.id === resolvedProduct.category_id);
    const prodName = getLocalizedName(resolvedProduct, language);
    const prodDesc = getLocalizedDescription(resolvedProduct, language);
    canonicalUrl = `${baseUrl}/catalog?product=${encodeURIComponent(resolvedProduct.slug)}`;
    title = `${prodName} — ${storeName}`;
    description = prodDesc || description;
    ogType = 'product';
    ogImage = resolveAbsoluteAssetUrl(baseUrl, resolvedProduct.image_url);
    if (pathname === '/catalog') {
      breadcrumbs.push({
        name: prodName,
        item: canonicalUrl,
      });
    }
    extraNodes.unshift(
      buildProductSchema(resolvedProduct, prodCategory, promotions, language, baseUrl, storeName)
    );
  }

  const breadcrumbNode: Record<string, unknown> = {
    '@type': 'BreadcrumbList',
    itemListElement: breadcrumbs.map((crumb, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: crumb.name,
      item: crumb.item,
    })),
  };

  return {
    title,
    description,
    canonicalUrl,
    robots,
    ogType,
    ogLocale,
    ogImage,
    jsonLd: {
      '@context': 'https://schema.org',
      '@graph': [organizationNode, websiteNode, breadcrumbNode, ...extraNodes],
    },
  };
}
