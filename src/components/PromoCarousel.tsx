import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { Language, Promotion } from '../types';
import { isSafeImageSrc } from '../utils/security';

interface PromoCarouselProps {
  promotions: Promotion[];
  language: Language;
  isLoading: boolean;
  hasLoaded: boolean;
  labels: {
    sliderLabel: string;
    prevSlide: string;
    nextSlide: string;
    goToSlide: string;
    slideOf: string;
  };
}

export function PromoCarousel({
  promotions,
  language,
  isLoading,
  hasLoaded,
  labels,
}: PromoCarouselProps) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const slideRefs = useRef<Array<HTMLDivElement | null>>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [announcement, setAnnouncement] = useState('');

  const activeIndexRef = useRef(0);
  const pendingTargetRef = useRef<number | null>(null);
  const userInitiatedRef = useRef(false);
  const lastUserInteractionAtRef = useRef(0);
  const rafRef = useRef<number | null>(null);
  const settleTimerRef = useRef<number | null>(null);
  const clearPendingTimerRef = useRef<number | null>(null);

  const count = promotions.length;

  useEffect(() => {
    slideRefs.current = slideRefs.current.slice(0, count);
    if (activeIndex >= count && count > 0) {
      setActiveIndex(0);
      activeIndexRef.current = 0;
    }
  }, [activeIndex, count]);

  const findNearestSlideIndex = useCallback((): number => {
    const track = trackRef.current;
    if (!track) return 0;
    const trackRect = track.getBoundingClientRect();
    const trackCenter = trackRect.left + trackRect.width / 2;

    let bestIndex = 0;
    let bestDistance = Number.POSITIVE_INFINITY;
    for (let i = 0; i < count; i += 1) {
      const slide = slideRefs.current[i];
      if (!slide) continue;
      const rect = slide.getBoundingClientRect();
      const slideCenter = rect.left + rect.width / 2;
      const distance = Math.abs(slideCenter - trackCenter);
      if (distance < bestDistance) {
        bestDistance = distance;
        bestIndex = i;
      }
    }
    return bestIndex;
  }, [count]);

  const scrollToSlide = useCallback(
    (targetIndex: number, options?: { userInitiated?: boolean; instant?: boolean }) => {
      const track = trackRef.current;
      const slide = slideRefs.current[targetIndex];
      if (!track || !slide) return;

      const prefersReducedMotion =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const behavior: ScrollBehavior =
        options?.instant || prefersReducedMotion ? 'auto' : 'smooth';

      pendingTargetRef.current = targetIndex;
      userInitiatedRef.current = Boolean(options?.userInitiated);
      activeIndexRef.current = targetIndex;
      setActiveIndex(targetIndex);

      if (clearPendingTimerRef.current !== null) {
        window.clearTimeout(clearPendingTimerRef.current);
      }
      clearPendingTimerRef.current = window.setTimeout(() => {
        pendingTargetRef.current = null;
      }, 650);

      const trackRect = track.getBoundingClientRect();
      const slideRect = slide.getBoundingClientRect();
      const deltaX =
        slideRect.left + slideRect.width / 2 - (trackRect.left + trackRect.width / 2);

      if (Math.abs(deltaX) > 1) {
        track.scrollBy({ left: deltaX, behavior });
      } else {
        pendingTargetRef.current = null;
      }
    },
    []
  );

  const handlePrev = useCallback(() => {
    if (count <= 1) return;
    lastUserInteractionAtRef.current = Date.now();
    const base = pendingTargetRef.current ?? activeIndexRef.current;
    const prevIdx = (base - 1 + count) % count;
    scrollToSlide(prevIdx, { userInitiated: true });
  }, [count, scrollToSlide]);

  const handleNext = useCallback(() => {
    if (count <= 1) return;
    lastUserInteractionAtRef.current = Date.now();
    const base = pendingTargetRef.current ?? activeIndexRef.current;
    const nextIdx = (base + 1) % count;
    scrollToSlide(nextIdx, { userInitiated: true });
  }, [count, scrollToSlide]);

  const handleSelectMarker = useCallback(
    (idx: number) => {
      if (idx < 0 || idx >= count) return;
      lastUserInteractionAtRef.current = Date.now();
      scrollToSlide(idx, { userInitiated: true });
    },
    [count, scrollToSlide]
  );

  // Sync active indicator on scroll and announce settled slide changes
  useEffect(() => {
    const track = trackRef.current;
    if (!track || count <= 1) return;

    const handleSettled = () => {
      pendingTargetRef.current = null;
      const settledIndex = findNearestSlideIndex();
      if (settledIndex !== activeIndexRef.current) {
        activeIndexRef.current = settledIndex;
        setActiveIndex(settledIndex);
      }
      if (userInitiatedRef.current) {
        setAnnouncement(`${settledIndex + 1} ${labels.slideOf} ${count}`);
        userInitiatedRef.current = false;
      }
    };

    const supportsScrollEnd = 'onscrollend' in window;

    const onScroll = () => {
      if (pendingTargetRef.current === null && rafRef.current === null) {
        rafRef.current = window.requestAnimationFrame(() => {
          rafRef.current = null;
          const nearest = findNearestSlideIndex();
          if (nearest !== activeIndexRef.current) {
            activeIndexRef.current = nearest;
            setActiveIndex(nearest);
          }
        });
      }

      if (!supportsScrollEnd) {
        if (settleTimerRef.current !== null) {
          window.clearTimeout(settleTimerRef.current);
        }
        settleTimerRef.current = window.setTimeout(handleSettled, 130);
      }
    };

    const onScrollEnd = () => {
      handleSettled();
    };

    track.addEventListener('scroll', onScroll, { passive: true });
    if (supportsScrollEnd) {
      track.addEventListener('scrollend', onScrollEnd);
    }

    return () => {
      track.removeEventListener('scroll', onScroll);
      if (supportsScrollEnd) {
        track.removeEventListener('scrollend', onScrollEnd);
      }
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      if (settleTimerRef.current !== null) {
        window.clearTimeout(settleTimerRef.current);
        settleTimerRef.current = null;
      }
    };
  }, [count, findNearestSlideIndex, labels.slideOf]);

  // Auto-advance every 5s unless paused, reduced-motion, or tab hidden
  useEffect(() => {
    if (count <= 1 || isPaused) return;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }

    const timer = window.setInterval(() => {
      if (document.hidden) return;
      if (Date.now() - lastUserInteractionAtRef.current < 4000) return;
      const nextIdx = (activeIndexRef.current + 1) % count;
      scrollToSlide(nextIdx, { userInitiated: false });
    }, 5000);

    return () => window.clearInterval(timer);
  }, [count, isPaused, scrollToSlide]);

  useEffect(() => {
    return () => {
      if (clearPendingTimerRef.current !== null) {
        window.clearTimeout(clearPendingTimerRef.current);
      }
    };
  }, []);

  // Re-align on language direction switch (LTR <-> RTL) without animation
  useEffect(() => {
    if (count <= 1) return;
    const id = window.requestAnimationFrame(() => {
      scrollToSlide(activeIndexRef.current, { instant: true });
    });
    return () => window.cancelAnimationFrame(id);
  }, [language, count, scrollToSlide]);

  // Reserve space while fetching from Supabase so there is zero layout shift
  if (isLoading && !hasLoaded && count === 0) {
    return (
      <div className="max-w-6xl mx-auto px-3 sm:px-6 pt-3 sm:pt-5">
        <div
          aria-busy="true"
          aria-label={labels.sliderLabel}
          className="w-full aspect-[16/10] sm:aspect-[16/9] rounded-[12px] bg-[#EAE0CD] border border-[#B88A3D]/35 animate-pulse"
        />
      </div>
    );
  }

  // Hide gracefully when no active promotions exist
  if (count === 0) {
    return null;
  }

  return (
    <section
      aria-roledescription="carousel"
      aria-label={labels.sliderLabel}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocusCapture={() => setIsPaused(true)}
      onBlurCapture={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          setIsPaused(false);
        }
      }}
      onTouchStart={() => {
        lastUserInteractionAtRef.current = Date.now();
        userInitiatedRef.current = true;
        setIsPaused(true);
      }}
      onTouchEnd={() => {
        lastUserInteractionAtRef.current = Date.now();
        setIsPaused(false);
      }}
      onPointerDown={() => {
        lastUserInteractionAtRef.current = Date.now();
        userInitiatedRef.current = true;
      }}
      className="max-w-6xl mx-auto px-3 sm:px-6 pt-3 sm:pt-5"
    >
      <div className="relative rounded-[12px] overflow-hidden border border-[#B88A3D]/50 bg-[#FAF4E9] shadow-md">
        {count > 1 && (
          <div className="pointer-events-none absolute inset-y-0 inset-x-2 sm:inset-x-3 z-20 flex items-center justify-between">
            <button
              type="button"
              onClick={handlePrev}
              aria-label={labels.prevSlide}
              className="pointer-events-auto h-10 w-10 sm:h-11 sm:w-11 rounded-[10px] bg-[#331D12]/70 hover:bg-[#331D12]/90 text-[#FAF4E9] border border-[#E8C885]/60 backdrop-blur-xs inline-flex items-center justify-center transition-colors shadow-sm cursor-pointer touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E8C885]"
            >
              <ChevronLeft className="w-5 h-5 rtl:rotate-180" />
            </button>
            <button
              type="button"
              onClick={handleNext}
              aria-label={labels.nextSlide}
              className="pointer-events-auto h-10 w-10 sm:h-11 sm:w-11 rounded-[10px] bg-[#331D12]/70 hover:bg-[#331D12]/90 text-[#FAF4E9] border border-[#E8C885]/60 backdrop-blur-xs inline-flex items-center justify-center transition-colors shadow-sm cursor-pointer touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E8C885]"
            >
              <ChevronRight className="w-5 h-5 rtl:rotate-180" />
            </button>
          </div>
        )}

        <div
          ref={trackRef}
          tabIndex={0}
          role="group"
          aria-label={labels.sliderLabel}
          className="flex overflow-x-auto snap-x snap-mandatory overscroll-x-contain no-scrollbar touch-manipulation scroll-smooth focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B88A3D]"
        >
          {promotions.map((promo, index) => {
            const safeSrc = isSafeImageSrc(promo.banner_image_url)
              ? promo.banner_image_url.trim()
              : '';
            const altText =
              (language === 'ar'
                ? promo.title_ar || promo.title || promo.title_fr
                : language === 'en'
                ? promo.title_en || promo.title || promo.title_fr
                : promo.title_fr || promo.title) || `${labels.sliderLabel} ${index + 1}`;
            const isFirst = index === 0;

            return (
              <div
                key={promo.id}
                ref={(el) => {
                  slideRefs.current[index] = el;
                }}
                role="group"
                aria-roledescription="slide"
                aria-label={`${index + 1} ${labels.slideOf} ${count}`}
                className="w-full shrink-0 snap-center aspect-[16/10] sm:aspect-[16/9] bg-[#FAF4E9] flex items-center justify-center overflow-hidden"
              >
                {safeSrc && (
                  <img
                    src={safeSrc}
                    alt={altText}
                    loading={isFirst ? 'eager' : 'lazy'}
                    decoding="async"
                    fetchPriority={isFirst ? 'high' : 'low'}
                    referrerPolicy="no-referrer"
                    draggable={false}
                    className="w-full h-full object-contain select-none"
                  />
                )}
              </div>
            );
          })}
        </div>
      </div>

      <p className="sr-only" role="status" aria-live="polite">
        {announcement}
      </p>

      {count > 1 && (
        <nav
          aria-label={labels.sliderLabel}
          className="flex items-center justify-center gap-1 pt-2.5"
        >
          {promotions.map((promo, idx) => {
            const isActive = idx === activeIndex;
            return (
              <button
                key={promo.id}
                type="button"
                onClick={() => handleSelectMarker(idx)}
                aria-label={`${labels.goToSlide} ${idx + 1}`}
                aria-current={isActive ? 'true' : undefined}
                className="min-w-[28px] min-h-[28px] inline-flex items-center justify-center rounded-[6px] cursor-pointer touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B88A3D]"
              >
                <span
                  aria-hidden="true"
                  className={`block h-2.5 rounded-[4px] transition-all duration-200 ${
                    isActive
                      ? 'w-7 bg-[#70452F] ring-1 ring-[#B88A3D]'
                      : 'w-2.5 bg-[#B88A3D]/40 hover:bg-[#B88A3D]/75'
                  }`}
                />
              </button>
            );
          })}
        </nav>
      )}
    </section>
  );
}
