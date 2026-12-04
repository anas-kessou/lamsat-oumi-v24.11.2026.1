import { Heart } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { Product } from '../types';
import {
  formatMad,
  getEffectivePricePerKg,
  getEffectiveUnitPrice,
} from '../utils/assortmentMath';
import { getLocalizedName } from '../utils/whatsapp';
import { SafeImage } from './SafeImage';

interface CompactProductCardProps {
  product: Product;
  onSelect: (product: Product) => void;
  eager?: boolean;
}

export function CompactProductCard({
  product,
  onSelect,
  eager = false,
}: CompactProductCardProps) {
  const { language, promotions, isProductFavorite, toggleFavoriteProduct, t } = useApp();
  const name = getLocalizedName(product, language);
  const isFavorite = isProductFavorite(product.id);

  const { pricePerKg, originalPricePerKg, activePromo } = getEffectivePricePerKg(
    product,
    promotions
  );
  const { unitPrice, originalUnitPrice } = getEffectiveUnitPrice(product, promotions);

  const isUnitMode = product.selling_mode === 'unit';
  const currentPrice = isUnitMode ? unitPrice : pricePerKg;
  const originalPrice = isUnitMode ? originalUnitPrice : originalPricePerKg;
  const hasDiscount = originalPrice > currentPrice;

  const discountPct =
    activePromo?.discount_percentage && activePromo.discount_percentage > 0
      ? Math.round(activePromo.discount_percentage)
      : hasDiscount && originalPrice > 0
      ? Math.round(((originalPrice - currentPrice) / originalPrice) * 100)
      : 0;

  const unitLabel = isUnitMode
    ? language === 'ar'
      ? product.unit_label_ar
      : language === 'en'
      ? product.unit_label_en
      : product.unit_label_fr
    : t.catalog.perKg;

  return (
    <article className="group relative flex flex-col">
      {/* Rounded Food Photo Container (Screenshot-style clean frame) */}
      <div className="relative aspect-[4/3] rounded-[16px] bg-[#FAF4E9] border border-[#B88A3D]/30 group-hover:border-[#B88A3D] shadow-xs group-hover:shadow-sm overflow-hidden transition-all duration-200">
        <button
          type="button"
          onClick={() => onSelect(product)}
          aria-label={name}
          className="block w-full h-full cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#B88A3D]"
        >
          <SafeImage
            src={product.image_url}
            alt={name}
            fallbackLabel={name}
            eager={eager}
            width={320}
            height={240}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
          />
        </button>

        {!product.is_available && (
          <div className="pointer-events-none absolute inset-0 bg-[#4A2B1B]/65 flex items-center justify-center p-2 text-center">
            <span className="text-xs font-semibold text-[#FAF4E9]">
              {t.catalog.unavailable}
            </span>
          </div>
        )}

        <button
          type="button"
          onClick={() => toggleFavoriteProduct(product.id)}
          aria-pressed={isFavorite}
          aria-label={isFavorite ? t.catalog.removeFromFavorites : t.catalog.addToFavorites}
          className="absolute top-2 end-2 z-10 w-9 h-9 rounded-full bg-[#FAF4E9]/92 hover:bg-white border border-[#B88A3D]/40 shadow-xs flex items-center justify-center transition-colors cursor-pointer touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B88A3D]"
        >
          <Heart
            className={`w-4 h-4 transition-colors ${
              isFavorite ? 'fill-[#E32636] text-[#E32636]' : 'text-[#70452F]'
            }`}
          />
        </button>
      </div>

      {/* Discount Badge + Title + Price Below Image (Screenshot layout) */}
      <button
        type="button"
        onClick={() => onSelect(product)}
        className="pt-2 px-0.5 flex-1 flex flex-col justify-between gap-1 text-start cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B88A3D] rounded-[8px]"
      >
        <div className="space-y-1">
          {discountPct > 0 && (
            <span className="inline-flex items-center px-2 py-0.5 rounded-[6px] bg-[#E32636] text-white text-[11px] font-bold tabular-nums leading-tight">
              -{discountPct}%
            </span>
          )}

          <h3 className="text-[13px] sm:text-sm font-bold text-[#331D12] leading-snug line-clamp-2">
            {name}
          </h3>
        </div>

        <div className="flex items-baseline flex-wrap gap-x-1.5 gap-y-0.5 tabular-nums pt-0.5">
          <span
            className={`text-[15px] sm:text-base font-extrabold ${
              hasDiscount ? 'text-[#E32636]' : 'text-[#70452F]'
            }`}
          >
            {formatMad(currentPrice, language)}
          </span>
          <span className="text-[11px] font-medium text-[#70452F]/80">{unitLabel}</span>
          {hasDiscount && (
            <span className="text-[11px] text-[#70452F]/55 line-through">
              {formatMad(originalPrice, language)}
            </span>
          )}
        </div>
      </button>
    </article>
  );
}
