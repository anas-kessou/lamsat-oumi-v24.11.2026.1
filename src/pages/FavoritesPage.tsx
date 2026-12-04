import { Bookmark, Heart, ShoppingBag, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { ProductCard } from '../components/ProductCard';
import { ProductModal } from '../components/ProductModal';
import { ReturnHomeLink } from '../components/ReturnHomeLink';
import { Button, buttonClasses } from '../components/ui/Button';
import { WhatsappIcon } from '../components/WhatsappIcon';
import { ZelligeCorners, ZelligeDivider } from '../components/ZelligeDecor';
import { useApp } from '../context/AppContext';
import type { OccasionTag, Product } from '../types';
import { formatMad, formatWeight } from '../utils/assortmentMath';
import {
  buildWhatsappOrderMessage,
  buildWhatsappUrl,
  getLocalizedName,
} from '../utils/whatsapp';

const OCCASIONS: OccasionTag[] = ['Family', 'Ramadan', 'Office', 'Wedding', 'Party', 'Personal'];

export function FavoritesPage() {
  const {
    language,
    t,
    favorites,
    favoriteProductIds,
    products,
    categories,
    settings,
    replaceCartWithItems,
    setIsCartOpen,
    deleteFavoriteOrder,
    showToast,
  } = useApp();

  const [filterOccasion, setFilterOccasion] = useState<'all' | OccasionTag>('all');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  const productMap = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);
  const categoryMap = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);

  const favoriteProducts = useMemo(
    () =>
      favoriteProductIds
        .map((id) => productMap.get(id))
        .filter((p): p is Product => {
          if (!p || !p.is_available) return false;
          const cat = categoryMap.get(p.category_id);
          return Boolean(cat?.is_active);
        }),
    [favoriteProductIds, productMap, categoryMap]
  );

  const filteredFavorites = useMemo(
    () =>
      filterOccasion === 'all'
        ? favorites
        : favorites.filter((f) => f.occasion === filterOccasion),
    [favorites, filterOccasion]
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="relative overflow-hidden bg-[#FAF4E9]/90 border border-[#B88A3D]/40 rounded-[10px] p-6 sm:p-8 space-y-3">
        <ZelligeCorners variant="ivory" size="sm" />
        <div className="relative z-10 space-y-3">
          <ReturnHomeLink />
          <div className="space-y-2">
            <h1 className="font-display text-4xl font-bold text-[#70452F]">{t.favorites.title}</h1>
            <p className="text-sm text-[#70452F]/85">{t.favorites.subtitle}</p>
          </div>
        </div>
      </div>

      <ZelligeDivider className="!px-0" />

      {favoriteProducts.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center gap-2 border-b border-[#B88A3D]/30 pb-3">
            <Heart className="w-5 h-5 fill-[#E32636] text-[#E32636]" />
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#70452F]">
              {t.favorites.productsTitle}
            </h2>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
            {favoriteProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                category={categoryMap.get(product.category_id)}
                onSelect={setSelectedProduct}
              />
            ))}
          </div>
        </section>
      )}

      <section className="space-y-4">
        <div className="border-b border-[#B88A3D]/30 pb-3">
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#70452F]">
            {t.favorites.ordersTitle}
          </h2>
        </div>

        {/* Occasion filter tabs */}
      <div className="flex flex-wrap items-center gap-1.5 p-1.5 bg-[#E7DAC3] border border-[#B88A3D]/30 rounded-[8px] w-fit max-w-full">
        <button
          type="button"
          onClick={() => setFilterOccasion('all')}
          className={`px-3.5 py-1.5 rounded-[6px] text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
            filterOccasion === 'all'
              ? 'bg-[#70452F] text-[#FAF4E9] shadow-xs'
              : 'text-[#70452F] hover:text-[#331D12]'
          }`}
        >
          {t.favorites.allOccasions}
        </button>
        {OCCASIONS.map((occ) => (
          <button
            key={occ}
            type="button"
            onClick={() => setFilterOccasion(occ)}
            className={`px-3.5 py-1.5 rounded-[6px] text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              filterOccasion === occ
                ? 'bg-[#70452F] text-[#FAF4E9] shadow-xs'
                : 'text-[#70452F] hover:text-[#331D12]'
            }`}
          >
            {t.favorites.occasions[occ]}
          </button>
        ))}
      </div>

      {filteredFavorites.length === 0 ? (
        <div className="py-16 text-center bg-[#FAF4E9] border border-[#B88A3D]/30 rounded-[10px] space-y-3">
          <Bookmark className="w-8 h-8 text-[#B88A3D] mx-auto opacity-80" />
          <p className="text-sm text-[#70452F]">{t.favorites.empty}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredFavorites.map((fav) => {
            const whatsappUrl = buildWhatsappUrl(
              settings.whatsapp_number,
              buildWhatsappOrderMessage({
                items: fav.items,
                products,
                categories,
                settings,
                language,
              })
            );

            return (
              <article
                key={fav.id}
                className="bg-[#FAF4E9] border border-[#B88A3D]/35 rounded-[10px] p-6 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-xs text-[#70452F] font-semibold mb-1">
                        {t.favorites.occasions[fav.occasion]} ·{' '}
                        {new Date(fav.createdAt).toLocaleDateString()}
                      </div>
                      <h2 className="font-display text-2xl font-bold text-[#331D12]">
                        {fav.name}
                      </h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => deleteFavoriteOrder(fav.id)}
                      aria-label={t.favorites.delete}
                      className="text-[#70452F]/70 hover:text-[#E32636] p-1 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <ul className="space-y-1.5 text-xs text-[#70452F] pt-2 border-t border-[#B88A3D]/25">
                    {fav.items.map((item) => {
                      if (item.type === 'individual') {
                        const prod = productMap.get(item.productId);
                        return (
                          <li key={item.id} className="flex justify-between">
                            <span>
                              {item.quantity} ×{' '}
                              {prod ? getLocalizedName(prod, language) : 'Produit'} (
                              {formatWeight(item.weightGrams, language)})
                            </span>
                            <span className="tabular-nums font-semibold text-[#331D12]">
                              {formatMad(item.unitPriceMad * item.quantity, language)}
                            </span>
                          </li>
                        );
                      }
                      return (
                        <li key={item.id} className="flex justify-between">
                          <span>
                            {item.assortment.title} (
                            {formatWeight(item.assortment.totalWeightGrams, language)})
                          </span>
                          <span className="tabular-nums font-semibold text-[#331D12]">
                            {formatMad(item.unitPriceMad * item.quantity, language)}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                </div>

                <div className="pt-4 border-t border-[#B88A3D]/25 space-y-3">
                  <div className="flex items-baseline justify-between">
                    <span className="text-xs text-[#70452F]">{t.cart.totalLabel}</span>
                    <span className="font-display text-xl font-bold text-[#331D12] tabular-nums">
                      {formatMad(fav.totalMad, language)}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        replaceCartWithItems(fav.items);
                        setIsCartOpen(true);
                        showToast(t.cart.addedToast);
                      }}
                    >
                      <ShoppingBag className="w-3.5 h-3.5" />
                      <span>{t.favorites.loadToCart}</span>
                    </Button>
                    {whatsappUrl && (
                      <a
                        href={whatsappUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={buttonClasses({ variant: 'primary', size: 'sm' })}
                      >
                        <WhatsappIcon className="w-3.5 h-3.5 text-white" />
                        <span>WhatsApp</span>
                      </a>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
      </section>

      <ProductModal
        product={selectedProduct}
        category={selectedProduct ? categoryMap.get(selectedProduct.category_id) : undefined}
        onClose={() => setSelectedProduct(null)}
      />
    </div>
  );
}
