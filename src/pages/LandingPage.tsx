import React, {useMemo, useState} from 'react';
import {AnimatePresence, motion} from 'motion/react';
import {
  ArrowRight,
  Award,
  Building2,
  ChevronRight,
  Layers,
  LogIn,
  MapPin,
  Sparkles,
  UserPlus,
  Users,
} from 'lucide-react';
import {
  GOV_PORTRAIT_EDITORIAL_URL,
  KWARA_LGAS,
  SA_PORTRAIT_EDITORIAL_URL,
} from '../data/kwaraConfig';
import type {
  AdItem,
  Member,
  PublicRegistryStats,
  RouteView,
  SenatorialZone,
  SupportGroup,
} from '../types';
import {AdCarousel} from '../components/AdCarousel';
import {MovementHeroCarousel} from '../components/MovementHeroCarousel';
import {OnboardingShell} from '../components/OnboardingShell';
import {LandingSkeletonLoader} from '../components/SkeletonLoaders';
import {SponsoredBanner} from '../components/SponsoredBanner';

interface LandingPageProps {
  loading?: boolean;
  members: Member[];
  groups: SupportGroup[];
  ads: AdItem[];
  stats?: PublicRegistryStats;
  onOpenOnboardingModal?: () => void;
  onOpenGetStarted: (preselectedLgaId?: string) => void;
  onNavigate: (
    route: RouteView,
    options?: {
      lgaId?: string;
      regMode?: 'referral' | 'search' | 'leader';
      referralCode?: string;
    },
  ) => void;
}

type HomeSectionPage = 'onboarding' | 'leadership' | 'media' | 'chapters';

