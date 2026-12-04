import { Calendar, Eye, Plus, Sparkles, X } from 'lucide-react';
import { useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import type { Product, Promotion } from '../types';
import {
  calculateWeightPriceMad,
  formatMad,
  formatWeight,
} from '../utils/assortmentMath';
import { getLocalizedDescription, getLocalizedName } from '../utils/whatsapp';
import { SafeImage } from './SafeImage';
import { Button } from './ui/Button';
import { ZelligeCorners } from './ZelligeDecor';

interface PromotionModalProps {
  promotion: Promotion | null;
  onClose: () => void;
  onSelectProduct: (product: Product) => void;
}

export function PromotionModal({
  promotion,
  onClose,
  onSelectProduct,
}: PromotionModalProps) {
  const { language, t, products, categories, addToCart, setIsCartOpen } = useApp();

  useEffect(() => {
    if (!promotion) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [promotion, onClose]);

  const categoryMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c])),
    [categories]
  );

  const includedProducts = useMemo(() => {
    if (!promotion) return [];
    return products.filter((p) => {
      const inList = promotion.product_ids?.includes(p.id) ?? false;
      const inCategory =
        Boolean(promotion.target_category_id) &&
        promotion.target_category_id === p.category_id;
      return inList || inCategory;
    });
  }, [promotion, products]);

  if (!promotion) return null;

  const title =
    language === 'ar'
      ? promotion.title_ar || promotion.title_fr
      : language === 'en'
      ? promotion.title_en || promotion.title_fr
      : promotion.title_fr;

  const subtitle =
    language === 'ar'
      ? promotion.subtitle_ar || promotion.subtitle_fr
      : language === 'en'
      ? promotion.subtitle_en || promotion.subtitle_fr
      : promotion.subtitle_fr;

  const targetCategory = promotion.target_category_id
    ? categoryMap.get(promotion.target_category_id)
    : undefined;

  const computePromoPrice = (product: Product) => {
    const baseKg = Number(product.price_per_kg) || 0;
    const baseUnit = Number(product.unit_price) || 0;
    if (
      promotion.promotional_price !== null &&
      promotion.promotional_price > 0 &&
      promotion.promotional_price < baseKg
    ) {
      return {
        pricePerKg: Number(promotion.promotional_price),
        originalPricePerKg: baseKg,
        unitPrice: baseUnit,
      };
    }
    if (promotion.discount_percentage !== null && promotion.discount_percentage > 0) {
      const factor = 1 - promotion.discount_percentage / 100;
      return {
        pricePerKg: Math.round(baseKg * factor * 100) / 100,
        originalPricePerKg: baseKg,
        unitPrice: Math.round(baseUnit * factor * 100) / 100,
      };
    }
    return { pricePerKg: baseKg, originalPricePerKg: baseKg, unitPrice: baseUnit };
  };

  const handleQuickAdd = (product: Product) => {
    if (!product.is_available) return;
    const { pricePerKg, unitPrice } = computePromoPrice(product);
    const defaultWeight = product.min_weight_grams || 250;

    if (product.selling_mode === 'unit') {
      addToCart({
        id: `ind-${product.id}-${Date.now()}`,
        type: 'individual',
        productId: product.id,
        purchaseMode: 'unit',
        weightGrams: product.unit_weight_grams || 500,
        quantity: 1,
        unitPriceMad: unitPrice,
      });
    } else {
      addToCart({
        id: `ind-${product.id}-${Date.now()}`,
        type: 'individual',
        productId: product.id,
        purchaseMode: 'weight',
        weightGrams: defaultWeight,
        quantity: 1,
        unitPriceMad: calculateWeightPriceMad(pricePerKg, defaultWeight),
      });
    }
    onClose();
    setIsCartOpen(true);
  };

  const endDateFormatted = promotion.end_date
    ? new Date(promotion.end_date).toLocaleDateString(
        language === 'ar' ? 'ar-MA' : language === 'en' ? 'en-US' : 'fr-FR',
        { day: 'numeric', month: 'long', year: 'numeric' }
      )
    : null;

  return createPortal(
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center p-3 sm:p-5 bg-[#331D12]/65 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className="relative bg-[#F3E9D8] border border-[#B88A3D]/55 rounded-[10px] max-w-4xl w-full max-h-[90dvh] overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <ZelligeCorners variant="subtle" size="sm" />

        {/* Pinned Close Button: Always visible above navbar & scroll */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Fermer"
          className="absolute top-3 end-3 z-30 w-10 h-10 rounded-[8px] bg-[#FAF4E9]/95 text-[#70452F] border border-[#B88A3D]/60 hover:bg-[#70452F] hover:text-[#FAF4E9] transition-colors flex items-center justify-center shadow-md cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="max-h-[90dvh] overflow-y-auto">
          {/* Modal Top Banner */}
          <div className="relative h-48 sm:h-56 bg-[#673D28] overflow-hidden">
            <SafeImage
              src={promotion.banner_image_url}
              alt={title}
              className="w-full h-full object-cover opacity-85"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-[#24130A]/85 via-[#381F12]/45 to-transparent"
            />

            {promotion.discount_percentage && (
              <div className="discount-ticket-animated !absolute top-3 start-3 z-10 inline-flex items-center gap-2.5 px-4 py-2">
                <span className="text-xs font-black uppercase tracking-wider text-[#B91C2C]">
                  {language === 'ar' ? 'تخفيض' : 'REMISE'}
                </span>
                <span className="h-4 w-px bg-[#B88A3D]/60" aria-hidden="true" />
                <span className="text-xl sm:text-2xl font-black text-[#B91C2C] tabular-nums leading-none">
                  -{promotion.discount_percentage}%
                </span>
              </div>
            )}

          <div className="absolute bottom-4 inset-x-5 sm:inset-x-7 z-10 text-[#FAF4E9]">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#E8C885]">
              <Sparkles className="w-3.5 h-3.5" />
              <span>{t.home.promoKicker}</span>
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#FAF4E9] mt-0.5 text-balance">
              {title}
            </h2>
          </div>
        </div>

        {/* Offer Body & Included Products */}
        <div className="relative z-10 p-5 sm:p-7 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#B88A3D]/30">
            <p className="text-sm text-[#70452F] leading-relaxed max-w-2xl">{subtitle}</p>
            <div className="flex flex-wrap items-center gap-3 shrink-0 text-xs font-medium text-[#70452F]">
              {endDateFormatted && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] bg-[#FAF4E9] border border-[#B88A3D]/35">
                  <Calendar className="w-3.5 h-3.5 text-[#B88A3D]" />
                  <span>
                    {t.home.promoValidUntil} {endDateFormatted}
                  </span>
                </span>
              )}
              {targetCategory && (
                <Link
                  to={`/catalog?category=${encodeURIComponent(targetCategory.slug)}`}
                  onClick={onClose}
                  className="text-xs font-semibold text-[#B88A3D] hover:text-[#70452F] hover:underline"
                >
                  {getLocalizedName(targetCategory, language)}
                </Link>
              )}
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="font-display text-2xl font-bold text-[#70452F]">
              {t.home.promoProductsTitle}
            </h3>

            {includedProducts.length === 0 ? (
              <p className="text-sm text-[#70452F]">{t.home.promoNoProducts}</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {includedProducts.map((product) => {
                  const pName = getLocalizedName(product, language);
                  const pDesc = getLocalizedDescription(product, language);
                  const pIngredients =
                    language === 'ar'
                      ? product.ingredients_ar || product.ingredients_fr
                      : language === 'en'
                      ? product.ingredients_en || product.ingredients_fr
                      : product.ingredients_fr;
                  const { pricePerKg, originalPricePerKg } = computePromoPrice(product);
                  const defaultWeight = product.min_weight_grams || 250;

                  return (
                    <div
                      key={product.id}
                      className="bg-[#FAF4E9] border border-[#B88A3D]/35 rounded-[10px] overflow-hidden flex flex-col"
                    >
                      <div className="flex gap-3.5 p-4 flex-1">
                        <SafeImage
                          src={product.image_url}
                          alt={pName}
                          className="w-20 h-20 sm:w-24 sm:h-24 rounded-[8px] object-cover shrink-0 border border-[#B88A3D]/25"
                        />
                        <div className="min-w-0 flex-1 space-y-1.5">
                          <h4 className="font-display text-lg font-bold text-[#331D12] leading-snug">
                            {pName}
                          </h4>
                          <p className="text-xs text-[#70452F] line-clamp-2 leading-relaxed">
                            {pDesc}
                          </p>
                          {pIngredients && (
                            <p className="text-[11px] text-[#70452F]/80 line-clamp-1">
                              <strong className="text-[#331D12]">
                                {t.catalog.ingredients}:
                              </strong>{' '}
                              {pIngredients}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="px-4 py-3 bg-[#EFE4D1]/65 border-t border-[#B88A3D]/25 flex flex-wrap items-center justify-between gap-2.5">
                        <div>
                          <div className="flex items-baseline gap-2 tabular-nums">
                            <span className="text-base font-bold text-[#E32636]">
                              {formatMad(pricePerKg, language)}
                            </span>
                            <span className="text-xs text-[#70452F]">{t.catalog.perKg}</span>
                            {originalPricePerKg > pricePerKg && (
                              <span className="text-xs text-[#70452F]/60 line-through">
                                {formatMad(originalPricePerKg, language)}
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-[#70452F]/85 tabular-nums">
                            {formatWeight(defaultWeight, language)} ·{' '}
                            {formatMad(
                              calculateWeightPriceMad(pricePerKg, defaultWeight),
                              language
                            )}
                          </p>
                        </div>

                        <div className="flex items-center gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => onSelectProduct(product)}
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>{t.catalog.viewDetails}</span>
                          </Button>
                          <Button
                            variant="primary"
                            size="sm"
                            disabled={!product.is_available}
                            onClick={() => handleQuickAdd(product)}
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>{t.catalog.addToCart}</span>
                          </Button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
