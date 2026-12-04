import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { useRef } from 'react';
import { Link } from 'react-router-dom';
import type { Language, Product } from '../types';
import { CompactProductCard } from './CompactProductCard';
import { SafeImage } from './SafeImage';

interface ProductCarouselRowProps {
  title: string;
  products: Product[];
  seeAllTo: string;
  seeAllLabel: string;
  language: Language;
  onSelectProduct: (product: Product) => void;
  avatarSrc?: string;
  icon?: React.ReactNode;
  eagerFirstRow?: boolean;
}

export function ProductCarouselRow({
  title,
  products,
  seeAllTo,
  seeAllLabel,
  language,
  onSelectProduct,
  avatarSrc,
  icon,
  eagerFirstRow = false,
}: ProductCarouselRowProps) {
  const trackRef = useRef<HTMLDivElement | null>(null);

  if (products.length === 0) return null;

  const isRtl = language === 'ar';

  const scrollTrack = (direction: -1 | 1) => {
    const track = trackRef.current;
    if (!track) return;
    const step = Math.max(240, Math.round(track.clientWidth * 0.72));
    const delta = isRtl ? -direction * step : direction * step;
    track.scrollBy({ left: delta, behavior: 'smooth' });
  };

  return (
    <section
      aria-label={title}
      className="max-w-6xl mx-auto px-3 sm:px-6 space-y-3"
    >
      {/* Section Header */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          {avatarSrc ? (
            <SafeImage
              src={avatarSrc}
              alt={title}
              width={32}
              height={32}
              className="w-8 h-8 rounded-[8px] object-cover border border-[#B88A3D]/45 shrink-0"
            />
          ) : icon ? (
            <span className="shrink-0">{icon}</span>
          ) : null}
          <h2 className="font-display text-xl sm:text-2xl font-bold text-[#331D12] truncate">
            {title}
          </h2>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {products.length > 2 && (
            <div className="hidden md:inline-flex items-center gap-1 me-1">
              <button
                type="button"
                onClick={() => scrollTrack(-1)}
                aria-label={`${title} — previous`}
                className="w-8 h-8 rounded-[8px] border border-[#B88A3D]/40 bg-[#FAF4E9] hover:bg-[#EFE4D1] text-[#70452F] inline-flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B88A3D]"
              >
                <ChevronLeft className="w-4 h-4 rtl:rotate-180" />
              </button>
              <button
                type="button"
                onClick={() => scrollTrack(1)}
                aria-label={`${title} — next`}
                className="w-8 h-8 rounded-[8px] border border-[#B88A3D]/40 bg-[#FAF4E9] hover:bg-[#EFE4D1] text-[#70452F] inline-flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B88A3D]"
              >
                <ChevronRight className="w-4 h-4 rtl:rotate-180" />
              </button>
            </div>
          )}

          <Link
            to={seeAllTo}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[8px] text-xs sm:text-sm font-semibold text-[#70452F] hover:text-[#331D12] hover:bg-[#B88A3D]/12 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B88A3D]"
          >
            <span>{seeAllLabel}</span>
            <ArrowRight className="w-4 h-4 text-[#B88A3D] rtl:rotate-180" />
          </Link>
        </div>
      </div>

      {/* Horizontal Carousel Track (2–2.5 cards visible on mobile, ~3 tablet, 4–5 desktop) */}
      <div
        ref={trackRef}
        className="flex gap-3 sm:gap-4 overflow-x-auto snap-x snap-mandatory overscroll-x-contain no-scrollbar touch-manipulation scroll-smooth pb-1"
      >
        {products.map((product, index) => (
          <div
            key={product.id}
            className="w-[43.5%] min-w-[148px] sm:w-[31%] md:w-[24%] lg:w-[22.5%] xl:w-[19%] shrink-0 snap-start"
          >
            <CompactProductCard
              product={product}
              onSelect={onSelectProduct}
              eager={eagerFirstRow && index < 2}
            />
          </div>
        ))}
      </div>
    </section>
  );
}
