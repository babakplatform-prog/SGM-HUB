import React, {useEffect, useRef, useState} from 'react';
import {AnimatePresence, motion} from 'motion/react';
import {
  ChevronLeft,
  ChevronRight,
  Play,
  Pause,
  Volume2,
  VolumeX,
  ArrowUpRight,
  Megaphone,
} from 'lucide-react';
import type {AdItem, RouteView} from '../types';

interface AdCarouselProps {
  ads: AdItem[];
  onNavigate: (route: RouteView) => void;
}

export const AdCarousel: React.FC<AdCarouselProps> = ({ads, onNavigate}) => {
  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const [videoProgress, setVideoProgress] = useState(0);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});
  const touchStartX = useRef<number | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const activeAds = ads.filter((a) => a.active);
  const safeIndex = activeAds.length > 0 ? index % activeAds.length : 0;
  const current = activeAds[safeIndex];

  useEffect(() => {
    setIsPlaying(false);
    setVideoProgress(0);
  }, [safeIndex]);

  useEffect(() => {
    if (!current || current.type !== 'video' || !isPlaying) return;
    const isNativeVideo = /\.(mp4|webm|ogg)(\?.*)?$/i.test(current.mediaUrl);
    if (isNativeVideo) return;

    const timer = window.setInterval(() => {
      setVideoProgress((prev) => {
        if (prev >= 100) {
          setIsPlaying(false);
          return 0;
        }
        return prev + 2;
      });
    }, 180);

    return () => window.clearInterval(timer);
  }, [current, isPlaying]);

  if (activeAds.length === 0 || !current) {
    return (
      <div className="rounded-2xl border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900 p-8 text-center">
        <p className="text-sm font-medium text-[#475569] dark:text-slate-400">
          No active promotional announcements scheduled for this placement.
        </p>
      </div>
    );
  }

  const prev = () => {
    setDirection(-1);
    setIndex((i) => (i - 1 + activeAds.length) % activeAds.length);
  };
  const next = () => {
    setDirection(1);
    setIndex((i) => (i + 1) % activeAds.length);
  };

  const handleCta = (dest: string) => {
    if (dest.startsWith('#')) {
      const target = dest.slice(1) as RouteView;
      const valid: RouteView[] = [
        'home',
        'register',
        'structure',
        'login',
        'member',
        'coordinator',
        'admin',
        'about',
        'contact',
        'privacy',
      ];
      if (valid.includes(target)) {
        onNavigate(target);
        return;
      }
    }
    window.location.hash = dest;
  };

  const togglePlay = () => {
    const isNativeVideo = /\.(mp4|webm|ogg)(\?.*)?$/i.test(current.mediaUrl);
    if (isNativeVideo && videoRef.current) {
      if (videoRef.current.paused) {
        void videoRef.current.play();
        setIsPlaying(true);
      } else {
        videoRef.current.pause();
        setIsPlaying(false);
      }
      return;
    }
    setIsPlaying((p) => !p);
  };

  const toggleMute = () => {
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    if (videoRef.current) {
      videoRef.current.muted = nextMuted;
    }
  };

  const isNativeVideo =
    current.type === 'video' && /\.(mp4|webm|ogg)(\?.*)?$/i.test(current.mediaUrl);
  const imgBroken = brokenImages[current.id];

  return (
    <div
      className="relative rounded-2xl overflow-hidden border border-[#E2E8F0] dark:border-slate-800 bg-[#0F172A] shadow-sm"
      onTouchStart={(e) => {
        touchStartX.current = e.touches[0]?.clientX ?? null;
      }}
      onTouchEnd={(e) => {
        if (touchStartX.current === null) return;
        const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
        const diff = touchStartX.current - endX;
        if (Math.abs(diff) > 45) {
          if (diff > 0) next();
          else prev();
        }
        touchStartX.current = null;
      }}
    >
      <div className="relative min-h-[290px] sm:min-h-0 sm:aspect-[16/7] w-full overflow-hidden">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={current.id}
            initial={{opacity: 0, x: direction * 36}}
            animate={{opacity: 1, x: 0}}
            exit={{opacity: 0, x: direction * -36}}
            transition={{duration: 0.28, ease: [0.16, 1, 0.3, 1]}}
            className="absolute inset-0 w-full h-full"
          >
            {isNativeVideo ? (
              <video
                ref={videoRef}
                src={current.mediaUrl}
                poster={current.videoPosterUrl}
                muted={isMuted}
                playsInline
                onEnded={() => setIsPlaying(false)}
                className="w-full h-full object-cover"
              />
            ) : imgBroken ? (
              <div className="w-full h-full bg-gradient-to-br from-[#F97316] to-[#9A3412] flex flex-col items-center justify-center p-6 text-white">
                <Megaphone className="w-10 h-10 mb-2 opacity-80" />
                <p className="text-sm font-semibold text-center">{current.title}</p>
              </div>
            ) : (
              <img
                src={current.mediaUrl}
                alt={current.title}
                referrerPolicy="no-referrer"
                onError={() => setBrokenImages((b) => ({...b, [current.id]: true}))}
                className={`w-full h-full object-cover transition-transform duration-700 ${
                  current.type === 'video' && isPlaying ? 'scale-105' : 'scale-100'
                }`}
              />
            )}

            {/* Measured Contrast Scrim */}
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-slate-950/94 via-slate-950/55 to-slate-950/20"
            />

            {/* Video Interactive Controls */}
            {current.type === 'video' && (
              <div className="absolute top-3 right-3 sm:top-4 sm:right-4 flex items-center gap-2 z-10">
                <button
                  type="button"
                  onClick={togglePlay}
                  className="min-h-[38px] px-3 rounded-full bg-white/90 hover:bg-white text-[#0F172A] text-xs font-semibold inline-flex items-center gap-1.5 shadow-md transition-colors"
                  aria-label={isPlaying ? 'Pause video broadcast' : 'Play video broadcast'}
                >
                  {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  <span>{isPlaying ? 'Pause' : 'Play'}</span>
                </button>
                <button
                  type="button"
                  onClick={toggleMute}
                  className="min-h-[38px] min-w-[38px] rounded-full bg-slate-900/80 hover:bg-slate-900 text-white flex items-center justify-center border border-white/20"
                  aria-label={isMuted ? 'Unmute audio' : 'Mute audio'}
                >
                  {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                </button>
              </div>
            )}

            {/* Slide Content */}
            <div className="absolute inset-x-0 bottom-0 p-4 sm:p-8 flex flex-col sm:flex-row sm:items-end justify-between gap-3 sm:gap-4">
              <div className="max-w-2xl space-y-1.5 sm:space-y-2">
                <div className="text-[11px] sm:text-xs font-medium text-[#FED7AA]">
                  {current.type === 'video' ? 'Video Spotlight' : 'Official Campaign Bulletin'} ·{' '}
                  {current.placement}
                </div>
                <h3 className="font-display text-base sm:text-xl lg:text-2xl font-bold text-white leading-tight text-balance">
                  {current.title}
                </h3>
                <p className="text-xs sm:text-sm text-slate-200 line-clamp-2 max-w-xl">
                  {current.description}
                </p>
                {current.type === 'video' && isPlaying && !isNativeVideo && (
                  <div className="pt-1 max-w-sm">
                    <div className="h-1.5 w-full rounded-full bg-white/25 overflow-hidden">
                      <div
                        className="h-full bg-[#F97316] transition-all duration-150"
                        style={{width: `${videoProgress}%`}}
                      />
                    </div>
                  </div>
                )}
              </div>

              <motion.button
                type="button"
                whileTap={{scale: 0.96}}
                onClick={() => handleCta(current.destinationUrl)}
                className="self-start sm:self-end min-h-[42px] sm:min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white text-xs sm:text-sm font-semibold px-4 sm:px-5 py-2 transition-colors whitespace-nowrap shrink-0 shadow-md"
              >
                <span>{current.ctaLabel}</span>
                <ArrowUpRight className="w-4 h-4" />
              </motion.button>
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Desktop Navigation Arrows */}
        {activeAds.length > 1 && (
          <>
            <button
              type="button"
              onClick={prev}
              className="hidden sm:flex absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/90 hover:bg-white text-[#0F172A] items-center justify-center shadow-md transition-colors z-10"
              aria-label="Previous slide"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={next}
              className="hidden sm:flex absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/90 hover:bg-white text-[#0F172A] items-center justify-center shadow-md transition-colors z-10"
              aria-label="Next slide"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </>
        )}
      </div>

      {/* Dot Indicators + Mobile Arrows */}
      {activeAds.length > 1 && (
        <div className="bg-white dark:bg-slate-900 px-3.5 sm:px-4 py-2.5 sm:py-3 border-t border-[#E2E8F0] dark:border-slate-800 flex items-center justify-between gap-3">
          <span className="text-[11px] sm:text-xs font-medium text-[#475569] dark:text-slate-400 tabular-nums">
            Slide {safeIndex + 1} / {activeAds.length}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={prev}
              aria-label="Previous slide"
              className="sm:hidden w-8 h-8 rounded-lg border border-[#E2E8F0] dark:border-slate-700 flex items-center justify-center text-[#0F172A] dark:text-white"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-1.5">
              {activeAds.map((ad, idx) => (
                <button
                  key={ad.id}
                  type="button"
                  onClick={() => {
                    setDirection(idx >= safeIndex ? 1 : -1);
                    setIndex(idx);
                  }}
                  aria-label={`Go to slide ${idx + 1}: ${ad.title}`}
                  className={`h-2.5 rounded-full transition-all ${
                    idx === safeIndex
                      ? 'w-7 bg-[#F97316]'
                      : 'w-2.5 bg-slate-300 dark:bg-slate-700 hover:bg-slate-400'
                  }`}
                />
              ))}
            </div>
            <button
              type="button"
              onClick={next}
              aria-label="Next slide"
              className="sm:hidden w-8 h-8 rounded-lg border border-[#E2E8F0] dark:border-slate-700 flex items-center justify-center text-[#0F172A] dark:text-white"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
