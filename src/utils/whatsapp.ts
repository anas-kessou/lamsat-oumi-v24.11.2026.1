import type {
  ApplicationSettings,
  CartItem,
  Category,
  Language,
  Product,
} from '../types';
import { formatMad, formatWeight } from './assortmentMath';
import { sanitizeMultiline, sanitizeSingleLine } from './security';

export function sanitizeWhatsappNumber(raw: string): string {
  return raw.replace(/[^0-9]/g, '').slice(0, 15);
}

export function isValidWhatsappNumber(raw: string): boolean {
  const digits = sanitizeWhatsappNumber(raw);
  return digits.length >= 8 && digits.length <= 15;
}

export function isSafeExternalUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed || trimmed.length > 2048) return false;
  // eslint-disable-next-line no-control-regex
  if (/[\u0000-\u001F\u007F]/.test(trimmed)) return false;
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

export function getLocalizedName(
  item: { name_fr: string; name_ar: string; name_en: string },
  language: Language
): string {
  if (language === 'ar') return item.name_ar || item.name_fr;
  if (language === 'en') return item.name_en || item.name_fr;
  return item.name_fr;
}

export function getLocalizedDescription(
  item: { description_fr: string; description_ar: string; description_en: string },
  language: Language
): string {
  if (language === 'ar') return item.description_ar || item.description_fr;
  if (language === 'en') return item.description_en || item.description_fr;
  return item.description_fr;
}

export function getLocalizedStoreName(storeName: string, language: Language): string {
  const trimmed = (storeName || '').trim();
  const isDefaultBrand =
    !trimmed ||
    trimmed === 'Lamsat Oumi (لمسة أمي)' ||
    trimmed.toLowerCase() === 'lamsat oumi';

  if (language === 'ar') {
    if (isDefaultBrand) return 'لمسة أمي';
    const parenArabic = trimmed.match(/\(([^)]*[\u0600-\u06FF][^)]*)\)/);
    if (parenArabic?.[1]) return parenArabic[1].trim();
    return trimmed;
  }

  if (isDefaultBrand) return 'Lamsat Oumi';
  return trimmed;
}

