import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { useRef } from 'react';
import { Link } from 'react-router-dom';
import type { Language, Product } from '../types';
import { CompactProductCard } from './CompactProductCard';
import { SafeImage } from './SafeImage';

interface ProductCarouselRowProps {
  title: string;
  subtitle?: string;
  products: Product[];
  seeAllTo: string;
  seeAllLabel: string;
  language: Language;
  onSelectProduct: (product: Product) => void;
  bannerSrc?: string | null;
  showBanner?: boolean;
  icon?: React.ReactNode;
  eagerFirstRow?: boolean;
  variant?: 'default' | 'spotlight';
}

export function ProductCarouselRow({
  title,
  subtitle,
  products,
  seeAllTo,
  seeAllLabel,
  language,
  onSelectProduct,
  bannerSrc,
  showBanner = false,
  icon,
  eagerFirstRow = false,
  variant = 'default',
}: ProductCarouselRowProps) {
  const trackRef = useRef<HTMLDivElement | null>(null);

  if (products.length === 0) return null;

  const isRtl = language === 'ar';
  const isSpotlight = variant === 'spotlight';

  const scrollTrack = (direction: -1 | 1) => {
    const track = trackRef.current;
    if (!track) return;
    const step = Math.max(240, Math.round(track.clientWidth * 0.72));
    const delta = isRtl ? -direction * step : direction * step;
    track.scrollBy({ left: delta, behavior: 'smooth' });
  };

  const innerContent = (
    <div className="max-w-6xl mx-auto px-3 sm:px-6 space-y-3.5 relative z-10">
      {/* Optional Full-Width Landscape Category Banner Above Title */}
      {showBanner && (
        <div className="w-full aspect-[16/9] rounded-[18px] bg-[#FAF4E9] border border-[#B88A3D]/25 shadow-sm overflow-hidden flex items-center justify-center">
          <SafeImage
            src={bannerSrc}
            alt={title}
            hideFallbackText
            width={1280}
            height={720}
            className="w-full h-full object-contain select-none"
          />
        </div>
      )}

      {/* Section Header */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          {!showBanner && !isSpotlight && icon ? (
            <span className="shrink-0">{icon}</span>
          ) : null}

          <div className="min-w-0">
            <h2
              className={
                isSpotlight
                  ? 'font-display text-2xl sm:text-3xl font-extrabold text-[#70452F] tracking-tight leading-none'
                  : 'font-display text-xl sm:text-2xl font-bold text-[#331D12] tracking-tight truncate'
              }
            >
              {title}
            </h2>
            {isSpotlight && (
              subtitle ? (
                <p className="mt-1 text-xs sm:text-sm font-bold text-[#331D12] inline-block border-b-2 border-[#B88A3D]/80 pb-0.5">
                  {subtitle}
                </p>
              ) : (
                <span
                  aria-hidden="true"
                  className="mt-1.5 block w-12 h-0.5 rounded-full bg-[#B88A3D]"
                />
              )
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {products.length > 2 && (
            <div className="hidden md:inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() => scrollTrack(-1)}
                aria-label={`${title} — previous`}
                className="w-8 h-8 rounded-full border border-[#B88A3D]/40 bg-[#FAF4E9] hover:bg-white text-[#70452F] inline-flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B88A3D]"
              >
                <ChevronLeft className="w-4 h-4 rtl:rotate-180" />
              </button>
              <button
                type="button"
                onClick={() => scrollTrack(1)}
                aria-label={`${title} — next`}
                className="w-8 h-8 rounded-full border border-[#B88A3D]/40 bg-[#FAF4E9] hover:bg-white text-[#70452F] inline-flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B88A3D]"
              >
                <ChevronRight className="w-4 h-4 rtl:rotate-180" />
              </button>
            </div>
          )}

          {isSpotlight ? (
            <Link
              to={seeAllTo}
              aria-label={seeAllLabel}
              title={seeAllLabel}
              className="w-10 h-10 rounded-full bg-[#FAF4E9] hover:bg-white border border-[#B88A3D]/40 shadow-sm text-[#331D12] inline-flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B88A3D]"
            >
              <ArrowRight className="w-4 h-4 rtl:rotate-180" />
            </Link>
          ) : (
            <Link
              to={seeAllTo}
              className="inline-flex items-center gap-1 px-2 py-1.5 rounded-[8px] text-xs sm:text-sm font-bold text-[#B88A3D] hover:text-[#70452F] transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B88A3D]"
            >
              <span>{seeAllLabel}</span>
              <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
            </Link>
          )}
        </div>
      </div>

      {/* Horizontal Carousel Track (2 cards + peeking 3rd on mobile, ~3 tablet, 4–5 desktop) */}
      <div
        ref={trackRef}
        className="flex gap-3 sm:gap-4 overflow-x-auto snap-x snap-mandatory overscroll-x-contain no-scrollbar touch-manipulation scroll-smooth pb-1"
      >
        {products.map((product, index) => (
          <div
            key={product.id}
            className="w-[44.5%] min-w-[152px] sm:w-[31%] md:w-[23.5%] lg:w-[22.5%] xl:w-[19%] shrink-0 snap-start"
          >
            <CompactProductCard
              product={product}
              onSelect={onSelectProduct}
              eager={eagerFirstRow && index < 2}
            />
          </div>
        ))}
      </div>
    </div>
  );

  if (isSpotlight) {
    return (
      <section
        aria-label={title}
        className="relative overflow-hidden bg-gradient-to-b from-[#EDE0CA] via-[#EFE3CF] to-[#F3E9D8] border-y border-[#B88A3D]/25 py-5 sm:py-7"
      >
        {/* Subtle decorative background accents matching the spotlight band rhythm */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-6 end-8 text-[#B88A3D]/[0.07] rotate-12 select-none"
        >
          {icon}
        </div>
        {innerContent}
      </section>
    );
  }

  return <section aria-label={title}>{innerContent}</section>;
}
