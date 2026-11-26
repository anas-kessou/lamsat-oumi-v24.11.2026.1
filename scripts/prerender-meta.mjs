import fs from 'node:fs';
import path from 'node:path';

const FALLBACK_SITE_URL = 'https://lamsatoumi.ma';

function normalizeSiteUrl(raw) {
  if (!raw || typeof raw !== 'string') return FALLBACK_SITE_URL;
  const trimmed = raw.trim().replace(/\/+$/, '');
  return /^https?:\/\//i.test(trimmed) ? trimmed : FALLBACK_SITE_URL;
}

function escapeHtmlAttr(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function escapeHtmlText(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function replaceOrInsertHeadTag(html, regex, replacement) {
  if (regex.test(html)) {
    return html.replace(regex, replacement);
  }
  return html.replace('</head>', `    ${replacement}\n  </head>`);
}

function injectRouteSeo(templateHtml, meta) {
  let out = templateHtml;

  out = out.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtmlText(meta.title)}</title>`);

  out = replaceOrInsertHeadTag(
    out,
    /<meta\s+name="description"[^>]*>/i,
    `<meta name="description" content="${escapeHtmlAttr(meta.description)}" />`
  );
  out = replaceOrInsertHeadTag(
    out,
    /<meta\s+property="og:title"[^>]*>/i,
    `<meta property="og:title" content="${escapeHtmlAttr(meta.title)}" />`
  );
  out = replaceOrInsertHeadTag(
    out,
    /<meta\s+property="og:description"[^>]*>/i,
    `<meta property="og:description" content="${escapeHtmlAttr(meta.description)}" />`
  );
  out = replaceOrInsertHeadTag(
    out,
    /<meta\s+property="og:url"[^>]*>/i,
    `<meta property="og:url" content="${escapeHtmlAttr(meta.canonicalUrl)}" />`
  );
  out = replaceOrInsertHeadTag(
    out,
    /<meta\s+property="og:image"[^>]*>/i,
    `<meta property="og:image" content="${escapeHtmlAttr(meta.ogImage)}" />`
  );
  out = replaceOrInsertHeadTag(
    out,
    /<meta\s+name="twitter:title"[^>]*>/i,
    `<meta name="twitter:title" content="${escapeHtmlAttr(meta.title)}" />`
  );
  out = replaceOrInsertHeadTag(
    out,
    /<meta\s+name="twitter:description"[^>]*>/i,
    `<meta name="twitter:description" content="${escapeHtmlAttr(meta.description)}" />`
  );
  out = replaceOrInsertHeadTag(
    out,
    /<meta\s+name="twitter:image"[^>]*>/i,
    `<meta name="twitter:image" content="${escapeHtmlAttr(meta.ogImage)}" />`
  );
  out = replaceOrInsertHeadTag(
    out,
    /<link\s+rel="canonical"[^>]*>/i,
    `<link rel="canonical" href="${escapeHtmlAttr(meta.canonicalUrl)}" />`
  );

  const safeJsonLd = JSON.stringify(meta.jsonLd).replace(/</g, '\\u003c');
  out = replaceOrInsertHeadTag(
    out,
    /<script\s+id="lamsat-jsonld"[^>]*>[\s\S]*?<\/script>/i,
    `<script id="lamsat-jsonld" type="application/ld+json">${safeJsonLd}</script>`
  );

  return out;
}

function main() {
  const distDir = path.resolve(process.cwd(), 'dist');
  const indexHtmlPath = path.join(distDir, 'index.html');
  if (!fs.existsSync(indexHtmlPath)) {
    throw new Error('dist/index.html not found. Run vite build first.');
  }

  const siteUrl = normalizeSiteUrl(process.env.VITE_SITE_URL || process.env.URL);
  const templateHtml = fs.readFileSync(indexHtmlPath, 'utf8');
  const ogImage = `${siteUrl}/icons/icon-512x512.png`;

  const organizationNode = {
    '@type': ['Organization', 'Bakery'],
    '@id': `${siteUrl}/#organization`,
    name: 'Lamsat Oumi (لمسة أمي)',
    url: siteUrl,
    logo: ogImage,
    image: ogImage,
    description:
      'Maison familiale de pâtisserie marocaine authentique et traiteur salé artisanal à Casablanca.',
    areaServed: { '@type': 'Country', name: 'Morocco' },
  };

  const websiteNode = {
    '@type': 'WebSite',
    '@id': `${siteUrl}/#website`,
    name: 'Lamsat Oumi (لمسة أمي)',
    url: siteUrl,
    inLanguage: 'fr',
    publisher: { '@id': `${siteUrl}/#organization` },
  };

  const routes = [
    {
      outFile: indexHtmlPath,
      meta: {
        title: 'Lamsat Oumi (لمسة أمي) — Pâtisserie Marocaine Artisanale & Traiteur',
        description:
          'Maison familiale de pâtisserie marocaine authentique et traiteur salé sur mesure — assortiments au poids et commande directe via WhatsApp.',
        canonicalUrl: `${siteUrl}/`,
        ogImage,
        jsonLd: {
          '@context': 'https://schema.org',
          '@graph': [
            organizationNode,
            websiteNode,
            {
              '@type': 'BreadcrumbList',
              itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Accueil', item: `${siteUrl}/` }],
            },
          ],
        },
      },
    },
    {
      outFile: path.join(distDir, 'catalog', 'index.html'),
      meta: {
        title: 'Catalogue Pâtisseries Marocaines & Salés — Lamsat Oumi',
        description:
          'Découvrez nos pâtisseries marocaines aux amandes et au miel, biscuits traditionnels et mignardises salées vendus au poids ou à la boîte.',
        canonicalUrl: `${siteUrl}/catalog`,
        ogImage,
        jsonLd: {
          '@context': 'https://schema.org',
          '@graph': [
            organizationNode,
            websiteNode,
            {
              '@type': 'BreadcrumbList',
              itemListElement: [
                { '@type': 'ListItem', position: 1, name: 'Accueil', item: `${siteUrl}/` },
                { '@type': 'ListItem', position: 2, name: 'Catalogue', item: `${siteUrl}/catalog` },
              ],
            },
          ],
        },
      },
    },
    {
      outFile: path.join(distDir, 'assortment', 'index.html'),
      meta: {
        title: 'Composer votre Assortiment Sur Mesure (1 kg à 6 kg) — Lamsat Oumi',
        description:
          'Créez votre coffret de pâtisserie marocaine et salés sur mesure de 1 kg à 6 kg avec calcul précis du poids et commande via WhatsApp.',
        canonicalUrl: `${siteUrl}/assortment`,
        ogImage,
        jsonLd: {
          '@context': 'https://schema.org',
          '@graph': [
            organizationNode,
            websiteNode,
            {
              '@type': 'BreadcrumbList',
              itemListElement: [
                { '@type': 'ListItem', position: 1, name: 'Accueil', item: `${siteUrl}/` },
                { '@type': 'ListItem', position: 2, name: 'Assortiment', item: `${siteUrl}/assortment` },
              ],
            },
          ],
        },
      },
    },
  ];

  for (const route of routes) {
    fs.mkdirSync(path.dirname(route.outFile), { recursive: true });
    const html = injectRouteSeo(templateHtml, route.meta);
    fs.writeFileSync(route.outFile, html, 'utf8');
  }

  console.log('[prerender-meta] Wrote static SEO HTML entrypoints for /, /catalog, and /assortment.');
}

main();