export function buildWhatsappUrl(phoneNumber: string, message: string): string {
  if (!isValidWhatsappNumber(phoneNumber)) return '';
  const cleanPhone = sanitizeWhatsappNumber(phoneNumber);
  const cleanMessage = sanitizeMultiline(message, 4000);
  const url = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(cleanMessage)}`;
  return isSafeExternalUrl(url) ? url : '';
}

interface OrderMessageParams {
  items: CartItem[];
  products: Product[];
  categories: Category[];
  settings: ApplicationSettings;
  language: Language;
  customerNotes?: string;
}

export function buildWhatsappOrderMessage({
  items,
  products,
  categories,
  settings,
  language,
  customerNotes = '',
}: OrderMessageParams): string {
  const productMap = new Map(products.map((p) => [p.id, p]));
  const categoryMap = new Map(categories.map((c) => [c.id, c]));

  const individualItems = items.filter((item) => item.type === 'individual');
  const assortmentItems = items.filter((item) => item.type === 'assortment');

  const grandTotal = items.reduce((sum, item) => sum + item.unitPriceMad * item.quantity, 0);

  const brandName = sanitizeSingleLine(getLocalizedStoreName(settings.store_name, language), 80);
  const greetingRaw =
    language === 'ar'
      ? settings.whatsapp_greeting_ar || `السلام عليكم ${brandName}! 🌸`
      : language === 'en'
      ? settings.whatsapp_greeting_en || `Hello ${brandName}! 🌸`
      : settings.whatsapp_greeting_fr || `Bonjour ${brandName} ! 🌸`;
  const greeting = sanitizeSingleLine(greetingRaw, 160);

  const intro =
    language === 'ar'
      ? 'أود طلب هذه التشكيلة:'
      : language === 'en'
      ? 'I would like to place the following order:'
      : 'Je souhaite passer cette commande :';

  const headerTitle =
    language === 'ar'
      ? '*🛍️ تفاصيل الطلب*'
      : language === 'en'
      ? '*🛍️ ORDER DETAILS*'
      : '*🛍️ DÉTAILS DE LA COMMANDE*';

  const lines: string[] = [greeting, '', intro, '', headerTitle, ''];

  if (individualItems.length > 0) {
    const indHeader =
      language === 'ar'
        ? '*المنتجات الفردية:*'
        : language === 'en'
        ? '*Individual Products:*'
        : '*Produits individuels :*';
    lines.push(indHeader);
    lines.push('');

    for (const item of individualItems) {
      const product = productMap.get(item.productId);
      const name = sanitizeSingleLine(product ? getLocalizedName(product, language) : 'Produit', 120);
      const lineTotal = item.unitPriceMad * item.quantity;

      if (item.purchaseMode === 'weight') {
        const wLabel = formatWeight(item.weightGrams, language);
        const qtyPrefix = item.quantity > 1 ? `${item.quantity} × ` : '';
        if (language === 'ar') {
          lines.push(`- ${qtyPrefix}${wLabel} من ${name} : ${formatMad(lineTotal, language)}`);
        } else if (language === 'en') {
          lines.push(`- ${qtyPrefix}${wLabel} of ${name}: ${formatMad(lineTotal, language)}`);
        } else {
          lines.push(`- ${qtyPrefix}${wLabel} de ${name} : ${formatMad(lineTotal, language)}`);
        }
      } else {
        const unitLabel = sanitizeSingleLine(
          product
            ? language === 'ar'
              ? product.unit_label_ar
              : language === 'en'
              ? product.unit_label_en
              : product.unit_label_fr
            : '',
          60
        );
        if (language === 'ar') {
          lines.push(`- ${item.quantity} ${unitLabel} ${name} : ${formatMad(lineTotal, language)}`);
        } else if (language === 'en') {
          lines.push(`- ${item.quantity} × ${unitLabel} ${name}: ${formatMad(lineTotal, language)}`);
        } else {
          lines.push(`- ${item.quantity} ${unitLabel} de ${name} : ${formatMad(lineTotal, language)}`);
        }
      }
    }
    lines.push('');
  }

  if (assortmentItems.length > 0) {
    assortmentItems.forEach((item, index) => {
      const safeAssortTitle = sanitizeSingleLine(item.assortment.title, 80);
      const boxTitle =
        language === 'ar'
          ? `*🎁 ${safeAssortTitle || 'تشكيلتي المخصصة'}${assortmentItems.length > 1 ? ` #${index + 1}` : ''} :*`
          : language === 'en'
          ? `*🎁 ${safeAssortTitle || 'Custom Assortment Box'}${assortmentItems.length > 1 ? ` #${index + 1}` : ''}:*`
          : `*🎁 ${safeAssortTitle || 'Composition de mon assortiment personnalisé'}${assortmentItems.length > 1 ? ` #${index + 1}` : ''} :*`;
      lines.push(boxTitle);
      lines.push('');

      const weightLabel =
        language === 'ar'
          ? `الوزن الإجمالي : ${formatWeight(item.assortment.totalWeightGrams, language)}${item.quantity > 1 ? ` (× ${item.quantity})` : ''}`
          : language === 'en'
          ? `Total weight: ${formatWeight(item.assortment.totalWeightGrams, language)}${item.quantity > 1 ? ` (× ${item.quantity})` : ''}`
          : `Poids total : ${formatWeight(item.assortment.totalWeightGrams, language)}${item.quantity > 1 ? ` (× ${item.quantity})` : ''}`;
      lines.push(weightLabel);
      lines.push('');

      for (const catAlloc of item.assortment.categories) {
        const cat = categoryMap.get(catAlloc.categoryId);
        const catName = sanitizeSingleLine(cat ? getLocalizedName(cat, language) : 'Catégorie', 120);
        const catSub = catAlloc.items.reduce((s, p) => s + p.priceMad, 0);
        lines.push(`- *${catName}* : ${formatWeight(catAlloc.allocatedGrams, language)} (${formatMad(catSub, language)})`);
        for (const pItem of catAlloc.items) {
          const p = productMap.get(pItem.productId);
          const pName = sanitizeSingleLine(p ? getLocalizedName(p, language) : 'Création', 120);
          lines.push(`   • ${pName} : ${formatWeight(pItem.weightGrams, language)} (${formatMad(pItem.priceMad, language)})`);
        }
      }

      const boxSubtotal = item.unitPriceMad * item.quantity;
      const boxPriceLine =
        language === 'ar'
          ? `سعر التشكيلة : ${formatMad(boxSubtotal, language)}`
          : language === 'en'
          ? `Box subtotal: ${formatMad(boxSubtotal, language)}`
          : `Sous-total assortiment : ${formatMad(boxSubtotal, language)}`;
      lines.push(boxPriceLine);
      lines.push('');
    });
  }

  const totalLine =
    language === 'ar'
      ? `*💰 المجموع الإجمالي : ${formatMad(grandTotal, language)}*`
      : language === 'en'
      ? `*💰 TOTAL: ${formatMad(grandTotal, language)}*`
      : `*💰 TOTAL : ${formatMad(grandTotal, language)}*`;
  lines.push(totalLine);

  const cleanNotes = sanitizeMultiline(customerNotes, 500);
  if (cleanNotes) {
    lines.push('');
    const noteLabel =
      language === 'ar'
        ? `*📝 ملاحظات :* ${cleanNotes}`
        : language === 'en'
        ? `*📝 Notes:* ${cleanNotes}`
        : `*📝 Précisions :* ${cleanNotes}`;
    lines.push(noteLabel);
  }

  lines.push('');
  const closing =
    language === 'ar'
      ? 'شكراً لكم على تأكيد التوفر وموعد التوصيل.'
      : language === 'en'
      ? 'Please confirm availability and delivery arrangements with me.'
      : 'Merci de me confirmer la disponibilité et les modalités de livraison.';
  lines.push(closing);

  return lines.join('\n');
}

export function buildProductInquiryMessage(
  product: Product,
  settings: ApplicationSettings,
  language: Language
): string {
  const name = sanitizeSingleLine(getLocalizedName(product, language), 120);
  const brandName = sanitizeSingleLine(getLocalizedStoreName(settings.store_name, language), 80);
  if (language === 'ar') {
    return `السلام عليكم ${brandName}! 🌸\nلدي استفسار بخصوص "${name}" (التوفر، المكونات أو الطلب).`;
  }
  if (language === 'en') {
    return `Hello ${brandName}! 🌸\nI would like to ask about "${name}" (availability, ingredients, or ordering).`;
  }
  return `Bonjour ${brandName} ! 🌸\nJe souhaite obtenir des renseignements sur "${name}" (disponibilité, ingrédients ou commande).`;
}

export function buildGeneralContactMessage(
  settings: ApplicationSettings,
  language: Language
): string {
  const brandName = sanitizeSingleLine(getLocalizedStoreName(settings.store_name, language), 80);
  if (language === 'ar') {
    return `السلام عليكم ${brandName}! 🌸\nأود الاستفسار عن الحلويات والمملحات وطريقة الطلب.`;
  }
  if (language === 'en') {
    return `Hello ${brandName}! 🌸\nI would like to inquire about your pastries and catering options.`;
  }
  return `Bonjour ${brandName} ! 🌸\nJe souhaite échanger avec vous au sujet de vos pâtisseries et commandes sur mesure.`;
}

export function buildWhatsappSupportMessage(
  settings: ApplicationSettings,
  language: Language
): string {
  const brandName = sanitizeSingleLine(getLocalizedStoreName(settings.store_name, language), 80);
  if (language === 'ar') {
    return `السلام عليكم، أحتاج إلى المساعدة بخصوص تطبيق ${brandName}.`;
  }
  if (language === 'en') {
    return `Hello, I need assistance with the ${brandName} application.`;
  }
  return `Bonjour, j'ai besoin d'aide concernant l'application ${brandName}.`;
}
