import React, {useState} from 'react';
import {
  Award,
  ChevronLeft,
  ChevronRight,
  IdCard,
  LogIn,
  MapPin,
  ShieldCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  AD_DIGITAL_PASS_IMAGE_URL,
  BG_ONBOARDING_EMPOWERMENT,
  BG_ONBOARDING_UNITY,
  CIVIC_COMPLEX_IMAGE_URL,
} from '../data/kwaraConfig';
import type {RouteView} from '../types';

interface OnboardingPageItem {
  id: string;
  pageLabel: string;
  step: string;
  kicker: string;
  title: string;
  description: string;
  imageUrl: string;
  icon: React.ComponentType<{className?: string}>;
  highlights: string[];
  quickAccessRoute?: RouteView;
  quickAccessLabel?: string;
}

const ONBOARDING_PAGES: OnboardingPageItem[] = [
  {
    id: 'page-mission',
    pageLabel: '1. Mission',
    step: 'Page 1 of 4',
    kicker: 'SA Office Mission & Purpose',
    title: 'Join Easily With Your Name & Voter Card',
    description:
      'Support Group Mobilization unites verified community members across Kwara State. Tap Get Started below, pick your Local Government, confirm consent, and join in two simple steps.',
    imageUrl: BG_ONBOARDING_UNITY,
    icon: ShieldCheck,
    highlights: [
      'Built for simple access on any mobile phone',
      'One Voter Card (VIN) keeps records clean and trusted',
    ],
    quickAccessRoute: 'about',
    quickAccessLabel: 'Read Full SA Mission & Vision',
  },
  {
    id: 'page-groups',
    pageLabel: '2. Support Groups',
    step: 'Page 2 of 4',
    kicker: '16 LGAs · 193 Electoral Wards',
    title: 'Connect With Accredited Chapters in Your Ward',
    description:
      'Whether joining as a citizen member or registering as a Group Leader, every chapter is mapped from Local Government down to your exact Ward for transparent representation.',
    imageUrl: BG_ONBOARDING_EMPOWERMENT,
    icon: Users,
    highlights: [
      'Automatic Ward loading when you choose your LGA',
      'Direct coordination between Group Leaders and the SA Office',
    ],
    quickAccessRoute: 'structure',
    quickAccessLabel: 'Explore 16-LGA Chapters',
  },
  {
    id: 'page-idcard',
    pageLabel: '3. Digital ID',
    step: 'Page 3 of 4',
    kicker: 'Dual-Emblem Official Pass',
    title: 'Receive Your Support Group & APC Digital ID Card',
    description:
      'Immediately after registration, your official KW-SGM Digital Membership Card displays both your Support Group logo and the APC emblem. Save or print it anytime from your Portal.',
    imageUrl: AD_DIGITAL_PASS_IMAGE_URL,
    icon: IdCard,
    highlights: [
      'Shows both your Support Group emblem & APC logo',
      'One-tap PNG download & print support on your phone',
    ],
    quickAccessRoute: 'login',
    quickAccessLabel: 'Open Member / Leader Portal',
  },
  {
    id: 'page-leadership',
    pageLabel: '4. Leadership',
    step: 'Page 4 of 4',
    kicker: 'Governance & Delivered Projects',
    title: 'Anchored by Visionary State Leadership',
    description:
      'Explore landmark infrastructure projects delivered by H.E. Mallam AbdulRahman AbdulRazaq (CON) alongside the grassroots mobilization mandate led by Hon. Ibrahim Kehinde MAGAJI.',
    imageUrl: CIVIC_COMPLEX_IMAGE_URL,
    icon: Award,
    highlights: [
      'Flyovers, upgraded hospitals & rural road networks',
      'Dedicated Leadership showcase with biographies & projects',
    ],
    quickAccessRoute: 'leadership',
    quickAccessLabel: 'Visit Leadership & Projects Page',
  },
];

interface OnboardingShellProps {
  variant?: 'modal' | 'inline';
  onOpenGetStarted: () => void;
  onNavigate: (route: RouteView) => void;
  onClose?: () => void;
}

