import { ArrowRight, Flame, Heart, PackagePlus } from 'lucide-react';
import { Fragment, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ProductCarouselRow } from '../components/ProductCarouselRow';
import { ProductModal } from '../components/ProductModal';
import { PromoCarousel } from '../components/PromoCarousel';
import { buttonClasses } from '../components/ui/Button';
import { ZelligeDivider } from '../components/ZelligeDecor';
import { useApp } from '../context/AppContext';
import type { Category, Product } from '../types';
import { isPromotionCurrentlyValid } from '../utils/assortmentMath';
import { isSafeImageSrc } from '../utils/security';
import { getLocalizedName, getLocalizedStoreName } from '../utils/whatsapp';

function CarouselRowSkeleton() {
  return (
    <div className="max-w-6xl mx-auto px-3 sm:px-6 space-y-3" aria-hidden="true">
      <div className="flex items-center justify-between">
        <div className="h-6 w-36 rounded bg-[#E7DAC3] animate-pulse" />
        <div className="h-5 w-16 rounded bg-[#E7DAC3] animate-pulse" />
      </div>
      <div className="flex gap-3 sm:gap-4 overflow-hidden">
        {[1, 2, 3, 4, 5].map((n) => (
          <div
            key={n}
            className="w-[43.5%] min-w-[148px] sm:w-[31%] md:w-[24%] lg:w-[22.5%] xl:w-[19%] shrink-0 bg-[#FAF4E9] border border-[#B88A3D]/25 rounded-[10px] overflow-hidden animate-pulse"
          >
            <div className="aspect-[4/3] bg-[#EAE0CD]" />
            <div className="p-3 space-y-2">
              <div className="h-4 w-4/5 rounded bg-[#E7DAC3]" />
              <div className="h-4 w-1/2 rounded bg-[#E7DAC3]" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function HomePage() {
  const {
    language,
    t,
    categories,
    products,
    promotions,
    favoriteProductIds,
    settings,
    isLoadingCatalog,
    hasCatalogLoaded,
  } = useApp();
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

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

  const productMap = useMemo(
    () => new Map(products.map((p) => [p.id, p])),
    [products]
  );

  // 1. Promotional Image Slider data
  const validPromotions = useMemo(
    () =>
      promotions
        .filter(
          (p) =>
            isPromotionCurrentlyValid(p) &&
            Boolean(p.banner_image_url && isSafeImageSrc(p.banner_image_url))
        )
        .sort((a, b) => (a.display_order ?? 0) - (b.display_order ?? 0)),
    [promotions]
  );

  // Active available products belonging to active categories
  const availableProducts = useMemo(
    () =>
      products.filter(
        (p) => p.is_available && Boolean(categoryMap.get(p.category_id)?.is_active)
      ),
    [products, categoryMap]
  );

  // 2. Popular Products (up to 5: admin is_popular first, then is_featured)
  const popularProducts = useMemo(() => {
    const popularFlagged = availableProducts.filter((p) => p.is_popular);
    const featuredFlagged = availableProducts.filter((p) => !p.is_popular && p.is_featured);
    const combined = [...popularFlagged, ...featuredFlagged];
    return (combined.length > 0 ? combined : availableProducts).slice(0, 5);
  }, [availableProducts]);

  // 3. Conditional Favourites (only shown when >= 3 eligible saved products; 3 to 5 displayed)
  const favoriteProducts = useMemo(() => {
    const eligible = favoriteProductIds
      .map((id) => productMap.get(id))
      .filter(
        (p): p is Product =>
          Boolean(p && p.is_available && categoryMap.get(p.category_id)?.is_active)
      );
    return eligible.length >= 3 ? eligible.slice(0, 5) : [];
  }, [favoriteProductIds, productMap, categoryMap]);

  // 4. Top 3 Active Non-Empty Categories (respecting display_order, up to 5 products each)
  const topCategorySections = useMemo(() => {
    const sections: Array<{ category: Category; items: Product[] }> = [];
    for (const category of activeCategories) {
      if (sections.length >= 3) break;
      const items = availableProducts
        .filter((p) => p.category_id === category.id)
        .slice(0, 5);
      if (items.length > 0) {
        sections.push({ category, items });
      }
    }
    return sections;
  }, [activeCategories, availableProducts]);

  const storeName = getLocalizedStoreName(settings.store_name, language);
  const showCatalogSkeletons = isLoadingCatalog && !hasCatalogLoaded && products.length === 0;

  return (
    <div className="space-y-6 sm:space-y-8 pb-8">
      <h1 className="sr-only">
        {storeName} — {t.hero.kicker}
      </h1>

      {/* 1. Promotional Image Slider */}
      <PromoCarousel
        promotions={validPromotions}
        language={language}
        isLoading={isLoadingCatalog}
        hasLoaded={hasCatalogLoaded}
        labels={{
          sliderLabel: t.home.sliderLabel,
          prevSlide: t.home.prevSlide,
          nextSlide: t.home.nextSlide,
          goToSlide: t.home.goToSlide,
          slideOf: t.home.slideOf,
        }}
      />

      {/* Custom Assortment Builder CTA */}
      <div className="max-w-6xl mx-auto px-3 sm:px-6">
        <Link
          to="/assortment"
          className={buttonClasses({
            variant: 'brown',
            size: 'lg',
            fullWidth: true,
            className:
              'h-12 sm:h-13 rounded-[14px] border border-[#B88A3D]/60 shadow-sm text-sm sm:text-base justify-between px-5 sm:px-6',
          })}
        >
          <span className="inline-flex items-center gap-2.5 min-w-0">
            <PackagePlus className="w-5 h-5 text-[#E8C885] shrink-0" aria-hidden="true" />
            <span className="truncate">{t.home.composeAssortmentBtn}</span>
          </span>
          <ArrowRight className="w-4 h-4 text-[#E8C885] rtl:rotate-180 shrink-0" aria-hidden="true" />
        </Link>
      </div>

      {showCatalogSkeletons ? (
        <div className="space-y-7 sm:space-y-9">
          <CarouselRowSkeleton />
          <CarouselRowSkeleton />
        </div>
      ) : (
        <>
          {/* 2. Popular Products (Highlighted Spotlight Band matching reference) */}
          {popularProducts.length > 0 && (
            <ProductCarouselRow
              title={t.home.popularTitle}
              products={popularProducts}
              seeAllTo="/catalog"
              seeAllLabel={t.home.seeAll}
              language={language}
              onSelectProduct={setSelectedProduct}
              icon={<Flame className="w-24 h-24" />}
              variant="spotlight"
              eagerFirstRow
            />
          )}

          {/* 3. Favourites (Conditional: >= 3 saved products, max 5 displayed) */}
          {favoriteProducts.length >= 3 && (
            <>
              <ProductCarouselRow
                title={t.home.favoritesTitle}
                products={favoriteProducts}
                seeAllTo="/favorites"
                seeAllLabel={t.home.seeAll}
                language={language}
                onSelectProduct={setSelectedProduct}
                icon={<Heart className="w-5 h-5 fill-[#E32636] text-[#E32636]" />}
              />
              {topCategorySections.length > 0 && (
                <ZelligeDivider className="max-w-6xl opacity-80" />
              )}
            </>
          )}

          {/* 4. Top 3 Active Product Categories (large banner -> title -> carousel) */}
          {topCategorySections.map(({ category, items }, index) => (
            <Fragment key={category.id}>
              {index > 0 && <ZelligeDivider className="max-w-6xl opacity-80" />}
              <ProductCarouselRow
                title={getLocalizedName(category, language)}
                products={items}
                seeAllTo={`/catalog?category=${encodeURIComponent(category.slug)}`}
                seeAllLabel={t.home.seeAll}
                language={language}
                onSelectProduct={setSelectedProduct}
                showBanner
                bannerSrc={category.image_url}
              />
            </Fragment>
          ))}
        </>
      )}

      <ProductModal
        product={selectedProduct}
        category={selectedProduct ? categoryMap.get(selectedProduct.category_id) : undefined}
        onClose={() => setSelectedProduct(null)}
      />
    </div>
  );
}
