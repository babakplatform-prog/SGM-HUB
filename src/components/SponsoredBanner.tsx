import React, {useEffect, useMemo, useRef, useState} from 'react';
import {AnimatePresence, motion} from 'motion/react';
import {ChevronLeft, ChevronRight, Megaphone, X} from 'lucide-react';
import {ATTACHED_CAMPAIGN_BANNER_URL} from '../data/kwaraConfig';
import type {AdItem, RouteView} from '../types';

interface SponsoredBannerProps {
  ads: AdItem[];
  onNavigate: (route: RouteView) => void;
}

const ONE_MINUTE_DELAY_MS = 60_000;

function getResponsiveCardsPerPage(): number {
  if (typeof window === 'undefined') return 2;
  if (window.innerWidth >= 1024) return 4;
  if (window.innerWidth >= 640) return 3;
  return 2;
}

export const SponsoredBanner: React.FC<SponsoredBannerProps> = ({ads, onNavigate}) => {
  const [pageIdx, setPageIdx] = useState(0);
  const [direction, setDirection] = useState(1);
  const [cardsPerPage, setCardsPerPage] = useState<number>(getResponsiveCardsPerPage);
  const [dismissed, setDismissed] = useState(false);
  const [imgBroken, setImgBroken] = useState<Record<string, boolean>>({});
  const touchStartX = useRef<number | null>(null);

  const bannerAds = useMemo(() => {
    const sorted = [...ads].filter((a) => a.active).sort((a, b) => a.sortOrder - b.sortOrder);
    const topGrid = sorted.filter((a) => a.placement === 'Top Banner Grid');
    if (topGrid.length > 0) return topGrid;
    return sorted.filter((a) => a.placement === 'Homepage Carousel');
  }, [ads]);

  useEffect(() => {
    const updatePerPage = () => setCardsPerPage(getResponsiveCardsPerPage());
    window.addEventListener('resize', updatePerPage);
    return () => window.removeEventListener('resize', updatePerPage);
  }, []);

  const totalPages = Math.max(1, Math.ceil(bannerAds.length / cardsPerPage));
  const safePage = pageIdx % totalPages;

  useEffect(() => {
    if (totalPages <= 1 || dismissed) return;
    const timer = window.setInterval(() => {
      setDirection(1);
      setPageIdx((prev) => (prev + 1) % totalPages);
    }, ONE_MINUTE_DELAY_MS);
    return () => window.clearInterval(timer);
  }, [totalPages, dismissed]);

  if (dismissed || bannerAds.length === 0) return null;

  const start = safePage * cardsPerPage;
  const visibleAds = bannerAds.slice(start, start + cardsPerPage);

  const goPrev = () => {
    setDirection(-1);
    setPageIdx((p) => (p - 1 + totalPages) % totalPages);
  };

  const goNext = () => {
    setDirection(1);
    setPageIdx((p) => (p + 1) % totalPages);
  };

  const handleBannerClick = (ad: AdItem) => {
    const dest = ad.destinationUrl || '#register';
    if (dest.startsWith('#')) {
      const route = dest.slice(1) as RouteView;
      onNavigate(route || 'register');
      return;
    }
    onNavigate('register');
  };

  return (
    <section
      aria-label="Sponsored campaign advert banners"
      onTouchStart={(e) => {
        touchStartX.current = e.touches[0]?.clientX ?? null;
      }}
      onTouchEnd={(e) => {
        if (touchStartX.current === null || totalPages <= 1) return;
        const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
        const diff = touchStartX.current - endX;
        if (Math.abs(diff) > 40) {
          if (diff > 0) goNext();
          else goPrev();
        }
        touchStartX.current = null;
      }}
      className="w-full bg-[#FFF7ED]/85 dark:bg-slate-900/95 border-b border-[#FED7AA] dark:border-slate-800 transition-colors overflow-hidden"
    >
      <div className="max-w-7xl mx-auto px-3 sm:px-6 py-2 space-y-1.5">
        {/* Compact Strip Bar */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-[10px] sm:text-[11px] font-semibold text-[#EA580C] dark:text-[#FB923C] min-w-0">
            <Megaphone className="w-3 h-3 shrink-0" />
            <span className="truncate">Sponsored Adverts ({bannerAds.length})</span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {totalPages > 1 && (
              <div className="flex items-center gap-1">
                <motion.button
                  type="button"
                  whileTap={{scale: 0.9}}
                  onClick={goPrev}
                  aria-label="Previous advert banners"
                  className="w-7 h-7 rounded-md border border-[#FED7AA] dark:border-slate-700 bg-white dark:bg-slate-800 text-[#0F172A] dark:text-slate-200 flex items-center justify-center hover:bg-orange-50 dark:hover:bg-slate-700"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </motion.button>
                <div className="flex items-center gap-1 px-0.5">
                  {Array.from({length: totalPages}).map((_, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => {
                        setDirection(i >= safePage ? 1 : -1);
                        setPageIdx(i);
                      }}
                      aria-label={`Banner group ${i + 1}`}
                      className={`h-1.5 rounded-full transition-all ${
                        i === safePage
                          ? 'w-4 bg-[#F97316]'
                          : 'w-1.5 bg-[#FED7AA] dark:bg-slate-700'
                      }`}
                    />
                  ))}
                </div>
                <motion.button
                  type="button"
                  whileTap={{scale: 0.9}}
                  onClick={goNext}
                  aria-label="Next advert banners"
                  className="w-7 h-7 rounded-md border border-[#FED7AA] dark:border-slate-700 bg-white dark:bg-slate-800 text-[#0F172A] dark:text-slate-200 flex items-center justify-center hover:bg-orange-50 dark:hover:bg-slate-700"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </motion.button>
              </div>
            )}

            <button
              type="button"
              onClick={() => setDismissed(true)}
              aria-label="Close advert banner strip"
              className="w-7 h-7 rounded-md text-[#475569] dark:text-slate-400 hover:text-[#0F172A] dark:hover:text-white flex items-center justify-center"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Very Small Compact Animated Grid Cards */}
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={`${safePage}-${cardsPerPage}`}
            initial={{opacity: 0, x: direction * 24}}
            animate={{opacity: 1, x: 0}}
            exit={{opacity: 0, x: direction * -24}}
            transition={{duration: 0.25, ease: [0.16, 1, 0.3, 1]}}
            className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2 sm:gap-2.5"
          >
            {visibleAds.map((ad) => {
              const imgSrc = ad.videoPosterUrl || ad.mediaUrl || ATTACHED_CAMPAIGN_BANNER_URL;
              const isBroken = imgBroken[ad.id];
              return (
                <motion.button
                  key={ad.id}
                  type="button"
                  whileTap={{scale: 0.98}}
                  onClick={() => handleBannerClick(ad)}
                  title={ad.title}
                  className="group relative overflow-hidden rounded-lg border border-[#FED7AA] dark:border-slate-700 bg-white dark:bg-slate-950 text-left shadow-xs hover:border-[#F97316] transition-colors focus-visible:outline-2 focus-visible:outline-[#F97316]"
                >
                  <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#F97316]">
                    {!isBroken ? (
                      <img
                        src={imgSrc}
                        alt={ad.title}
                        referrerPolicy="no-referrer"
                        onError={() => setImgBroken((prev) => ({...prev, [ad.id]: true}))}
                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-white bg-gradient-to-br from-[#F97316] to-[#EA580C]">
                        <Megaphone className="w-5 h-5" />
                      </div>
                    )}
                    <div
                      aria-hidden="true"
                      className="absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-slate-950/85 via-slate-950/40 to-transparent"
                    />
                    <span className="absolute top-1 left-1 rounded bg-slate-950/75 px-1.5 py-0.5 text-[9px] font-semibold text-orange-200 backdrop-blur-xs">
                      Ad
                    </span>
                    <div className="absolute inset-x-0 bottom-0 px-2 py-1 flex items-center justify-between gap-1">
                      <span className="text-[10px] sm:text-[11px] font-bold text-white truncate">
                        {ad.title}
                      </span>
                    </div>
                  </div>
                </motion.button>
              );
            })}
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
};
