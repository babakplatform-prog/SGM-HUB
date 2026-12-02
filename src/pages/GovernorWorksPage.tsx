import React, {useState} from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Building2,
  CheckCircle2,
  GraduationCap,
  HeartPulse,
  Landmark,
  MapPin,
  Route as RoadIcon,
  ShieldCheck,
  UserPlus,
} from 'lucide-react';
import {
  CIVIC_COMPLEX_IMAGE_URL,
  GOVERNOR_PROJECTS,
  GOV_PORTRAIT_EDITORIAL_URL,
  GOV_PROJECT_FLYOVER_URL,
  GOV_PROJECT_HOSPITAL_URL,
  SEVEN_YEAR_MILESTONES,
} from '../data/kwaraConfig';
import type {RouteView} from '../types';
import {ApcLogoMark, KwaraStateLogoMark} from '../components/BrandAssets';
import {PageHeaderBanner} from '../components/PageHeaderBanner';

interface GovernorWorksPageProps {
  onOpenGetStarted: () => void;
  onNavigate: (route: RouteView) => void;
}

export const GovernorWorksPage: React.FC<GovernorWorksPageProps> = ({
  onOpenGetStarted,
  onNavigate,
}) => {
  const [brokenImg, setBrokenImg] = useState<Record<string, boolean>>({});

  return (
    <div className="space-y-12 pb-16">
      <PageHeaderBanner
        imageUrl={GOV_PROJECT_FLYOVER_URL}
        imageAlt="Modern urban flyover and dualized highway delivered across Ilorin"
        kicker="Seven Years of Service (2019 – 2026) · Principal Patron"
        title="H.E. Mallam AbdulRahman AbdulRazaq (CON): Great Works & 7-Year Stewardship"
        description="A comprehensive chronicle of infrastructure renewal, education reform, healthcare delivery, social investment, and grassroots inclusion across all 16 Local Government Areas of Kwara State."
      >
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => onNavigate('leadership')}
            className="min-h-[42px] inline-flex items-center gap-1.5 rounded-xl bg-white/95 hover:bg-white text-[#0F172A] text-xs sm:text-sm font-semibold px-4 py-2 transition-colors"
          >
            <ArrowLeft className="w-4 h-4 text-[#F97316]" />
            <span>Leadership Overview</span>
          </button>
          <button
            type="button"
            onClick={onOpenGetStarted}
            className="min-h-[42px] inline-flex items-center gap-2 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white text-xs sm:text-sm font-semibold px-4 py-2 transition-colors shadow-sm"
          >
            <UserPlus className="w-4 h-4" />
            <span>Get Started</span>
          </button>
        </div>
      </PageHeaderBanner>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-14">
        {/* 1. Great Works Showcase Grid */}
        <section className="space-y-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#E2E8F0] dark:border-slate-800 pb-4">
            <div className="space-y-1 max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-wider text-[#EA580C] dark:text-[#FB923C]">
                Signature Infrastructure &amp; People-Centered Investments
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0F172A] dark:text-white tracking-tight">
                Landmark Projects Completed Across Kwara State
              </h2>
            </div>
            <div className="flex items-center gap-2.5 shrink-0">
              <ApcLogoMark className="w-9 h-9" />
              <KwaraStateLogoMark className="w-9 h-9" />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {GOVERNOR_PROJECTS.map((project) => (
              <article
                key={project.id}
                className="rounded-2xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden shadow-xs flex flex-col"
              >
                <div className="aspect-video w-full bg-slate-900 overflow-hidden">
                  {!brokenImg[project.id] ? (
                    <img
                      src={project.imageUrl}
                      alt={project.title}
                      referrerPolicy="no-referrer"
                      onError={() => setBrokenImg((p) => ({...p, [project.id]: true}))}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-[#F97316] to-[#0F172A]" />
                  )}
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                  <div className="space-y-2">
                    <div className="text-xs font-semibold text-[#EA580C] dark:text-[#FB923C]">
                      {project.sector} · {project.zone}
                    </div>
                    <h3 className="font-display text-lg font-bold text-[#0F172A] dark:text-white leading-snug">
                      {project.title}
                    </h3>
                    <p className="text-sm text-[#475569] dark:text-slate-300 leading-relaxed">
                      {project.summary}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-[#E2E8F0] dark:border-slate-800 flex items-center justify-between gap-2 text-xs">
                    <span className="inline-flex items-center gap-1 text-[#475569] dark:text-slate-400">
                      <MapPin className="w-3.5 h-3.5 text-[#F97316]" />
                      {project.location}
                    </span>
                    <span className="inline-flex items-center gap-1 font-semibold text-[#16A34A] dark:text-emerald-400">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {project.status}
                    </span>
                  </div>
                </div>
              </article>
            ))}
          </div>

          {/* Sector Impact Pillars */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-2">
            {[
              {
                title: 'Roads & Urban Flyovers',
                metric: '600+ km',
                detail: 'Township, inter-community, and rural agrarian feeder roads constructed or rehabilitated across the 3 senatorial zones.',
                icon: RoadIcon,
              },
              {
                title: 'KwaraLEARN & Schools',
                metric: '1,000+ Classrooms',
                detail: 'Restored UBEC partnership, rebuilt basic schools, and introduced digital tablet-assisted instruction for public primary teachers.',
                icon: GraduationCap,
              },
              {
                title: 'Healthcare & Oxygen Plants',
                metric: '16 LGAs Covered',
                detail: 'Upgraded general hospitals, primary health care centres, maternal wards, and state health insurance access.',
                icon: HeartPulse,
              },
              {
                title: 'KWASSIP & Innovation',
                metric: '100,000+ Beneficiaries',
                detail: 'Direct petty-trader support, elder stipends, Ilorin Innovation Hub, Sugar Film Factory, and Garment Manufacturing Hub.',
                icon: Landmark,
              },
            ].map((pillar) => {
              const Icon = pillar.icon;
              return (
                <div
                  key={pillar.title}
                  className="rounded-2xl border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900 p-5 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="w-9 h-9 rounded-xl bg-white dark:bg-slate-800 border border-[#FED7AA] dark:border-slate-700 text-[#F97316] flex items-center justify-center">
                      <Icon className="w-4 h-4" />
                    </span>
                    <span className="font-mono-id text-xs font-bold text-[#EA580C] dark:text-[#FB923C]">
                      {pillar.metric}
                    </span>
                  </div>
                  <h3 className="font-display text-sm font-bold text-[#0F172A] dark:text-white">
                    {pillar.title}
                  </h3>
                  <p className="text-xs text-[#475569] dark:text-slate-400 leading-relaxed">
                    {pillar.detail}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* 2. Comprehensive 7-Year Administration Write-Up (2019–2026) */}
        <section className="rounded-2xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-9 space-y-6">
          <div className="border-b border-[#E2E8F0] dark:border-slate-800 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#EA580C] dark:text-[#FB923C]">
                <BookOpen className="w-3.5 h-3.5" />
                <span>Comprehensive Seven-Year Administration Review (2019 – 2026)</span>
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0F172A] dark:text-white mt-1">
                Seven Years of Quiet, Measurable Transformation in Kwara State
              </h2>
            </div>
          </div>

          <div className="text-sm sm:text-[15px] text-[#475569] dark:text-slate-300 leading-relaxed space-y-5">
            <figure className="sm:float-left sm:mr-7 mb-4 w-full sm:w-72 md:w-80 rounded-2xl overflow-hidden border border-[#FED7AA] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-950 shadow-sm">
              <div className="aspect-[3/4] overflow-hidden">
                {!brokenImg['gov-portrait'] ? (
                  <img
                    src={GOV_PORTRAIT_EDITORIAL_URL}
                    alt="His Excellency Mallam AbdulRahman AbdulRazaq CON, Executive Governor of Kwara State"
                    referrerPolicy="no-referrer"
                    onError={() => setBrokenImg((p) => ({...p, 'gov-portrait': true}))}
                    className="w-full h-full object-cover object-top"
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-[#F97316] to-[#0F172A]" />
                )}
              </div>
              <figcaption className="px-4 py-3 text-xs font-medium text-[#0F172A] dark:text-slate-200 bg-[#FFF7ED]/70 dark:bg-slate-900 border-t border-[#FED7AA] dark:border-slate-800">
                <strong>H.E. Mallam AbdulRahman AbdulRazaq (Sardauna Geri, CON)</strong> — Executive
                Governor of Kwara State &amp; Chairman, Nigeria Governors&apos; Forum.
              </figcaption>
            </figure>

            <p>
              When His Excellency, Mallam AbdulRahman AbdulRazaq (CON), took the oath of office in
              May 2019, Kwara State stood at an urgent inflection point. Public schools were locked
              out of federal UBEC counterpart funding, primary healthcare centres lacked basic
              equipment and steady water supply, civil servants and local government workers faced
              uncertain morale, and critical urban and rural roads had deteriorated across all
              three senatorial districts.
            </p>
            <p>
              Over the past seven years, his administration shifted governance from headline
              rhetoric to disciplined, line-by-line institutional rebuilding. In the first phase
              (2019–2021), the government cleared inherited counterpart arrears to unlock billions of
              naira in basic education grants, introduced competitive open contracting, restored prompt
              salary payments, and began systematic school rehabilitation across Kwara Central, Kwara
              South, and Kwara North.
            </p>
            <p>
              By the middle of his tenure (2021–2023), human capital and rural access took centre
              stage. Through <strong>KwaraLEARN</strong>, public primary school instruction was
              digitized with structured lesson plans and teacher mentorship, dramatically improving
              classroom attendance and foundational literacy. Simultaneously, the{' '}
              <strong>Kwara State Social Investment Programme (KWASSIP)</strong> delivered transparent
              micro-grants and safety nets directly to petty traders, widows, artisans, and aged
              citizens without political gatekeeping.
            </p>

            <figure className="sm:float-right sm:ml-7 my-4 w-full sm:w-72 rounded-2xl overflow-hidden border border-[#E2E8F0] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-950 shadow-sm">
              <div className="aspect-video overflow-hidden">
                {!brokenImg['hosp-wrap'] ? (
                  <img
                    src={GOV_PROJECT_HOSPITAL_URL}
                    alt="Upgraded General Hospital and Medical Innovation Complex"
                    referrerPolicy="no-referrer"
                    onError={() => setBrokenImg((p) => ({...p, 'hosp-wrap': true}))}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-[#009A44] to-[#0F172A]" />
                )}
              </div>
              <figcaption className="px-3.5 py-2.5 text-[11px] font-medium text-[#475569] dark:text-slate-300 border-t border-[#E2E8F0] dark:border-slate-800">
                Modernized healthcare facilities and diagnostic centres across Kwara&apos;s 16 LGAs.
              </figcaption>
            </figure>

            <p>
              Following his decisive re-election mandate in 2023 and into his seventh year in office
              (2023–2026), the administration scaled from stabilization into legacy urban renewal and
              economic diversification. In Ilorin Metropolis, the Tanké and Unity Road grade-separated
              flyovers, multi-lane asphalt arteries, and solar streetlights modernized daily traffic
              flow. Beyond the state capital, agrarian roads across Baruten, Edu, Patigi, Kaiama,
              Ifelodun, Oyun, Offa, and Oke-Ero opened farm-to-market corridors that reduce
              post-harvest losses.
            </p>
            <p>
              Equally historic has been Kwara&apos;s entry into the modern creative and digital
              economy: the <strong>Ilorin Innovation Hub</strong>, the <strong>Visual Arts Centre</strong>,
              the <strong>Sugar Film Factory</strong>, and the <strong>Kwara Garment Factory</strong>{' '}
              now position young Kwarans for tech entrepreneurship, film production, and industrial
              apparel manufacturing—while deliberate gender inclusion placed record numbers of women
              in cabinet and local governance leadership.
            </p>
            <p>
              Today, as the administration consolidates seven years of steady delivery, the Office of
              the Special Adviser on Support Group Mobilization ensures every ward association,
              community cooperative, and volunteer coalition stays transparently connected to this
              ongoing legacy of inclusive development.
            </p>
            <div className="clear-both" />
          </div>
        </section>

        {/* 3. Chronological 7-Year Timeline */}
        <section className="space-y-5">
          <div className="space-y-1">
            <p className="text-xs font-bold uppercase tracking-wider text-[#EA580C] dark:text-[#FB923C]">
              Administration Timeline · 2019 to 2026
            </p>
            <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[#0F172A] dark:text-white">
              Three Phases of Seven-Year Delivery
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {SEVEN_YEAR_MILESTONES.map((item) => (
              <article
                key={item.period}
                className="rounded-2xl border border-[#FED7AA] dark:border-slate-800 bg-[#FFF7ED]/50 dark:bg-slate-900 p-5 sm:p-6 space-y-2.5"
              >
                <div className="font-mono-id text-xs font-bold text-[#EA580C] dark:text-[#FB923C]">
                  {item.period}
                </div>
                <div className="text-xs font-semibold text-[#475569] dark:text-slate-400">
                  {item.phase}
                </div>
                <h3 className="font-display text-base sm:text-lg font-bold text-[#0F172A] dark:text-white leading-snug">
                  {item.headline}
                </h3>
                <p className="text-xs sm:text-sm text-[#475569] dark:text-slate-300 leading-relaxed">
                  {item.details}
                </p>
              </article>
            ))}
          </div>
        </section>

        {/* 4. Bottom Action Strip */}
        <section className="rounded-2xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <img
              src={CIVIC_COMPLEX_IMAGE_URL}
              alt="Kwara State Civic Complex"
              referrerPolicy="no-referrer"
              className="w-14 h-14 rounded-xl object-cover border border-[#E2E8F0] shrink-0 hidden sm:block"
            />
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#16A34A] dark:text-emerald-400">
                <ShieldCheck className="w-4 h-4" />
                <span>Support Continuity &amp; Community Impact</span>
              </div>
              <h3 className="font-display text-base sm:text-lg font-bold text-[#0F172A] dark:text-white">
                Register With Your Ward Support Group Under SGM-Hub
              </h3>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:flex sm:flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onOpenGetStarted}
              className="min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white text-sm font-semibold px-5 py-2.5 transition-colors"
            >
              <UserPlus className="w-4 h-4" />
              <span>Get Started</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('structure')}
              className="min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-800 text-[#0F172A] dark:text-white text-sm font-semibold px-4 py-2.5 transition-colors"
            >
              <Building2 className="w-4 h-4 text-[#F97316]" />
              <span>Explore Chapters</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </section>
      </div>
    </div>
  );
};