export const LandingPage: React.FC<LandingPageProps> = ({
  loading = false,
  members,
  groups,
  ads,
  stats,
  onOpenOnboardingModal,
  onOpenGetStarted,
  onNavigate,
}) => {
  const [activePage, setActivePage] = useState<HomeSectionPage>('onboarding');
  const [zoneFilter, setZoneFilter] = useState<'All' | SenatorialZone>('All');
  const [selectedLgaId, setSelectedLgaId] = useState<string>('ilorin-west');

  const homepageAds = useMemo(
    () => ads.filter((a) => a.placement === 'Homepage Carousel' && a.active),
    [ads],
  );

  const totalWards = useMemo(
    () => KWARA_LGAS.reduce((acc, lga) => acc + lga.wards.length, 0),
    [],
  );

  const totalGroupsCount = stats?.totalGroups ?? groups.length;
  const totalMembersCount = stats?.totalMembers ?? members.length;

  const getLgaMemberCount = (lgaId: string) =>
    stats?.lgaMemberCounts?.[lgaId] ??
    members.filter((m) => m.lgaId === lgaId).length;

  const filteredLgas = useMemo(
    () =>
      zoneFilter === 'All'
        ? KWARA_LGAS
        : KWARA_LGAS.filter((l) => l.zone === zoneFilter),
    [zoneFilter],
  );

  const selectedLga = useMemo(
    () => KWARA_LGAS.find((l) => l.id === selectedLgaId) ?? KWARA_LGAS[0],
    [selectedLgaId],
  );

  const selectedLgaGroups = useMemo(
    () => groups.filter((g) => g.lgaId === selectedLga.id),
    [groups, selectedLga.id],
  );

  const selectedLgaMemberCount = getLgaMemberCount(selectedLga.id);

  if (loading) {
    return <LandingSkeletonLoader />;
  }

  return (
    <div className="space-y-8 sm:space-y-12 pb-14">
      {/* 1. Compact Sponsored Banner Strip + Full-Width Background Carousel + Metrics */}
      <div className="border-b border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC]/70 dark:bg-slate-900/50">
        <SponsoredBanner ads={ads} onNavigate={(r) => onNavigate(r)} />
        <MovementHeroCarousel
          ads={ads}
          onOpenGetStarted={() => onOpenGetStarted()}
          onNavigate={onNavigate}
        />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 sm:py-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {[
              {label: 'Kwara State LGAs', value: String(KWARA_LGAS.length), sub: '3 Senatorial Zones'},
              {label: 'Electoral Wards', value: String(totalWards), sub: 'Mapped Grassroots Units'},
              {label: 'Support Groups', value: String(totalGroupsCount), sub: 'Accredited Chapters'},
              {label: 'Verified Members', value: String(totalMembersCount), sub: 'Unique VIN Enforced'},
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-2xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 sm:p-5 transition-colors min-w-0"
              >
                <div className="text-[11px] sm:text-xs font-medium text-[#475569] dark:text-slate-400 truncate">
                  {stat.label}
                </div>
                <div className="font-display text-xl sm:text-2xl font-extrabold text-[#0F172A] dark:text-white mt-1 tabular-nums">
                  {stat.value}
                </div>
                <div className="text-[11px] sm:text-xs text-[#EA580C] dark:text-[#FB923C] font-medium mt-1 truncate">
                  {stat.sub}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 2. Divided Paged Showcase for Easy Access */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 space-y-5 sm:space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-[#EA580C] dark:text-[#FB923C]">
              Easy Section Access · Divided Pages
            </p>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#0F172A] dark:text-white tracking-tight">
              Explore SGM-Hub Step by Step
            </h2>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0 pb-1">
            {(
              [
                {id: 'onboarding', label: '1. Onboarding Guide'},
                {id: 'leadership', label: '2. Leadership & Mandate'},
                {id: 'media', label: '3. Adverts & Media'},
                {id: 'chapters', label: '4. 16-LGA Chapters'},
              ] as const
            ).map((tab) => {
              const active = activePage === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActivePage(tab.id)}
                  className={`relative min-h-[42px] px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'text-white'
                      : 'bg-[#F8FAFC] dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 text-[#475569] dark:text-slate-300 hover:border-[#FED7AA] hover:text-[#0F172A] dark:hover:text-white'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="landing-section-pill"
                      transition={{type: 'spring', stiffness: 380, damping: 32}}
                      className="absolute inset-0 rounded-xl bg-[#F97316] shadow-xs"
                    />
                  )}
                  <span className="relative z-10">{tab.label}</span>
                </button>
              );
            })}

            {onOpenOnboardingModal && (
              <button
                type="button"
                onClick={onOpenOnboardingModal}
                className="min-h-[42px] inline-flex items-center gap-1.5 px-3 text-xs font-semibold text-[#EA580C] dark:text-[#FB923C] hover:underline whitespace-nowrap shrink-0"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Full-Screen Intro</span>
              </button>
            )}
          </div>
        </div>

        <AnimatePresence mode="wait">
          {activePage === 'onboarding' && (
            <motion.div
              key="tab-onboarding"
              initial={{opacity: 0, y: 8}}
              animate={{opacity: 1, y: 0}}
              exit={{opacity: 0, y: -6}}
              transition={{duration: 0.18}}
            >
              <OnboardingShell
                variant="inline"
                onOpenGetStarted={() => onOpenGetStarted()}
                onNavigate={(r) => onNavigate(r)}
              />
            </motion.div>
          )}

          {activePage === 'leadership' && (
            <motion.div
              key="tab-leadership"
              initial={{opacity: 0, y: 8}}
              animate={{opacity: 1, y: 0}}
              exit={{opacity: 0, y: -6}}
              transition={{duration: 0.18}}
              className="space-y-5"
            >
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-stretch">
                <article className="rounded-2xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 flex flex-col justify-between gap-4">
                  <div className="flex items-start gap-4">
                    <img
                      src={GOV_PORTRAIT_EDITORIAL_URL}
                      alt="His Excellency Mallam AbdulRahman AbdulRazaq CON"
                      referrerPolicy="no-referrer"
                      className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover object-top border border-[#FED7AA] shrink-0 bg-slate-100"
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[#EA580C] dark:text-[#FB923C]">
                        Principal Patron &amp; Leader
                      </div>
                      <h3 className="font-display text-base sm:text-lg font-bold text-[#0F172A] dark:text-white mt-0.5 leading-snug">
                        His Excellency, Mallam AbdulRahman AbdulRazaq (Sardauna Geri, CON)
                      </h3>
                      <p className="text-xs sm:text-sm font-medium text-[#475569] dark:text-slate-400 mt-0.5">
                        Executive Governor of Kwara State
                      </p>
                    </div>
                  </div>
                  <div className="space-y-3 pt-4 border-t border-[#E2E8F0] dark:border-slate-800">
                    <p className="text-sm text-[#475569] dark:text-slate-300 leading-relaxed">
                      Championing landmark road flyovers, general hospital upgrades, KwaraLEARN basic
                      education reform, and active grassroots participation across all 16 LGAs.
                    </p>
                    <button
                      type="button"
                      onClick={() => onNavigate('governor-works')}
                      className="min-h-[40px] inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#EA580C] dark:text-[#FB923C] hover:underline"
                    >
                      <span>Read More: 7 Years of Service &amp; Great Works</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </article>

                <article className="rounded-2xl border border-[#FED7AA] dark:border-orange-900/60 bg-[#FFF7ED]/45 dark:bg-slate-900 p-5 sm:p-6 flex flex-col justify-between gap-4">
                  <div className="flex items-start gap-4">
                    <img
                      src={SA_PORTRAIT_EDITORIAL_URL}
                      alt="Hon. Ibrahim Kehinde MAGAJI, Special Adviser"
                      referrerPolicy="no-referrer"
                      className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover object-top border border-[#FED7AA] shrink-0 bg-slate-100"
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[#EA580C] dark:text-[#FB923C]">
                        Office of the Special Adviser
                      </div>
                      <h3 className="font-display text-base sm:text-lg font-bold text-[#0F172A] dark:text-white mt-0.5 leading-snug">
                        Hon. Ibrahim Kehinde MAGAJI
                      </h3>
                      <p className="text-xs sm:text-sm font-medium text-[#475569] dark:text-slate-400 mt-0.5">
                        Special Adviser on Support Group Mobilization, Kwara State
                      </p>
                    </div>
                  </div>
                  <div className="space-y-3 pt-4 border-t border-[#FED7AA]/70 dark:border-slate-800">
                    <p className="text-sm text-[#475569] dark:text-slate-300 leading-relaxed">
                      Harmonizing grassroots associations, enforcing clean single-VIN membership
                      records, equipping Group Leaders, and delivering dual-emblem ID passes.
                    </p>
                    <button
                      type="button"
                      onClick={() => onNavigate('leadership')}
                      className="min-h-[40px] inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#EA580C] dark:text-[#FB923C] hover:underline"
                    >
                      <span>View Full SA Mandate &amp; Biography</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </article>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => onNavigate('leadership')}
                  className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border border-[#FED7AA] dark:border-orange-800 bg-[#FFF7ED] dark:bg-orange-950/35 px-4 py-2 text-xs sm:text-sm font-semibold text-[#EA580C] dark:text-[#FB923C] hover:bg-[#FED7AA]/40 transition-colors"
                >
                  <Award className="w-4 h-4 shrink-0" />
                  <span>View Full Leadership Page &amp; Biographies</span>
                  <ChevronRight className="w-4 h-4 shrink-0" />
                </button>
              </div>
            </motion.div>
          )}

          {activePage === 'media' && (
            <motion.div
              key="tab-media"
              initial={{opacity: 0, y: 8}}
              animate={{opacity: 1, y: 0}}
              exit={{opacity: 0, y: -6}}
              transition={{duration: 0.18}}
              className="space-y-4"
            >
              <AdCarousel ads={homepageAds} onNavigate={(r) => onNavigate(r)} />
            </motion.div>
          )}

          {activePage === 'chapters' && (
            <motion.div
              key="tab-chapters"
              initial={{opacity: 0, y: 8}}
              animate={{opacity: 1, y: 0}}
              exit={{opacity: 0, y: -6}}
              transition={{duration: 0.18}}
              className="space-y-6"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  {
                    step: '01. Local Government Area',
                    count: '16 LGAs',
                    desc: 'Spanning Kwara Central, Kwara South, and Kwara North senatorial districts.',
                    icon: MapPin,
                  },
                  {
                    step: '02. Electoral Ward',
                    count: `${totalWards} Wards`,
                    desc: 'Community-level ward coordination desks ensuring total geographic coverage.',
                    icon: Building2,
                  },
                  {
                    step: '03. Primary Support Group',
                    count: `${totalGroupsCount} Active Groups`,
                    desc: 'Accredited grassroots chapters verified by the Office of the Special Adviser.',
                    icon: Layers,
                  },
                  {
                    step: '04. Verified Member',
                    count: `${totalMembersCount} Records`,
                    desc: 'One unique Voter VIN per citizen, issued a KW-SGM Digital ID card.',
                    icon: Users,
                  },
                ].map((tier) => {
                  const Icon = tier.icon;
                  return (
                    <div
                      key={tier.step}
                      className="rounded-2xl border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900 p-4 sm:p-5 space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="w-9 h-9 rounded-xl bg-white dark:bg-slate-800 border border-[#FED7AA] dark:border-slate-700 text-[#F97316] flex items-center justify-center">
                          <Icon className="w-4 h-4" />
                        </span>
                        <span className="font-mono-id text-xs font-bold text-[#EA580C] dark:text-[#FB923C] tabular-nums">
                          {tier.count}
                        </span>
                      </div>
                      <h3 className="font-display text-sm font-bold text-[#0F172A] dark:text-white">
                        {tier.step}
                      </h3>
                      <p className="text-xs text-[#475569] dark:text-slate-400 leading-relaxed">
                        {tier.desc}
                      </p>
                    </div>
                  );
                })}
              </div>

              <div className="rounded-2xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-6 space-y-5 sm:space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E2E8F0] dark:border-slate-800 pb-4">
                  <h3 className="font-display text-base sm:text-lg font-bold text-[#0F172A] dark:text-white">
                    Explore by Senatorial Zone &amp; LGA
                  </h3>
                  <div className="flex items-center gap-1 p-1 rounded-xl bg-[#F8FAFC] dark:bg-slate-950 border border-[#E2E8F0] dark:border-slate-800 overflow-x-auto no-scrollbar">
                    {(['All', 'Kwara Central', 'Kwara South', 'Kwara North'] as const).map((zone) => (
                      <button
                        key={zone}
                        type="button"
                        onClick={() => setZoneFilter(zone)}
                        className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                          zoneFilter === zone
                            ? 'bg-[#F97316] text-white shadow-xs'
                            : 'text-[#475569] dark:text-slate-300 hover:text-[#0F172A] dark:hover:text-white'
                        }`}
                      >
                        {zone === 'All' ? 'All 16 LGAs' : zone}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-start">
                  <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                    {filteredLgas.map((lga) => {
                      const lgaMemberCount = getLgaMemberCount(lga.id);
                      const lgaGroupCount = groups.filter((g) => g.lgaId === lga.id).length;
                      const isSelected = lga.id === selectedLga.id;
                      return (
                        <button
                          key={lga.id}
                          type="button"
                          onClick={() => setSelectedLgaId(lga.id)}
                          className={`min-w-0 min-h-[58px] text-left rounded-xl p-3 border transition-colors ${
                            isSelected
                              ? 'border-[#F97316] bg-[#FFF7ED] dark:bg-orange-950/35'
                              : 'border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-950/60 hover:border-[#FED7AA] hover:bg-[#FFF7ED]/30 dark:hover:bg-slate-800'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1 min-w-0">
                            <span className="font-display text-xs sm:text-sm font-bold text-[#0F172A] dark:text-white truncate">
                              {lga.name}
                            </span>
                            <span className="font-mono-id text-[10px] sm:text-[11px] font-semibold text-[#EA580C] dark:text-[#FB923C] shrink-0">
                              {lga.code}
                            </span>
                          </div>
                          <div className="text-[10px] sm:text-[11px] text-[#475569] dark:text-slate-400 mt-1 tabular-nums truncate">
                            {lga.wards.length} Wards · {lgaGroupCount} Grp · {lgaMemberCount} Mem
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  <div className="lg:col-span-5 rounded-2xl border border-[#FED7AA] dark:border-slate-700 bg-[#FFF7ED]/50 dark:bg-slate-950/80 p-4 sm:p-5 space-y-4">
                    <div>
                      <div className="text-xs font-semibold text-[#EA580C] dark:text-[#FB923C]">
                        {selectedLga.zone}
                      </div>
                      <h4 className="font-display text-lg sm:text-xl font-extrabold text-[#0F172A] dark:text-white">
                        {selectedLga.name} LGA
                      </h4>
                      <p className="text-xs text-[#475569] dark:text-slate-400 mt-0.5 tabular-nums">
                        Code: {selectedLga.code} · {selectedLga.wards.length} Wards ·{' '}
                        {selectedLgaGroups.length} Support Groups · {selectedLgaMemberCount} Members
                      </p>
                    </div>

                    <div>
                      <div className="text-xs font-semibold text-[#0F172A] dark:text-slate-200 mb-1.5">
                        Recognized Wards in {selectedLga.name}
                      </div>
                      <p className="text-xs text-[#475569] dark:text-slate-400 leading-relaxed">
                        {selectedLga.wards.join(' · ')}
                      </p>
                    </div>

                    <div>
                      <div className="text-xs font-semibold text-[#0F172A] dark:text-slate-200 mb-1.5">
                        Active Support Groups
                      </div>
                      {selectedLgaGroups.length > 0 ? (
                        <ul className="space-y-2">
                          {selectedLgaGroups.map((g) => (
                            <li
                              key={g.id}
                              className="rounded-xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 px-3 py-2 text-xs"
                            >
                              <div className="font-semibold text-[#0F172A] dark:text-white">{g.name}</div>
                              <div className="text-[#475569] dark:text-slate-400 mt-0.5">
                                Ward: {g.ward} · Leader: {g.coordinatorName}
                              </div>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-xs text-[#475569] dark:text-slate-400 bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl p-3">
                          Ward leaders in {selectedLga.name} are onboarding new support groups. Register
                          directly to assign your ward unit.
                        </p>
                      )}
                    </div>

                    <motion.button
                      whileTap={{scale: 0.985}}
                      type="button"
                      onClick={() => onOpenGetStarted(selectedLga.id)}
                      className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white text-sm font-semibold transition-colors"
                    >
                      <span>Get Started in {selectedLga.name}</span>
                      <ArrowRight className="w-4 h-4" />
                    </motion.button>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </section>

      {/* 3. Final Primary CTA Block — Content Stops Cleanly Here Before Full Footer */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="rounded-2xl border border-[#FED7AA] dark:border-orange-900/60 bg-gradient-to-r from-[#FFF7ED] via-white to-[#FFF7ED]/60 dark:from-slate-900 dark:via-slate-900 dark:to-slate-950 p-5 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-5 sm:gap-6">
          <div className="space-y-1.5 max-w-xl">
            <p className="text-xs font-bold uppercase tracking-wider text-[#EA580C] dark:text-[#FB923C]">
              Ready to Participate
            </p>
            <h2 className="font-display text-lg sm:text-2xl font-extrabold text-[#0F172A] dark:text-white">
              Join a Recognized Ward Support Group or Lead Your Chapter
            </h2>
            <p className="text-sm text-[#475569] dark:text-slate-300">
              Select your Local Government, review the mandate consent, and receive your dual-logo
              KW-SGM Digital Membership Card in minutes.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:flex items-center gap-3 shrink-0">
            <motion.button
              whileTap={{scale: 0.98}}
              type="button"
              onClick={() => onOpenGetStarted()}
              className="min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white text-sm font-bold px-5 py-2.5 shadow-sm transition-colors whitespace-nowrap"
            >
              <UserPlus className="w-4 h-4 shrink-0" />
              <span>Get Started</span>
            </motion.button>
            <motion.button
              whileTap={{scale: 0.98}}
              type="button"
              onClick={() => onNavigate('login')}
              className="min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-[#FFF7ED] dark:hover:bg-slate-700 text-[#0F172A] dark:text-white text-sm font-semibold px-5 py-2.5 transition-colors whitespace-nowrap"
            >
              <LogIn className="w-4 h-4 text-[#F97316] shrink-0" />
              <span>Sign In / Portal</span>
            </motion.button>
          </div>
        </div>
      </section>
    </div>
  );
};
