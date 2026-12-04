import { Heart, Minus, Plus, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useApp } from '../context/AppContext';
import type { Category, Product } from '../types';
import {
  calculateWeightPriceMad,
  formatMad,
  formatWeight,
  getEffectivePricePerKg,
  getEffectiveUnitPrice,
} from '../utils/assortmentMath';
import {
  buildProductInquiryMessage,
  buildWhatsappUrl,
  getLocalizedDescription,
  getLocalizedName,
} from '../utils/whatsapp';
import { SafeImage } from './SafeImage';
import { Button, buttonClasses } from './ui/Button';
import { WhatsappIcon } from './WhatsappIcon';
import { ZelligeCorners } from './ZelligeDecor';

interface ProductModalProps {
  product: Product | null;
  category?: Category;
  onClose: () => void;
}

export function ProductModal({ product, category, onClose }: ProductModalProps) {
  const {
    language,
    promotions,
    settings,
    addToCart,
    setIsCartOpen,
    setActiveSeoProduct,
    isProductFavorite,
    toggleFavoriteProduct,
    t,
  } = useApp();

  const [purchaseMode, setPurchaseMode] = useState<'weight' | 'unit'>('weight');
  const [weightGrams, setWeightGrams] = useState<number>(500);
  const [quantity, setQuantity] = useState<number>(1);

  useEffect(() => {
    setActiveSeoProduct(product);
    return () => setActiveSeoProduct(null);
  }, [product, setActiveSeoProduct]);

  useEffect(() => {
    if (!product) return;
    setPurchaseMode(product.selling_mode === 'unit' ? 'unit' : 'weight');
    setWeightGrams(Math.max(product.min_weight_grams || 250, 500));
    setQuantity(1);
  }, [product]);

  useEffect(() => {
    if (!product) return;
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
  }, [product, onClose]);

  if (!product) return null;

  const isFavorite = isProductFavorite(product.id);

  const name = getLocalizedName(product, language);
  const desc = getLocalizedDescription(product, language);
  const catName = category ? getLocalizedName(category, language) : '';
  const ingredients =
    language === 'ar'
      ? product.ingredients_ar || product.ingredients_fr
      : language === 'en'
      ? product.ingredients_en || product.ingredients_fr
      : product.ingredients_fr;

  const unitLabel =
    language === 'ar'
      ? product.unit_label_ar
      : language === 'en'
      ? product.unit_label_en
      : product.unit_label_fr;

  const { pricePerKg, originalPricePerKg, activePromo } = getEffectivePricePerKg(
    product,
    promotions
  );
  const { unitPrice, originalUnitPrice } = getEffectiveUnitPrice(product, promotions);

  const selectedUnitPrice =
    purchaseMode === 'weight'
      ? calculateWeightPriceMad(pricePerKg, weightGrams)
      : unitPrice;

  const totalLinePrice = Math.round(selectedUnitPrice * quantity * 100) / 100;

  const weightPresets = [250, 500, 750, 1000, 1500, 2000].filter(
    (w) => w >= (product.min_weight_grams || 250)
  );

  const handleAdd = () => {
    if (!product.is_available) return;
    addToCart({
      id: `ind-${product.id}-${purchaseMode}-${weightGrams}-${Date.now()}`,
      type: 'individual',
      productId: product.id,
      purchaseMode,
      weightGrams: purchaseMode === 'weight' ? weightGrams : product.unit_weight_grams || 500,
      quantity,
      unitPriceMad: selectedUnitPrice,
    });
    onClose();
    setIsCartOpen(true);
  };

  const whatsappInquiryUrl = buildWhatsappUrl(
    settings.whatsapp_number,
    buildProductInquiryMessage(product, settings, language)
  );

  return createPortal(
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center p-3 sm:p-5 bg-[#331D12]/65 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={name}
    >
      <div
        className="relative bg-[#F3E9D8] border border-[#B88A3D]/50 rounded-[10px] max-w-4xl w-full max-h-[90dvh] overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Pinned Favourite + Close Buttons */}
        <div className="absolute top-3 end-3 z-30 flex items-center gap-2">
          <button
            type="button"
            onClick={() => toggleFavoriteProduct(product.id)}
            aria-pressed={isFavorite}
            aria-label={isFavorite ? t.catalog.removeFromFavorites : t.catalog.addToFavorites}
            className="w-10 h-10 rounded-[8px] border border-[#B88A3D]/60 bg-[#FAF4E9]/95 hover:bg-white transition-colors flex items-center justify-center shadow-md cursor-pointer"
          >
            <Heart
              className={`w-5 h-5 ${
                isFavorite ? 'fill-[#E32636] text-[#E32636]' : 'text-[#70452F]'
              }`}
            />
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="w-10 h-10 rounded-[8px] border border-[#B88A3D]/60 bg-[#FAF4E9]/95 text-[#70452F] hover:bg-[#70452F] hover:text-[#FAF4E9] transition-colors flex items-center justify-center shadow-md cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Modal Body */}
        <div className="max-h-[90dvh] overflow-y-auto grid grid-cols-1 md:grid-cols-2">
          <div className="relative bg-[#EAE0CD] h-56 sm:h-72 md:h-auto md:min-h-[420px]">
            <SafeImage
              src={product.image_url}
              alt={name}
              fallbackLabel={name}
              eager
              className="w-full h-full object-cover"
            />
          </div>

          <div className="relative overflow-hidden p-5 sm:p-7 md:p-8 flex flex-col justify-between gap-6">
            <ZelligeCorners variant="subtle" size="sm" />
            <div className="relative z-10 md:pe-10">
              <div className="flex items-center gap-2 text-xs text-[#70452F] mb-2">
                <span className="font-semibold">{catName}</span>
                {activePromo?.discount_percentage && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center px-1.5 py-0.5 rounded-[4px] bg-[#563321] text-[#FFF600] font-bold tabular-nums">
                      -{activePromo.discount_percentage}%
                    </span>
                  </>
                )}
              </div>

              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#331D12] mb-2">
                {name}
              </h2>
              <p className="text-sm text-[#70452F] leading-relaxed mb-5">{desc}</p>

              {/* Selling Mode Selector */}
              {product.selling_mode === 'both' && (
                <div className="flex items-center gap-1 p-1 bg-[#E7DAC3] rounded-[8px] mb-4 w-fit border border-[#B88A3D]/25">
                  <button
                    type="button"
                    onClick={() => setPurchaseMode('weight')}
                    className={`px-3.5 py-1.5 text-xs font-semibold rounded-[6px] transition-colors whitespace-nowrap cursor-pointer ${
                      purchaseMode === 'weight'
                        ? 'bg-[#70452F] text-[#FAF4E9] shadow-xs'
                        : 'text-[#70452F] hover:text-[#331D12]'
                    }`}
                  >
                    {t.catalog.byWeight} ({formatMad(pricePerKg, language)} {t.catalog.perKg})
                  </button>
                  <button
                    type="button"
                    onClick={() => setPurchaseMode('unit')}
                    className={`px-3.5 py-1.5 text-xs font-semibold rounded-[6px] transition-colors whitespace-nowrap cursor-pointer ${
                      purchaseMode === 'unit'
                        ? 'bg-[#70452F] text-[#FAF4E9] shadow-xs'
                        : 'text-[#70452F] hover:text-[#331D12]'
                    }`}
                  >
                    {t.catalog.byUnit} ({unitLabel})
                  </button>
                </div>
              )}

              {purchaseMode === 'weight' ? (
                <div className="mb-5">
                  <div className="flex items-center justify-between text-xs text-[#70452F] mb-2">
                    <span>{t.builder.customGrams}</span>
                    <span className="tabular-nums font-semibold text-[#331D12]">
                      {formatMad(pricePerKg, language)} {t.catalog.perKg}
                      {originalPricePerKg > pricePerKg && (
                        <span className="ms-2 line-through text-[#70452F]/55">
                          {formatMad(originalPricePerKg, language)}
                        </span>
                      )}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {weightPresets.map((w) => (
                      <button
                        key={w}
                        type="button"
                        onClick={() => setWeightGrams(w)}
                        className={`px-3 py-1.5 rounded-[8px] text-xs font-semibold border tabular-nums transition-colors cursor-pointer ${
                          weightGrams === w
                            ? 'border-[#70452F] bg-[#70452F] text-[#FAF4E9]'
                            : 'border-[#B88A3D]/40 bg-[#FAF4E9] text-[#331D12] hover:border-[#70452F]'
                        }`}
                      >
                        {formatWeight(w, language)}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="mb-5 p-3.5 rounded-[8px] bg-[#FAF4E9] border border-[#B88A3D]/35 flex items-center justify-between text-sm">
                  <span className="font-semibold text-[#331D12]">{unitLabel}</span>
                  <div className="flex items-baseline gap-2 tabular-nums">
                    <span className="font-bold text-[#331D12]">
                      {formatMad(unitPrice, language)}
                    </span>
                    {originalUnitPrice > unitPrice && (
                      <span className="text-xs line-through text-[#70452F]/55">
                        {formatMad(originalUnitPrice, language)}
                      </span>
                    )}
                  </div>
                </div>
              )}

              {ingredients && (
                <div className="mb-4 pt-4 border-t border-[#B88A3D]/25">
                  <h4 className="text-xs font-semibold text-[#70452F] mb-1">
                    {t.catalog.ingredients}
                  </h4>
                  <p className="text-xs text-[#331D12]/85 leading-relaxed">{ingredients}</p>
                </div>
              )}

              {(product.calories_per_100g || product.nutrition_notes) && (
                <div className="mb-4 text-xs text-[#70452F] flex flex-wrap items-center gap-2">
                  {product.calories_per_100g && (
                    <span className="font-semibold text-[#331D12] tabular-nums">
                      {product.calories_per_100g} {t.catalog.caloriesPer100g}
                    </span>
                  )}
                  {product.calories_per_100g && product.nutrition_notes && (
                    <span aria-hidden="true">·</span>
                  )}
                  {product.nutrition_notes && <span>{product.nutrition_notes}</span>}
                </div>
              )}
            </div>

            <div className="relative z-10 pt-4 border-t border-[#B88A3D]/25 space-y-3">
              <div className="flex items-center justify-between gap-3 sm:gap-4">
                <div className="flex items-center border border-[#B88A3D]/45 bg-[#FAF4E9] rounded-[8px]">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    aria-label="Diminuer"
                    className="p-2.5 text-[#70452F] hover:text-[#331D12] cursor-pointer"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="px-3 text-sm font-semibold tabular-nums text-[#331D12]">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.min(100, q + 1))}
                    aria-label="Augmenter"
                    className="p-2.5 text-[#70452F] hover:text-[#331D12] cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                <Button
                  variant="primary"
                  size="lg"
                  disabled={!product.is_available}
                  onClick={handleAdd}
                  className="flex-1 tabular-nums"
                >
                  {product.is_available
                    ? `${t.catalog.addToCart} · ${formatMad(totalLinePrice, language)}`
                    : t.catalog.unavailable}
                </Button>
              </div>

              {whatsappInquiryUrl && (
                <a
                  href={whatsappInquiryUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={buttonClasses({ variant: 'whatsapp', size: 'md', fullWidth: true })}
                >
                  <WhatsappIcon className="w-4 h-4 text-white" />
                  <span>{t.catalog.askWhatsapp}</span>
                </a>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
