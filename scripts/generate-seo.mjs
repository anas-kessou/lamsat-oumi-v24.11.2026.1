import fs from 'node:fs';
import path from 'node:path';

const FALLBACK_SITE_URL = 'https://lamsatoumi.ma';

const DEFAULT_CATEGORIES = [
  { slug: 'amande-miel', name_fr: 'Amande & Miel', name_en: 'Almond & Honey', name_ar: 'اللوز والعسل' },
  { slug: 'sales-traiteur', name_fr: 'Salés Traiteur', name_en: 'Savory Catering', name_ar: 'مملحات الضيافة' },
  { slug: 'epices-feuilletes', name_fr: 'Épicés & Feuilletés', name_en: 'Spiced Puff Pastries', name_ar: 'مورقات متبلة' },
  { slug: 'gateaux-traditionnels', name_fr: 'Gâteaux Traditionnels', name_en: 'Traditional Cakes', name_ar: 'حلويات تقليدية' },
  { slug: 'biscuits-fekkas', name_fr: 'Biscuits & Fekkas', name_en: 'Biscuits & Fekkas', name_ar: 'الفقاص والغريبة' },
  { slug: 'specialites-fetes', name_fr: 'Spécialités Fêtes', name_en: 'Festive Specialties', name_ar: 'حلويات المناسبات' },
];

const DEFAULT_PRODUCTS = [
  { slug: 'kaab-el-ghazal', name_fr: 'Kaab El Ghazal (Cornes de Gazelle)', name_en: 'Kaab El Ghazal (Gazelle Horns)', name_ar: 'كعب الغزال الأصيل', price_per_kg: 240 },
  { slug: 'briouates-amandes-miel', name_fr: 'Briouates Amandes & Miel', name_en: 'Almond & Honey Briouates', name_ar: 'بريوات باللوز والعسل', price_per_kg: 220 },
  { slug: 'mhancha-amandes', name_fr: 'Mini Mhancha aux Amandes', name_en: 'Mini Almond Mhancha', name_ar: 'محنشة صغيرة باللوز', price_per_kg: 230 },
  { slug: 'mini-pastilla-poulet', name_fr: 'Mini Pastillas Poulet & Amandes', name_en: 'Mini Chicken & Almond Pastillas', name_ar: 'بسطيلات صغار بالدجاج واللوز', price_per_kg: 230 },
  { slug: 'briouates-kefta-epices', name_fr: 'Briouates Kefta & Épices Douces', name_en: 'Spiced Beef Kefta Briouates', name_ar: 'بريوات بالكفتة والتوابل', price_per_kg: 190 },
  { slug: 'cigares-fromage-fines-herbes', name_fr: 'Cigares Fromage Frais & Fines Herbes', name_en: 'Fresh Cheese & Herb Cigares', name_ar: 'سيكار بالجبن والأعشاب المنسمة', price_per_kg: 170 },
  { slug: 'feuilletes-poulet-harissa-douce', name_fr: 'Feuilletés Poulet & Épices Douces', name_en: 'Spiced Chicken Puff Bites', name_ar: 'مورقات بالدجاج والتوابل الدافئة', price_per_kg: 185 },
  { slug: 'chebakia-miel-sesame', name_fr: 'Chebakia au Miel & Sésame', name_en: 'Honey & Sesame Chebakia', name_ar: 'شباكية بالعسل والزنجلان', price_per_kg: 140 },
  { slug: 'sellou-sfouf-traditionnel', name_fr: 'Sellou Traditionnel aux Amandes', name_en: 'Traditional Almond Sellou', name_ar: 'سلو / سفوف مغربي أصيل', price_per_kg: 195 },
  { slug: 'fekkas-royal-amandes', name_fr: 'Fekkas Royal aux Amandes', name_en: 'Royal Almond Fekkas', name_ar: 'فقاص ملكي باللوز والزنجلان', price_per_kg: 110 },
  { slug: 'ghriba-bahla-noix', name_fr: 'Ghriba Bahla aux Amandes & Sésame', name_en: 'Almond & Sesame Ghriba Bahla', name_ar: 'غريبة البهلة باللوز والزنجلان', price_per_kg: 120 },
  { slug: 'ghriba-pistache-fleur-oranger', name_fr: 'M’louza Pistache & Amande', name_en: 'Pistachio & Almond M’louza', name_ar: 'ملوزة بالفستق واللوز', price_per_kg: 260 },
];

