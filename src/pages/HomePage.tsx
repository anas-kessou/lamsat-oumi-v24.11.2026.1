import { ArrowRight, ChevronLeft, ChevronRight, Eye, Scale, Sparkles } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ProductCard } from '../components/ProductCard';
import { ProductModal } from '../components/ProductModal';
import { PromotionModal } from '../components/PromotionModal';
import { SafeImage } from '../components/SafeImage';
import { SocialLinks } from '../components/SocialLinks';
import { buttonClasses, Button } from '../components/ui/Button';
import { WhatsappIcon } from '../components/WhatsappIcon';
import { ZelligeCorners, ZelligeDivider, ZelligePatternBg } from '../components/ZelligeDecor';
import { useApp } from '../context/AppContext';
import type { Product, Promotion } from '../types';
import { isPromotionCurrentlyValid } from '../utils/assortmentMath';
import {
  buildGeneralContactMessage,
  buildWhatsappUrl,
  getLocalizedDescription,
  getLocalizedName,
} from '../utils/whatsapp';

export function HomePage() {
  const { language, t, categories, products, promotions, settings } = useApp();
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [selectedPromotion, setSelectedPromotion] = useState<Promotion | null>(null);
  const [activePromoIndex, setActivePromoIndex] = useState(0);
  const [isPromoPaused, setIsPromoPaused] = useState(false);
  const touchStartX = useRef<number | null>(null);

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

  const validPromotions = useMemo(
    () => promotions.filter((p) => isPromotionCurrentlyValid(p)),
    [promotions]
  );

  useEffect(() => {
    if (activePromoIndex >= validPromotions.length) {
      setActivePromoIndex(0);
    }
  }, [activePromoIndex, validPromotions.length]);

  useEffect(() => {
    if (validPromotions.length <= 1 || isPromoPaused || selectedPromotion || selectedProduct) {
      return;
    }
    const timer = window.setInterval(() => {
      setActivePromoIndex((prev) => (prev + 1) % validPromotions.length);
    }, 4500);
    return () => window.clearInterval(timer);
  }, [validPromotions.length, isPromoPaused, selectedPromotion, selectedProduct]);

  const featuredProducts = useMemo(() => {
    const picked = products.filter((p) => p.is_available && (p.is_featured || p.is_popular));
    return (picked.length > 0 ? picked : products.filter((p) => p.is_available)).slice(0, 6);
  }, [products]);

  const whatsappContactUrl = buildWhatsappUrl(
    settings.whatsapp_number,
    buildGeneralContactMessage(settings, language)
  );

  const handlePrevPromo = () => {
    if (validPromotions.length <= 1) return;
    setActivePromoIndex((prev) => (prev - 1 + validPromotions.length) % validPromotions.length);
  };

  const handleNextPromo = () => {
    if (validPromotions.length <= 1) return;
    setActivePromoIndex((prev) => (prev + 1) % validPromotions.length);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null || validPromotions.length <= 1) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
    const delta = touchStartX.current - endX;
    touchStartX.current = null;
    if (Math.abs(delta) < 40) return;
    const isRtl = language === 'ar';
    if (delta > 0) {
      if (isRtl) handlePrevPromo();
      else handleNextPromo();
    } else {
      if (isRtl) handleNextPromo();
      else handlePrevPromo();
    }
  };

  const trackOffsetPercent =
    language === 'ar' ? activePromoIndex * 100 : -(activePromoIndex * 100);

  return (
    <div className="space-y-16 sm:space-y-20 pb-8">
      {/* 1. Storefront Hero */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-5 sm:pt-8 space-y-4">
        {/* Flowing Brand Strip: Logo + Artisanal Moroccan Pastries & Savory Catering */}
        <div className="relative overflow-hidden flow-bg-motion border border-[#B88A3D]/50 rounded-[10px] px-4 py-3 sm:px-6 sm:py-3.5 flex items-center justify-center sm:justify-start gap-3 shadow-xs">
          <ZelligeCorners variant="ivory" size="sm" />
          <SafeImage
            src={settings.logo_url}
            alt={language === 'ar' ? 'لمسة أمي' : settings.store_name}
            eager
            width={56}
            height={56}
            className="relative z-10 w-12 h-12 sm:w-14 sm:h-14 rounded-full object-cover border border-[#B88A3D] shadow-xs shrink-0"
          />
          <span className="relative z-10 text-xs sm:text-sm font-semibold tracking-wider uppercase text-[#70452F]">
            {t.hero.kicker}
          </span>
        </div>

        {/* Hero Card with Zooming In-and-Out Picture Background & Distinctive Moroccan Zellige Filigree */}
        <div className="relative rounded-[10px] overflow-hidden border border-[#B88A3D]/55 shadow-md min-h-[380px] sm:min-h-[440px] lg:min-h-[480px] flex items-center bg-[#331D12]">
          <SafeImage
            src="/src/assets/images/hero_moroccan_pastries_1795446466089.jpg"
            alt={language === 'ar' ? 'لمسة أمي' : settings.store_name}
            eager
            fetchPriority="high"
            width={1200}
            height={800}
            className="absolute inset-0 w-full h-full object-cover hero-zoom-motion"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#24130A]/90 via-[#381F12]/72 to-[#4A2B1B]/58"
          />
          <ZelligePatternBg variant="hero" />
          <ZelligeCorners variant="hero" size="lg" />

          <div className="relative z-10 w-full px-5 py-10 sm:px-10 sm:py-14 lg:px-14 max-w-3xl space-y-5 sm:space-y-6">
            <h1 className="font-display text-3xl sm:text-5xl lg:text-[3.4rem] font-bold text-[#FAF4E9] leading-[1.12] text-balance drop-shadow-xs">
              {t.hero.title}
            </h1>

            <p className="text-sm sm:text-base text-[#F3E9D8] leading-relaxed max-w-xl">
              {t.hero.subtitle}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                to="/assortment"
                className={buttonClasses({ variant: 'primary', size: 'lg' })}
              >
                <Scale className="w-4 h-4" />
                <span>{t.hero.primaryCta}</span>
              </Link>
              <Link
                to="/catalog"
                className="inline-flex items-center justify-center gap-2 font-semibold rounded-[8px] transition-all duration-150 h-11 px-6 text-sm whitespace-nowrap border border-[#E8C885]/80 bg-[#FAF4E9]/15 text-[#FAF4E9] hover:bg-[#FAF4E9]/25 backdrop-blur-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B88A3D]"
              >
                <span>{t.hero.secondaryCta}</span>
                <ArrowRight className="w-4 h-4 rtl:rotate-180" />
              </Link>
            </div>

            {/* Mobile: 2 centered lines ("trust1 · trust2" on line 1, "trust3" on line 2); Desktop: inline */}
            <div className="pt-4 border-t border-[#E8C885]/35 flex flex-col items-center text-center gap-1.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-start sm:text-start sm:gap-x-4 sm:gap-y-2 text-[clamp(10px,2.85vw,12px)] sm:text-xs font-medium text-[#F3E9D8]">
              <div className="flex items-center justify-center gap-1.5 sm:gap-4 whitespace-nowrap">
                <span>{t.hero.trust1}</span>
                <span aria-hidden="true" className="text-[#E8C885]">·</span>
                <span>{t.hero.trust2}</span>
              </div>
              <span aria-hidden="true" className="hidden sm:inline text-[#E8C885]">·</span>
              <div className="text-center sm:text-start whitespace-nowrap">
                <span>{t.hero.trust3}</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Separated Contrasting Auto-Sliding Offers & Promotions */}
      {validPromotions.length > 0 && (
        <section
          aria-label={t.home.offersTitle}
          onMouseEnter={() => setIsPromoPaused(true)}
          onMouseLeave={() => setIsPromoPaused(false)}
          className="relative overflow-hidden bg-[#673D28] text-[#FAF4E9] border-y border-[#B88A3D]/60 py-10 sm:py-12"
        >
          <ZelligePatternBg variant="dark" />
          <ZelligeCorners variant="dark" size="lg" />
          <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#E8C885]">
                  <Sparkles className="w-4 h-4" />
                  <span>{t.home.promoKicker}</span>
                </div>
                <h2 className="font-display text-3xl font-bold text-[#FAF4E9] mt-1">
                  {t.home.offersTitle}
                </h2>
                <p className="text-sm text-[#E5D5BE] mt-1">{t.home.offersSubtitle}</p>
              </div>

              {validPromotions.length > 1 && (
                <div className="flex items-center gap-2 self-end sm:self-auto">
                  <button
                    type="button"
                    onClick={handlePrevPromo}
                    aria-label="Previous offer"
                    className="h-9 w-9 inline-flex items-center justify-center rounded-[8px] border border-[#B88A3D]/60 bg-[#563321] text-[#FAF4E9] hover:bg-[#B88A3D] hover:text-white transition-colors cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4 rtl:rotate-180" />
                  </button>
                  <button
                    type="button"
                    onClick={handleNextPromo}
                    aria-label="Next offer"
                    className="h-9 w-9 inline-flex items-center justify-center rounded-[8px] border border-[#B88A3D]/60 bg-[#563321] text-[#FAF4E9] hover:bg-[#B88A3D] hover:text-white transition-colors cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4 rtl:rotate-180" />
                  </button>
                </div>
              )}
            </div>

            <div
              className="overflow-hidden rounded-[10px]"
              onTouchStart={handleTouchStart}
              onTouchEnd={handleTouchEnd}
            >
              <div
                className="flex transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
                style={{ transform: `translateX(${trackOffsetPercent}%)` }}
              >
                {validPromotions.map((promo) => {
                  const title =
                    language === 'ar'
                      ? promo.title_ar || promo.title_fr
                      : language === 'en'
                      ? promo.title_en || promo.title_fr
                      : promo.title_fr;
                  const subtitle =
                    language === 'ar'
                      ? promo.subtitle_ar || promo.subtitle_fr
                      : language === 'en'
                      ? promo.subtitle_en || promo.subtitle_fr
                      : promo.subtitle_fr;

                  return (
                    <div key={promo.id} className="w-full shrink-0 p-[3px]">
                      <div className="offer-card-animated shadow-md">
                        <div className="relative z-[2] flow-bg-motion text-[#331D12] rounded-[10px] overflow-hidden grid grid-cols-1 md:grid-cols-12 items-stretch">
                        <div className="relative overflow-hidden md:col-span-7 p-6 sm:p-8 flex flex-col justify-center">
                          <ZelligePatternBg variant="ivory" className="!opacity-[0.17]" />
                          <ZelligeCorners variant="ivory" size="md" />

                          <div className="relative z-10 space-y-4">
                            <div className="flex flex-wrap items-center justify-between gap-3">
                              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#8B6220]">
                                <Sparkles className="w-4 h-4" />
                                <span>{t.home.promoKicker}</span>
                              </div>

                              {promo.discount_percentage && (
                                <div className="discount-ticket-animated inline-flex items-center gap-3 px-4 py-2">
                                  <span className="text-xs sm:text-sm font-black uppercase tracking-wider text-[#B91C2C]">
                                    {language === 'ar' ? 'تخفيض' : 'REMISE'}
                                  </span>
                                  <span className="h-5 w-px bg-[#B88A3D]/60" aria-hidden="true" />
                                  <span className="text-2xl sm:text-3xl font-black text-[#B91C2C] tabular-nums leading-none">
                                    -{promo.discount_percentage}%
                                  </span>
                                </div>
                              )}
                            </div>

                            <h3 className="font-display text-2xl sm:text-3xl font-bold text-[#331D12] text-balance">
                              {title}
                            </h3>
                            <p className="text-sm text-[#70452F] leading-relaxed">{subtitle}</p>
                            <div className="pt-1">
                              <Button
                                variant="primary"
                                size="md"
                                onClick={() => setSelectedPromotion(promo)}
                                className="cta-zoom-motion shadow-sm"
                              >
                                <Eye className="w-4 h-4" />
                                <span>{t.home.promoDetailsBtn}</span>
                              </Button>
                            </div>
                          </div>
                        </div>
                        <div className="relative md:col-span-5 h-52 sm:h-60 md:h-auto md:min-h-[250px] bg-[#EAE0CD] md:border-s md:border-[#B88A3D]/45">
                          <SafeImage
                            src={promo.banner_image_url}
                            alt={title}
                            className="w-full h-full object-cover"
                          />
                          {promo.discount_percentage && (
                            <div className="discount-ticket-animated !absolute top-3 end-3 px-3.5 py-2 text-center">
                              <div className="text-[10px] font-black uppercase tracking-wider text-[#B91C2C] leading-none">
                                {language === 'ar' ? 'تخفيض' : 'REMISE'}
                              </div>
                              <div className="text-2xl font-black text-[#B91C2C] tabular-nums leading-tight mt-0.5">
                                -{promo.discount_percentage}%
                              </div>
                            </div>
                          )}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {validPromotions.length > 1 && (
              <div className="flex items-center justify-center gap-2 pt-1">
                {validPromotions.map((promo, idx) => (
                  <button
                    key={promo.id}
                    type="button"
                    onClick={() => setActivePromoIndex(idx)}
                    aria-label={`Offer ${idx + 1}`}
                    className={`h-2 rounded-[4px] transition-all duration-200 cursor-pointer ${
                      idx === activePromoIndex
                        ? 'w-7 bg-[#E8C885]'
                        : 'w-2.5 bg-[#FAF4E9]/35 hover:bg-[#FAF4E9]/65'
                    }`}
                  />
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* 3. Dynamic Collections (2 cards per row) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#B88A3D]/30 pb-4">
          <div>
            <h2 className="font-display text-3xl font-bold text-[#70452F]">
              {t.home.categoriesTitle}
            </h2>
            <p className="text-sm text-[#70452F]/85 mt-1">{t.home.categoriesSubtitle}</p>
          </div>
          <Link
            to="/catalog"
            className="text-sm font-semibold text-[#B88A3D] hover:text-[#70452F] hover:underline whitespace-nowrap"
          >
            {t.home.viewAll}
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:gap-6">
          {activeCategories.map((cat) => {
            const catName = getLocalizedName(cat, language);
            const catDesc = getLocalizedDescription(cat, language);
            return (
              <Link
                key={cat.id}
                to={`/catalog?category=${encodeURIComponent(cat.slug)}`}
                className="group bg-[#FAF4E9] border border-[#B88A3D]/30 rounded-[10px] overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-0.5 hover:border-[#B88A3D] hover:shadow-sm"
              >
                <div className="aspect-[16/10] bg-[#EAE0CD] overflow-hidden">
                  <SafeImage
                    src={cat.image_url}
                    alt={catName}
                    fallbackLabel={catName}
                    width={480}
                    height={300}
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                </div>
                <div className="p-3 sm:p-5 space-y-1">
                  <h3 className="font-display text-base sm:text-xl font-semibold text-[#331D12] leading-snug">
                    {catName}
                  </h3>
                  <p className="text-[11px] sm:text-xs text-[#70452F]/85 line-clamp-2 leading-relaxed">
                    {catDesc}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      <ZelligeDivider />

      {/* 4. Signature House Creations (2 cards per row, no duplicate "View full catalog") */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
        <div className="border-b border-[#B88A3D]/30 pb-4">
          <h2 className="font-display text-3xl font-bold text-[#70452F]">
            {t.home.featuredTitle}
          </h2>
          <p className="text-sm text-[#70452F]/85 mt-1">{t.home.featuredSubtitle}</p>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:gap-6">
          {featuredProducts.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              category={categoryMap.get(product.category_id)}
              onSelect={setSelectedProduct}
            />
          ))}
        </div>
      </section>

      <ZelligeDivider />

      {/* 5. Craftsmanship, Direct WhatsApp & Official Brand Social Media */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="relative overflow-hidden bg-[#FAF4E9] border border-[#B88A3D]/45 rounded-[10px] p-8 sm:p-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <ZelligeCorners variant="ivory" size="md" />
          <div className="relative z-10 lg:col-span-7 space-y-4">
            <h2 className="font-display text-3xl font-bold text-[#70452F] text-balance">
              {t.home.craftTitle}
            </h2>
            <p className="text-sm sm:text-base text-[#70452F] leading-relaxed max-w-2xl">
              {t.home.craftBody}
            </p>
            {whatsappContactUrl && (
              <div className="pt-2">
                <a
                  href={whatsappContactUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={buttonClasses({ variant: 'whatsapp', size: 'lg' })}
                >
                  <WhatsappIcon className="w-4 h-4 text-white" />
                  <span>{t.home.craftCta}</span>
                </a>
              </div>
            )}
          </div>

          <div className="relative z-10 lg:col-span-5 lg:border-s lg:border-[#B88A3D]/30 lg:ps-8 space-y-4">
            <h3 className="font-display text-2xl font-bold text-[#70452F]">
              {t.home.socialTitle}
            </h3>
            <p className="text-sm text-[#70452F]/85">{t.home.socialSubtitle}</p>
            <SocialLinks showLabels includeWhatsapp />
          </div>
        </div>
      </section>

      <PromotionModal
        promotion={selectedPromotion}
        onClose={() => setSelectedPromotion(null)}
        onSelectProduct={(product) => {
          setSelectedPromotion(null);
          setSelectedProduct(product);
        }}
      />

      <ProductModal
        product={selectedProduct}
        category={selectedProduct ? categoryMap.get(selectedProduct.category_id) : undefined}
        onClose={() => setSelectedProduct(null)}
      />
    </div>
  );
}
