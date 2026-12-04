import { Search } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ProductCard } from '../components/ProductCard';
import { ProductModal } from '../components/ProductModal';
import { ReturnHomeLink } from '../components/ReturnHomeLink';
import { CatalogGridSkeleton } from '../components/Skeletons';
import { ZelligeCorners, ZelligeDivider } from '../components/ZelligeDecor';
import { useApp } from '../context/AppContext';
import type { Product } from '../types';
import { sanitizeSlug } from '../utils/security';
import { getLocalizedName } from '../utils/whatsapp';

export function CatalogPage() {
  const { language, t, categories, products, isLoadingCatalog } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialSlug = sanitizeSlug(searchParams.get('category') || '', '') || 'all';
  const [selectedSlug, setSelectedSlug] = useState<string>(initialSlug);
  const [searchQuery, setSearchQuery] = useState('');
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  useEffect(() => {
    const slug = sanitizeSlug(searchParams.get('category') || '', '') || 'all';
    setSelectedSlug(slug);

    const rawProductSlug = searchParams.get('product') || '';
    const productSlug = rawProductSlug ? sanitizeSlug(rawProductSlug, '') : '';
    if (productSlug) {
      const matched = products.find((p) => p.slug === productSlug) ?? null;
      setSelectedProduct(matched);
    } else {
      setSelectedProduct(null);
    }
  }, [searchParams, products]);

  const activeCategories = useMemo(
    () =>
      categories
        .filter((c) => c.is_active)
        .sort((a, b) => a.display_order - b.display_order),
    [categories]
  );

  const categoryMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c])),
    [categories]
  );

  const handleCategoryChange = (slug: string) => {
    setSelectedSlug(slug);
    const next = new URLSearchParams(searchParams);
    next.delete('product');
    if (slug === 'all') {
      next.delete('category');
    } else {
      next.set('category', slug);
    }
    setSearchParams(next);
  };

  const handleSelectProduct = (product: Product) => {
    setSelectedProduct(product);
    const next = new URLSearchParams(searchParams);
    next.set('product', product.slug);
    setSearchParams(next);
  };

  const handleCloseProduct = () => {
    setSelectedProduct(null);
    if (searchParams.has('product')) {
      const next = new URLSearchParams(searchParams);
      next.delete('product');
      setSearchParams(next, { replace: true });
    }
  };

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const targetCategory =
      selectedSlug === 'all' ? null : activeCategories.find((c) => c.slug === selectedSlug);

    return products.filter((p) => {
      if (onlyAvailable && !p.is_available) return false;
      if (targetCategory && p.category_id !== targetCategory.id) return false;
      if (!q) return true;
      const haystack = [
        p.name_fr,
        p.name_ar,
        p.name_en,
        p.description_fr,
        p.description_ar,
        p.description_en,
        p.ingredients_fr,
        p.ingredients_ar,
        p.ingredients_en,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [products, activeCategories, selectedSlug, searchQuery, onlyAvailable]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="relative overflow-hidden bg-[#FAF4E9]/90 border border-[#B88A3D]/40 rounded-[10px] p-6 sm:p-8 space-y-3">
        <ZelligeCorners variant="ivory" size="sm" />
        <div className="relative z-10 space-y-3">
          <ReturnHomeLink />
          <div className="space-y-2">
            <h1 className="font-display text-4xl font-bold text-[#70452F]">{t.catalog.title}</h1>
            <p className="text-sm text-[#70452F]/85">{t.catalog.subtitle}</p>
          </div>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-[#70452F]/70 absolute top-1/2 -translate-y-1/2 start-3.5" />
            <input
              type="search"
              maxLength={100}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t.catalog.searchPlaceholder}
              className="w-full ps-10 pe-4 py-2.5 rounded-[8px] border border-[#B88A3D]/40 bg-[#FAF4E9] text-sm text-[#331D12] placeholder:text-[#70452F]/55 focus:outline-none focus:border-[#70452F]"
            />
          </div>

          <label className="inline-flex items-center gap-2 text-sm text-[#70452F] font-medium cursor-pointer select-none">
            <input
              type="checkbox"
              checked={onlyAvailable}
              onChange={(e) => setOnlyAvailable(e.target.checked)}
              className="rounded border-[#B88A3D] text-[#70452F] focus:ring-[#B88A3D]"
            />
            <span>{t.catalog.onlyAvailable}</span>
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 p-1.5 bg-[#E7DAC3] border border-[#B88A3D]/30 rounded-[8px] w-fit max-w-full overflow-x-auto">
          <button
            type="button"
            onClick={() => handleCategoryChange('all')}
            className={`px-3.5 py-1.5 rounded-[6px] text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              selectedSlug === 'all'
                ? 'bg-[#70452F] text-[#FAF4E9] shadow-xs'
                : 'text-[#70452F] hover:text-[#331D12]'
            }`}
          >
            {t.catalog.allCategories}
          </button>
          {activeCategories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => handleCategoryChange(cat.slug)}
              className={`px-3.5 py-1.5 rounded-[6px] text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                selectedSlug === cat.slug
                  ? 'bg-[#70452F] text-[#FAF4E9] shadow-xs'
                  : 'text-[#70452F] hover:text-[#331D12]'
              }`}
            >
              {getLocalizedName(cat, language)}
            </button>
          ))}
        </div>
      </div>

      <ZelligeDivider className="!px-0" />

      {/* Product Grid (2 cards per row) */}
      {isLoadingCatalog && products.length === 0 ? (
        <CatalogGridSkeleton count={6} />
      ) : filteredProducts.length === 0 ? (
        <div className="py-16 text-center bg-[#FAF4E9] border border-[#B88A3D]/30 rounded-[10px]">
          <p className="text-sm text-[#70452F]">{t.catalog.noResults}</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:gap-6">
          {filteredProducts.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              category={categoryMap.get(product.category_id)}
              onSelect={handleSelectProduct}
            />
          ))}
        </div>
      )}

      <ProductModal
        product={selectedProduct}
        category={selectedProduct ? categoryMap.get(selectedProduct.category_id) : undefined}
        onClose={handleCloseProduct}
      />
    </div>
  );
}
