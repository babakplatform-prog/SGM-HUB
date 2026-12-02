import React, {useEffect, useMemo, useRef, useState} from 'react';
import {motion} from 'motion/react';
import {
  ChevronLeft,
  ChevronRight,
  LogIn,
  Pause,
  Play,
  UserPlus,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {ONBOARDING_SLIDES, type OnboardingSlide} from '../data/kwaraConfig';
import {startHeroSound, stopHeroSound} from '../services/heroAudio';
import type {AdItem, RouteView} from '../types';

interface MovementHeroCarouselProps {
  ads?: AdItem[];
  onOpenGetStarted?: () => void;
  onNavigate: (
    route: RouteView,
    options?: {lgaId?: string; regMode?: 'referral' | 'search' | 'leader'},
  ) => void;
}

interface SlideMediaItem extends OnboardingSlide {
  videoUrl?: string;
}

export const MovementHeroCarousel: React.FC<MovementHeroCarouselProps> = ({
  ads = [],
  onOpenGetStarted,
  onNavigate,
}) => {
  const [index, setIndex] = useState(0);
  const [autoPlay, setAutoPlay] = useState(true);
  const [videoPlaying, setVideoPlaying] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [spotlightProgress, setSpotlightProgress] = useState(0);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});
  const [dragOffset, setDragOffset] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const touchStartX = useRef<number | null>(null);
  const touchStartY = useRef<number | null>(null);
  const pointerStartX = useRef<number | null>(null);
  const videoRefs = useRef<Record<string, HTMLVideoElement | null>>({});

  const slides: SlideMediaItem[] = useMemo(() => {
    const nativeVideoAd = ads.find(
      (a) =>
        a.active &&
        a.placement === 'Homepage Carousel' &&
        a.type === 'video' &&
        /\.(mp4|webm|ogg)(\?.*)?$/i.test(a.mediaUrl),
    );
    return ONBOARDING_SLIDES.map((slide) =>
      slide.mediaType === 'video' && nativeVideoAd
        ? {
            ...slide,
            videoUrl: nativeVideoAd.mediaUrl,
            videoPosterUrl: nativeVideoAd.videoPosterUrl || slide.videoPosterUrl || slide.imageUrl,
          }
        : slide,
    );
  }, [ads]);

  const safeIndex = index % slides.length;
  const activeSlide = slides[safeIndex];

  useEffect(() => {
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) {
      setAutoPlay(false);
    }
    return () => {
      stopHeroSound();
    };
  }, []);

  useEffect(() => {
    if (!autoPlay || videoPlaying || isDragging) return;
    const timer = window.setInterval(() => {
      setIndex((i) => (i + 1) % slides.length);
    }, 6500);
    return () => window.clearInterval(timer);
  }, [autoPlay, videoPlaying, isDragging, slides.length]);

  useEffect(() => {
    setVideoPlaying(false);
    setSpotlightProgress(0);
    stopHeroSound();
    Object.values(videoRefs.current).forEach((el) => {
      if (el && !el.paused) {
        el.pause();
      }
    });
  }, [safeIndex]);

  useEffect(() => {
    if (!videoPlaying || activeSlide.mediaType !== 'video' || activeSlide.videoUrl) return;
    const timer = window.setInterval(() => {
      setSpotlightProgress((prev) => {
        if (prev >= 100) {
          setVideoPlaying(false);
          stopHeroSound();
          return 0;
        }
        return prev + 2;
      });
    }, 160);
    return () => window.clearInterval(timer);
  }, [videoPlaying, activeSlide]);

  const goPrev = () => setIndex((i) => (i - 1 + slides.length) % slides.length);
  const goNext = () => setIndex((i) => (i + 1) % slides.length);

  const handleToggleVideo = () => {
    const videoEl = videoRefs.current[activeSlide.id];
    if (activeSlide.videoUrl && videoEl) {
      if (videoEl.paused) {
        videoEl.muted = !soundEnabled;
        void videoEl.play();
        setVideoPlaying(true);
      } else {
        videoEl.pause();
        setVideoPlaying(false);
      }
      return;
    }

    setVideoPlaying((prev) => {
      const nextPlaying = !prev;
      if (nextPlaying && soundEnabled) {
        startHeroSound();
      } else {
        stopHeroSound();
      }
      return nextPlaying;
    });
  };

  const handleToggleSound = () => {
    const nextSound = !soundEnabled;
    setSoundEnabled(nextSound);

    const videoEl = videoRefs.current[activeSlide.id];
    if (activeSlide.videoUrl && videoEl) {
      videoEl.muted = !nextSound;
      return;
    }

    if (videoPlaying && nextSound) {
      startHeroSound();
    } else if (!videoPlaying && nextSound) {
      setVideoPlaying(true);
      startHeroSound();
    } else {
      stopHeroSound();
    }
  };

  const finishSwipe = (deltaX: number) => {
    if (Math.abs(deltaX) > 45) {
      if (deltaX > 0) goNext();
      else goPrev();
    }
    setDragOffset(0);
    setIsDragging(false);
  };

  return (
    <section
      aria-label="SGM-Hub Full-Width Movement Showcase Carousel"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') goNext();
        if (e.key === 'ArrowLeft') goPrev();
      }}
      onTouchStart={(e) => {
        touchStartX.current = e.touches[0]?.clientX ?? null;
        touchStartY.current = e.touches[0]?.clientY ?? null;
        setIsDragging(true);
      }}
      onTouchMove={(e) => {
        if (touchStartX.current === null || touchStartY.current === null) return;
        const currX = e.touches[0]?.clientX ?? touchStartX.current;
        const currY = e.touches[0]?.clientY ?? touchStartY.current;
        const dx = currX - touchStartX.current;
        const dy = currY - touchStartY.current;
        if (Math.abs(dx) > Math.abs(dy)) {
          setDragOffset(Math.max(-140, Math.min(140, dx)));
        }
      }}
      onTouchEnd={(e) => {
        if (touchStartX.current === null) return;
        const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
        const diff = touchStartX.current - endX;
        touchStartX.current = null;
        touchStartY.current = null;
        finishSwipe(diff);
      }}
      onPointerDown={(e) => {
        if (e.pointerType === 'touch') return;
        const target = e.target as HTMLElement;
        if (target.closest('button, a, input')) return;
        pointerStartX.current = e.clientX;
        setIsDragging(true);
      }}
      onPointerMove={(e) => {
        if (pointerStartX.current === null) return;
        const dx = e.clientX - pointerStartX.current;
        setDragOffset(Math.max(-140, Math.min(140, dx)));
      }}
      onPointerUp={(e) => {
        if (pointerStartX.current === null) return;
        const diff = pointerStartX.current - e.clientX;
        pointerStartX.current = null;
        finishSwipe(diff);
      }}
      onPointerLeave={() => {
        if (pointerStartX.current !== null) {
          pointerStartX.current = null;
          setDragOffset(0);
          setIsDragging(false);
        }
      }}
      className="relative w-full overflow-hidden bg-[#0F172A] select-none focus:outline-none touch-pan-y"
    >
      {/* Full-Width Responsive Slide Track */}
      <div
        className={`flex w-full ${
          isDragging ? '' : 'transition-transform duration-500 ease-out'
        }`}
        style={{
          transform: `translateX(calc(-${safeIndex * 100}% + ${dragOffset}px))`,
        }}
      >
        {slides.map((slide, slideIdx) => {
          const isImgBroken = brokenImages[slide.id];
          const isVideoSlide = slide.mediaType === 'video';
          const posterSrc = slide.videoPosterUrl || slide.imageUrl;
          const isCurrent = slideIdx === safeIndex;

          return (
            <div
              key={slide.id}
              className="relative w-full shrink-0 min-h-[370px] sm:min-h-[480px] lg:min-h-[530px] flex flex-col justify-between"
            >
              {/* Responsive Image / Video Backdrop */}
              {isVideoSlide && slide.videoUrl ? (
                <video
                  ref={(el) => {
                    videoRefs.current[slide.id] = el;
                  }}
                  src={slide.videoUrl}
                  poster={posterSrc}
                  muted={!soundEnabled}
                  playsInline
                  loop
                  onEnded={() => {
                    setVideoPlaying(false);
                    stopHeroSound();
                  }}
                  className="absolute inset-0 w-full h-full object-cover"
                />
              ) : isImgBroken ? (
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-br from-[#EA580C] via-[#9A3412] to-[#0F172A]"
                />
              ) : (
                <img
                  src={isVideoSlide ? posterSrc : slide.imageUrl}
                  alt={slide.title}
                  referrerPolicy="no-referrer"
                  draggable={false}
                  onError={() => setBrokenImages((prev) => ({...prev, [slide.id]: true}))}
                  className={`absolute inset-0 w-full h-full object-cover transition-transform duration-700 ${
                    isVideoSlide && videoPlaying ? 'scale-105' : 'scale-100'
                  }`}
                />
              )}

              {/* Measured Multi-Stop Contrast Scrim */}
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-r from-slate-950/94 via-slate-950/76 to-slate-950/40"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-slate-950/95 via-transparent to-slate-950/50"
              />

              {/* Top Controls Row */}
              <div className="relative z-10 max-w-7xl w-full mx-auto px-3.5 sm:px-6 pt-3.5 sm:pt-5 flex flex-wrap items-center justify-between gap-2">
                <p className="text-[11px] sm:text-xs font-semibold text-[#FED7AA] truncate max-w-[70%] sm:max-w-none">
                  SGM-Hub · {slide.category} · {slide.highlight}
                </p>

                <div className="flex items-center gap-1.5 sm:gap-2">
                  {isVideoSlide && (
                    <>
                      <motion.button
                        type="button"
                        whileTap={{scale: 0.94}}
                        onClick={handleToggleVideo}
                        className="min-h-[34px] sm:min-h-[36px] px-3 sm:px-3.5 rounded-full bg-[#F97316] hover:bg-[#EA580C] text-white text-[11px] sm:text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm transition-colors whitespace-nowrap"
                        aria-label={videoPlaying ? 'Pause video highlight' : 'Play video highlight'}
                      >
                        {videoPlaying ? (
                          <Pause className="w-3.5 h-3.5" />
                        ) : (
                          <Play className="w-3.5 h-3.5" />
                        )}
                        <span>{videoPlaying ? 'Pause' : 'Play'}</span>
                      </motion.button>
                      <motion.button
                        type="button"
                        whileTap={{scale: 0.94}}
                        onClick={handleToggleSound}
                        className="min-h-[34px] sm:min-h-[36px] px-2.5 sm:px-3 rounded-full bg-slate-950/75 hover:bg-slate-950 border border-white/25 text-white text-[11px] sm:text-xs font-medium inline-flex items-center gap-1 transition-colors whitespace-nowrap"
                        aria-label={soundEnabled ? 'Mute video sound' : 'Turn video sound on'}
                      >
                        {soundEnabled ? (
                          <Volume2 className="w-3.5 h-3.5 text-[#FED7AA]" />
                        ) : (
                          <VolumeX className="w-3.5 h-3.5" />
                        )}
                        <span className="hidden xs:inline">{soundEnabled ? 'Sound' : 'Muted'}</span>
                      </motion.button>
                    </>
                  )}

                  <motion.button
                    type="button"
                    whileTap={{scale: 0.94}}
                    onClick={() => setAutoPlay((p) => !p)}
                    className="min-h-[34px] sm:min-h-[36px] px-2.5 sm:px-3 rounded-full bg-slate-950/65 hover:bg-slate-950/85 border border-white/20 text-white text-[11px] sm:text-xs font-medium inline-flex items-center gap-1.5 backdrop-blur-xs whitespace-nowrap"
                    aria-label={autoPlay ? 'Pause slide rotation' : 'Resume slide rotation'}
                  >
                    {autoPlay ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                    <span className="hidden sm:inline">{autoPlay ? 'Auto' : 'Paused'}</span>
                  </motion.button>
                </div>
              </div>

              {/* Foreground Storytelling & Non-Clipping Side-by-Side CTAs */}
              <motion.div
                initial={false}
                animate={isCurrent ? {opacity: 1, y: 0} : {opacity: 0.75, y: 6}}
                transition={{duration: 0.35, ease: [0.16, 1, 0.3, 1]}}
                className="relative z-10 max-w-7xl w-full mx-auto px-3.5 sm:px-6 py-5 sm:py-9 space-y-4 sm:space-y-5"
              >
                <div className="max-w-2xl space-y-2">
                  <p className="text-[11px] sm:text-xs font-semibold text-orange-200">
                    {slide.kicker}
                  </p>
                  <h1 className="font-display text-xl sm:text-3xl lg:text-[2.25rem] font-extrabold text-white leading-snug tracking-tight text-balance">
                    {slide.title}
                  </h1>
                  <p className="text-xs sm:text-[15px] text-slate-200 leading-relaxed max-w-xl line-clamp-3 sm:line-clamp-none">
                    {slide.subtitle}
                  </p>

                  {slide.impactQuote && (
                    <blockquote className="rounded-xl bg-slate-950/65 border border-white/15 px-3.5 py-2.5 sm:px-4 sm:py-3 text-xs sm:text-sm text-slate-100 backdrop-blur-xs max-w-xl space-y-1">
                      <p className="leading-relaxed">&ldquo;{slide.impactQuote}&rdquo;</p>
                      {slide.impactAuthor && (
                        <footer className="text-[11px] sm:text-xs font-semibold text-[#FED7AA]">
                          {slide.impactAuthor}
                        </footer>
                      )}
                    </blockquote>
                  )}

                  {isVideoSlide && videoPlaying && !slide.videoUrl && (
                    <div className="max-w-sm pt-1 space-y-1">
                      <div className="flex items-center justify-between text-[11px] text-orange-200">
                        <span>
                          Playing Highlight {soundEnabled ? '· Audio Active' : '· Muted'}
                        </span>
                        <span className="tabular-nums">{spotlightProgress}%</span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-white/25 overflow-hidden">
                        <div
                          className="h-full bg-[#F97316] transition-all duration-150"
                          style={{width: `${spotlightProgress}%`}}
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* Crisp Two Side-by-Side CTAs without mobile truncation */}
                <div className="grid grid-cols-2 sm:inline-grid sm:grid-cols-2 gap-2.5 sm:gap-3 max-w-md sm:max-w-none">
                  <motion.button
                    type="button"
                    whileTap={{scale: 0.97}}
                    onClick={() => (onOpenGetStarted ? onOpenGetStarted() : onNavigate('register'))}
                    className="min-h-[46px] inline-flex items-center justify-center gap-1.5 sm:gap-2 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white font-semibold text-xs sm:text-sm px-3 sm:px-6 py-2.5 shadow-lg shadow-orange-950/30 transition-colors whitespace-nowrap"
                  >
                    <UserPlus className="w-4 h-4 shrink-0" />
                    <span className="sm:hidden">Get Started</span>
                    <span className="hidden sm:inline">Get Started / Register</span>
                  </motion.button>
                  <motion.button
                    type="button"
                    whileTap={{scale: 0.97}}
                    onClick={() => onNavigate('login')}
                    className="min-h-[46px] inline-flex items-center justify-center gap-1.5 sm:gap-2 rounded-xl border border-white/30 bg-slate-950/60 hover:bg-slate-950/85 text-white font-semibold text-xs sm:text-sm px-3 sm:px-6 py-2.5 backdrop-blur-xs transition-colors whitespace-nowrap"
                  >
                    <LogIn className="w-4 h-4 text-[#FED7AA] shrink-0" />
                    <span className="sm:hidden">Sign In</span>
                    <span className="hidden sm:inline">Sign In / Login</span>
                  </motion.button>
                </div>
              </motion.div>
            </div>
          );
        })}
      </div>

      {/* Desktop Left / Right Carousel Arrows */}
      <button
        type="button"
        onClick={goPrev}
        aria-label="Previous movement highlight"
        className="hidden md:flex absolute left-4 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-slate-950/65 hover:bg-slate-950/90 border border-white/25 text-white items-center justify-center backdrop-blur-xs transition-colors"
      >
        <ChevronLeft className="w-5 h-5" />
      </button>
      <button
        type="button"
        onClick={goNext}
        aria-label="Next movement highlight"
        className="hidden md:flex absolute right-4 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-slate-950/65 hover:bg-slate-950/90 border border-white/25 text-white items-center justify-center backdrop-blur-xs transition-colors"
      >
        <ChevronRight className="w-5 h-5" />
      </button>

      {/* Bottom Interactive Slide Bar */}
      <div className="relative z-20 border-t border-white/15 bg-slate-950/85 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-3.5 sm:px-6 py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {slides.map((s, idx) => {
              const active = idx === safeIndex;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setIndex(idx)}
                  className={`relative min-h-[34px] px-3 py-1 rounded-lg text-[11px] sm:text-xs font-semibold transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                    active ? 'text-white' : 'text-slate-300 hover:text-white hover:bg-white/10'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="hero-slide-pill"
                      transition={{type: 'spring', stiffness: 420, damping: 32}}
                      className="absolute inset-0 rounded-lg bg-[#F97316] -z-10"
                    />
                  )}
                  <span className="tabular-nums opacity-80">0{idx + 1}</span>
                  <span>{s.category}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-3 text-[11px] sm:text-xs text-slate-300">
            <span className="sm:hidden">Swipe left or right</span>
            <span className="tabular-nums font-medium">
              Slide {safeIndex + 1} / {slides.length}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
};