export const OnboardingShell: React.FC<OnboardingShellProps> = ({
  variant = 'inline',
  onOpenGetStarted,
  onNavigate,
  onClose,
}) => {
  const [pageIndex, setPageIndex] = useState(0);
  const [broken, setBroken] = useState<Record<string, boolean>>({});

  const safeIndex = pageIndex % ONBOARDING_PAGES.length;
  const activePage = ONBOARDING_PAGES[safeIndex];
  const Icon = activePage.icon;

  const prev = () =>
    setPageIndex((i) => (i - 1 + ONBOARDING_PAGES.length) % ONBOARDING_PAGES.length);
  const next = () => setPageIndex((i) => (i + 1) % ONBOARDING_PAGES.length);

  const shellContent = (
    <div
      aria-label="SGM-Hub Divided Onboarding Pages"
      className={`relative overflow-hidden rounded-2xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 shadow-lg ${
        variant === 'modal' ? 'w-full max-w-3xl mx-auto' : 'w-full'
      }`}
    >
      {/* Divided Page Access Tabs */}
      <div className="border-b border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-950 px-3 sm:px-5 py-2.5 flex items-center justify-between gap-2 overflow-x-auto">
        <div className="flex items-center gap-1.5">
          {ONBOARDING_PAGES.map((pg, idx) => {
            const active = idx === safeIndex;
            return (
              <button
                key={pg.id}
                type="button"
                onClick={() => setPageIndex(idx)}
                className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#F97316] text-white shadow-xs'
                    : 'bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 text-[#475569] dark:text-slate-300 hover:border-[#FED7AA] hover:text-[#0F172A] dark:hover:text-white'
                }`}
              >
                {pg.pageLabel}
              </button>
            );
          })}
        </div>

        {variant === 'modal' && onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close onboarding guide"
            className="min-h-[34px] min-w-[34px] rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800 text-[#0F172A] dark:text-white flex items-center justify-center shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Active Onboarding Page Visual Hero */}
      <div className="relative h-52 sm:h-64 bg-[#0F172A] overflow-hidden">
        {!broken[activePage.id] ? (
          <img
            src={activePage.imageUrl}
            alt={activePage.title}
            referrerPolicy="no-referrer"
            onError={() => setBroken((b) => ({...b, [activePage.id]: true}))}
            className="w-full h-full object-cover"
          />
        ) : (
          <div
            aria-hidden="true"
            className="w-full h-full bg-gradient-to-br from-[#F97316] to-[#0F172A]"
          />
        )}

        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-slate-950/92 via-slate-950/55 to-slate-950/20"
        />

        <div className="absolute inset-x-0 bottom-0 p-4 sm:p-6 flex items-end justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#FED7AA]">
              <Icon className="w-4 h-4" />
              <span>
                {activePage.step} · {activePage.kicker}
              </span>
            </div>
            <h3 className="font-display text-lg sm:text-2xl font-extrabold text-white leading-snug text-balance">
              {activePage.title}
            </h3>
          </div>
        </div>

        <button
          type="button"
          onClick={prev}
          aria-label="Previous onboarding page"
          className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-slate-950/65 hover:bg-slate-950/90 border border-white/20 text-white flex items-center justify-center transition-colors"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={next}
          aria-label="Next onboarding page"
          className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-slate-950/65 hover:bg-slate-950/90 border border-white/20 text-white flex items-center justify-center transition-colors"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* Page Body — Stops Cleanly at the Primary CTA Buttons */}
      <div className="p-5 sm:p-6 space-y-5">
        <p className="text-sm sm:text-[15px] text-[#0F172A] dark:text-slate-200 leading-relaxed font-medium">
          {activePage.description}
        </p>

        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {activePage.highlights.map((item) => (
            <li
              key={item}
              className="rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-950/70 px-3.5 py-2.5 text-xs text-[#0F172A] dark:text-slate-200 font-medium leading-snug"
            >
              ✓ {item}
            </li>
          ))}
        </ul>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E2E8F0] dark:border-slate-800 pt-3.5">
          {activePage.quickAccessRoute && activePage.quickAccessLabel ? (
            <button
              type="button"
              onClick={() => {
                onClose?.();
                onNavigate(activePage.quickAccessRoute!);
              }}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#EA580C] dark:text-[#FB923C] hover:underline"
            >
              <MapPin className="w-3.5 h-3.5" />
              <span>{activePage.quickAccessLabel} →</span>
            </button>
          ) : (
            <span />
          )}

          <div className="flex items-center gap-2 ml-auto">
            <button
              type="button"
              onClick={prev}
              className="text-xs font-semibold text-[#475569] dark:text-slate-400 hover:text-[#0F172A] dark:hover:text-white px-2 py-1"
            >
              ← Prev
            </button>
            <button
              type="button"
              onClick={next}
              className="text-xs font-semibold text-[#EA580C] dark:text-[#FB923C] hover:underline px-2 py-1"
            >
              Next ({safeIndex + 1}/{ONBOARDING_PAGES.length}) →
            </button>
          </div>
        </div>

        {/* Content Stops Cleanly at Primary CTA Buttons */}
        <div className="grid grid-cols-2 gap-3 pt-1">
          <button
            type="button"
            onClick={() => {
              onClose?.();
              onOpenGetStarted();
            }}
            className="min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white text-xs sm:text-sm font-bold px-3 sm:px-5 py-2.5 shadow-sm transition-colors whitespace-nowrap"
          >
            <UserPlus className="w-4 h-4 shrink-0" />
            <span className="truncate">Get Started</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onClose?.();
              onNavigate('login');
            }}
            className="min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-800 hover:bg-[#FFF7ED] dark:hover:bg-slate-700 hover:border-[#FED7AA] text-[#0F172A] dark:text-white text-xs sm:text-sm font-semibold px-3 sm:px-5 py-2.5 transition-colors whitespace-nowrap"
          >
            <LogIn className="w-4 h-4 text-[#F97316] shrink-0" />
            <span className="truncate">Sign In / Login</span>
          </button>
        </div>
      </div>
    </div>
  );

  if (variant === 'modal') {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Welcome to SGM-Hub"
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm animate-page-enter no-print overflow-y-auto"
      >
        {shellContent}
      </div>
    );
  }

  return shellContent;
};
