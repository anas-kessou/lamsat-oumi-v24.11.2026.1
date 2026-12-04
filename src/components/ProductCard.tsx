import { Heart, Plus } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { Category, Product } from '../types';
import {
  calculateWeightPriceMad,
  formatMad,
  formatWeight,
  getEffectivePricePerKg,
  getEffectiveUnitPrice,
} from '../utils/assortmentMath';
import { getLocalizedDescription, getLocalizedName } from '../utils/whatsapp';
import { SafeImage } from './SafeImage';
import { Button } from './ui/Button';

interface ProductCardProps {
  product: Product;
  category?: Category;
  onSelect: (product: Product) => void;
}

export function ProductCard({ product, category, onSelect }: ProductCardProps) {
  const { language, promotions, addToCart, isProductFavorite, toggleFavoriteProduct, t } = useApp();
  const isFavorite = isProductFavorite(product.id);

  const name = getLocalizedName(product, language);
  const desc = getLocalizedDescription(product, language);
  const catName = category ? getLocalizedName(category, language) : '';

  const { pricePerKg, originalPricePerKg, activePromo } = getEffectivePricePerKg(
    product,
    promotions
  );
  const { unitPrice } = getEffectiveUnitPrice(product, promotions);

  const defaultWeight = product.min_weight_grams || 250;
  const quickPrice =
    product.selling_mode === 'unit'
      ? unitPrice
      : calculateWeightPriceMad(pricePerKg, defaultWeight);

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!product.is_available) return;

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
  };

  return (
    <article
      onClick={() => onSelect(product)}
      className="group bg-[#FAF4E9] border border-[#B88A3D]/30 rounded-[10px] overflow-hidden flex flex-col cursor-pointer transition-all duration-200 hover:-translate-y-0.5 hover:border-[#B88A3D] hover:shadow-sm"
    >
      <div className="relative aspect-[4/3] bg-[#EAE0CD] overflow-hidden">
        <SafeImage
          src={product.image_url}
          alt={name}
          fallbackLabel={name}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            toggleFavoriteProduct(product.id);
          }}
          aria-pressed={isFavorite}
          aria-label={isFavorite ? t.catalog.removeFromFavorites : t.catalog.addToFavorites}
          className="absolute top-2.5 end-2.5 z-10 w-9 h-9 rounded-[8px] bg-[#FAF4E9]/92 hover:bg-white border border-[#B88A3D]/45 shadow-xs flex items-center justify-center transition-colors cursor-pointer touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B88A3D]"
        >
          <Heart
            className={`w-4 h-4 transition-colors ${
              isFavorite ? 'fill-[#E32636] text-[#E32636]' : 'text-[#70452F]'
            }`}
          />
        </button>
        {!product.is_available && (
          <div className="absolute inset-0 bg-[#4A2B1B]/65 flex items-center justify-center p-4">
            <span className="text-sm font-semibold text-[#FAF4E9] tracking-wide">
              {t.catalog.unavailable}
            </span>
          </div>
        )}
      </div>

      <div className="p-3 sm:p-5 flex-1 flex flex-col">
        <div className="flex items-center justify-between gap-2 text-[11px] sm:text-xs text-[#70452F] mb-1">
          <span className="truncate font-medium">{catName}</span>
          {activePromo?.discount_percentage ? (
            <span className="inline-flex items-center px-1.5 py-0.5 rounded-[4px] bg-[#563321] text-[#FFF600] font-bold tabular-nums whitespace-nowrap shrink-0">
              -{activePromo.discount_percentage}%
            </span>
          ) : product.is_seasonal ? (
            <span className="text-[#B88A3D] font-semibold whitespace-nowrap shrink-0">
              Saison
            </span>
          ) : null}
        </div>

        <h3 className="font-display text-base sm:text-xl font-semibold text-[#331D12] leading-snug mb-1 sm:mb-1.5 line-clamp-2 sm:line-clamp-1">
          {name}
        </h3>

        <p className="text-xs sm:text-sm text-[#70452F]/85 leading-relaxed line-clamp-2 mb-3 sm:mb-4 flex-1">
          {desc}
        </p>

        <div className="pt-2.5 sm:pt-3 border-t border-[#B88A3D]/25 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 sm:gap-3">
          <div>
            <div className="flex items-baseline flex-wrap gap-x-1.5 gap-y-0.5">
              <span className="text-sm sm:text-base font-bold text-[#331D12] tabular-nums">
                {formatMad(pricePerKg, language)}
              </span>
              <span className="text-[11px] sm:text-xs text-[#70452F]">{t.catalog.perKg}</span>
              {originalPricePerKg > pricePerKg && (
                <span className="text-[11px] sm:text-xs text-[#70452F]/55 line-through tabular-nums">
                  {formatMad(originalPricePerKg, language)}
                </span>
              )}
            </div>
            <p className="text-[11px] sm:text-xs text-[#70452F]/80 tabular-nums">
              {product.selling_mode === 'unit'
                ? language === 'ar'
                  ? product.unit_label_ar
                  : language === 'en'
                  ? product.unit_label_en
                  : product.unit_label_fr
                : `${formatWeight(defaultWeight, language)} · ${formatMad(quickPrice, language)}`}
            </p>
          </div>

          <Button
            variant="primary"
            size="sm"
            disabled={!product.is_available}
            onClick={handleQuickAdd}
            className="w-full sm:w-auto px-2.5 sm:px-3.5 text-xs"
          >
            <Plus className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">{t.catalog.addToCart}</span>
          </Button>
        </div>
      </div>
    </article>
  );
}