const SHA256_FINGERPRINT_RE = /^([0-9A-Fa-f]{2}:){31}[0-9A-Fa-f]{2}$/;

function normalizeSiteUrl(raw) {
  if (!raw || typeof raw !== 'string') return FALLBACK_SITE_URL;
  const trimmed = raw.trim().replace(/\/+$/, '');
  return /^https?:\/\//i.test(trimmed) ? trimmed : FALLBACK_SITE_URL;
}

function escapeXml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

async function fetchSupabaseRest(tablePath, fallback) {
  const supabaseUrl = process.env.VITE_SUPABASE_URL;
  const supabaseAnonKey = process.env.VITE_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !supabaseAnonKey) {
    return fallback;
  }

  try {
    const endpoint = `${supabaseUrl.replace(/\/+$/, '')}/rest/v1/${tablePath}`;
    const res = await fetch(endpoint, {
      headers: {
        apikey: supabaseAnonKey,
        Authorization: `Bearer ${supabaseAnonKey}`,
      },
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return fallback;
    const rows = await res.json();
    if (!Array.isArray(rows) || rows.length === 0) return fallback;
    return rows.filter((r) => typeof r?.slug === 'string' && r.slug.trim().length > 0);
  } catch {
    return fallback;
  }
}

function syncAssetLinks(publicDir) {
  const wellKnownDir = path.join(publicDir, '.well-known');
  const targetFile = path.join(wellKnownDir, 'assetlinks.json');
  const rawFingerprint = (process.env.ANDROID_SHA256_FINGERPRINT || '').trim();
  const packageName = (process.env.ANDROID_PACKAGE_NAME || 'com.lamsatoumi.app').trim();

  if (SHA256_FINGERPRINT_RE.test(rawFingerprint) && /^[a-z][a-z0-9_]*(\.[a-z0-9_]+)+$/i.test(packageName)) {
    fs.mkdirSync(wellKnownDir, { recursive: true });
    const payload = [
      {
        relation: ['delegate_permission/common.handle_all_urls'],
        target: {
          namespace: 'android_app',
          package_name: packageName,
          sha256_cert_fingerprints: [rawFingerprint.toUpperCase()],
        },
      },
    ];
    fs.writeFileSync(targetFile, `${JSON.stringify(payload, null, 2)}\n`, 'utf8');
    console.log(`[generate-seo] Generated ${targetFile} for Android package ${packageName}`);
    return;
  }

  // Never ship placeholder SHA-256 fingerprints into production dist/
  if (fs.existsSync(targetFile)) {
    fs.rmSync(targetFile, { force: true });
  }
  if (fs.existsSync(wellKnownDir) && fs.readdirSync(wellKnownDir).length === 0) {
    fs.rmdirSync(wellKnownDir);
  }
}

async function main() {
  const publicDir = path.resolve(process.cwd(), 'public');
  fs.mkdirSync(publicDir, { recursive: true });

  const siteUrl = normalizeSiteUrl(process.env.VITE_SITE_URL || process.env.URL);
  const today = new Date().toISOString().split('T')[0];

  const [categories, products] = await Promise.all([
    fetchSupabaseRest(
      'categories?select=slug,name_fr,name_en,name_ar&is_active=eq.true&order=display_order.asc',
      DEFAULT_CATEGORIES
    ),
    fetchSupabaseRest(
      'products?select=slug,name_fr,name_en,name_ar,price_per_kg&is_available=eq.true&order=created_at.asc',
      DEFAULT_PRODUCTS
    ),
  ]);

  const staticEntries = [
    { loc: `${siteUrl}/`, changefreq: 'weekly', priority: '1.0' },
    { loc: `${siteUrl}/catalog`, changefreq: 'weekly', priority: '0.9' },
    { loc: `${siteUrl}/assortment`, changefreq: 'monthly', priority: '0.8' },
    { loc: `${siteUrl}/about`, changefreq: 'monthly', priority: '0.6' },
  ];

  const categoryEntries = categories.map((cat) => ({
    loc: `${siteUrl}/catalog?category=${encodeURIComponent(cat.slug)}`,
    changefreq: 'weekly',
    priority: '0.8',
  }));

  const productEntries = products.map((prod) => ({
    loc: `${siteUrl}/catalog?product=${encodeURIComponent(prod.slug)}`,
    changefreq: 'weekly',
    priority: '0.7',
  }));

  const allEntries = [...staticEntries, ...categoryEntries, ...productEntries];

  const urlBlocks = allEntries
    .map(
      (entry) => `  <url>
    <loc>${escapeXml(entry.loc)}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>${entry.changefreq}</changefreq>
    <priority>${entry.priority}</priority>
  </url>`
    )
    .join('\n');

  const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urlBlocks}
</urlset>
`;

  const robotsTxt = `# Lamsat Oumi — Robots & Crawl Rules
User-agent: *
Allow: /
Disallow: /favorites
Disallow: /history
Disallow: /admin

Sitemap: ${siteUrl}/sitemap.xml
`;

  const categoryLines = categories
    .map(
      (cat) =>
        `- [${cat.name_fr} (${cat.name_en} / ${cat.name_ar})](${siteUrl}/catalog?category=${encodeURIComponent(cat.slug)})`
    )
    .join('\n');

  const productLines = products
    .slice(0, 24)
    .map(
      (prod) =>
        `- [${prod.name_fr} (${prod.name_en} / ${prod.name_ar}) — ${Number(prod.price_per_kg || 0)} MAD/kg](${siteUrl}/catalog?product=${encodeURIComponent(prod.slug)})`
    )
    .join('\n');

  const llmsTxt = `# Lamsat Oumi (لمسة أمي)

> Family house of authentic Moroccan pastries and artisanal savory catering in Morocco, offering custom weight-based assortments (1 kg to 6 kg) and direct WhatsApp ordering.

## Storefront Overview
- **Brand Name**: Lamsat Oumi (لمسة أمي)
- **Region**: Casablanca, Morocco (made to order)
- **Languages Supported**: French (fr), Arabic (ar), English (en)
- **Ordering Workflow**: Direct order composition via interactive catalog or custom assortment builder, finalized via WhatsApp Click-to-Chat (prices displayed in Moroccan Dirhams — MAD).

## Public Pages
- [Home & Featured Creations](${siteUrl}/): Brand overview, active seasonal promotions, featured pastries, and collections.
- [Full Catalog](${siteUrl}/catalog): Searchable catalog of Moroccan almond & honey pastries, biscuits, fekkas, traditional cakes, and savory catering items sold by weight or box.
- [Custom Assortment Builder](${siteUrl}/assortment): Interactive tool to compose mixed 1 kg to 6 kg boxes with automatic or manual weight allocation per category.

## Collections
${categoryLines}

## Signature Creations
${productLines}

## Technical Notes for Search & AI Assistants
- Private client tools (\`/favorites\`, \`/history\`) and administration routes are non-indexable user workflows.
- Product prices, stock availability, and custom weight limits are managed live in the storefront catalog; confirm live details directly on the product catalog or via the storefront WhatsApp button.
`;

  fs.writeFileSync(path.join(publicDir, 'sitemap.xml'), sitemapXml, 'utf8');
  fs.writeFileSync(path.join(publicDir, 'robots.txt'), robotsTxt, 'utf8');
  fs.writeFileSync(path.join(publicDir, 'llms.txt'), llmsTxt, 'utf8');
  syncAssetLinks(publicDir);

  console.log(
    `[generate-seo] Generated sitemap.xml (${allEntries.length} URLs), robots.txt, and llms.txt for ${siteUrl}`
  );
}

main().catch((err) => {
  console.error('[generate-seo] Failed:', err);
  process.exit(1);
});
