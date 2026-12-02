import React, {useState} from 'react';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Compass,
  HeartHandshake,
  Landmark,
  MapPin,
  ShieldCheck,
  UserPlus,
} from 'lucide-react';
import {
  CIVIC_COMPLEX_IMAGE_URL,
  GOVERNOR_PROJECTS,
  GOV_PORTRAIT_EDITORIAL_URL,
  GOV_PROJECT_FLYOVER_URL,
  SA_PORTRAIT_EDITORIAL_URL,
} from '../data/kwaraConfig';
import type {RouteView} from '../types';
import {ApcLogoMark, KwaraStateLogoMark} from '../components/BrandAssets';
import {PageHeaderBanner} from '../components/PageHeaderBanner';

interface LeadershipPageProps {
  onOpenGetStarted: () => void;
  onNavigate: (route: RouteView) => void;
}

export const LeadershipPage: React.FC<LeadershipPageProps> = ({
  onOpenGetStarted,
  onNavigate,
}) => {
  const [brokenImg, setBrokenImg] = useState<Record<string, boolean>>({});

  return (
    <div className="space-y-12 pb-16">
      <PageHeaderBanner
        imageUrl={CIVIC_COMPLEX_IMAGE_URL}
        imageAlt="Kwara State Civic Complex in Ilorin"
        kicker="State Leadership, Completed Projects & Mandate"
        title="Leadership Driving Grassroots Renewal Across Kwara"
        description="Explore flagship infrastructure and social investments under His Excellency, Mallam AbdulRahman AbdulRazaq (CON), alongside the civic mobilization mandate of Special Adviser Hon. Ibrahim Kehinde MAGAJI."
      >
        <button
          type="button"
          onClick={onOpenGetStarted}
          className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white text-sm font-semibold px-5 py-2.5 shadow-sm transition-colors whitespace-nowrap"
        >
          <UserPlus className="w-4 h-4" />
          <span>Get Started</span>
        </button>
      </PageHeaderBanner>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-14">
        {/* 1. Projects Completed by the Governor */}
        <section className="space-y-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#E2E8F0] dark:border-slate-800 pb-4">
            <div className="space-y-1 max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-wider text-[#EA580C] dark:text-[#FB923C]">
                Delivered Development Projects
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0F172A] dark:text-white tracking-tight">
                Landmark Projects Delivered by the Governor
              </h2>
              <p className="text-sm text-[#475569] dark:text-slate-300">
                Visible investments in road infrastructure, public healthcare, education, and civic
                innovation touching all 16 Local Government Areas.
              </p>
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
        </section>

        {/* 2. Governor's Biography with Images Wrapped in Text */}
        <section className="rounded-2xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 space-y-5">
          <div className="border-b border-[#E2E8F0] dark:border-slate-800 pb-4">
            <p className="text-xs font-bold uppercase tracking-wider text-[#EA580C] dark:text-[#FB923C]">
              Principal Patron · Executive Profile
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0F172A] dark:text-white mt-1">
              His Excellency, Mallam AbdulRahman AbdulRazaq (Sardauna Geri, CON)
            </h2>
            <p className="text-sm font-medium text-[#475569] dark:text-slate-400 mt-0.5">
              Executive Governor of Kwara State &amp; Chairman, Nigeria Governors&apos; Forum
            </p>
          </div>

          {/* Editorial Text-Wrap Float Layout */}
          <div className="text-sm sm:text-[15px] text-[#475569] dark:text-slate-300 leading-relaxed space-y-4 clearfix">
            <figure className="sm:float-left sm:mr-7 mb-4 w-full sm:w-72 md:w-80 rounded-2xl overflow-hidden border border-[#FED7AA] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-950 shadow-sm">
              <div className="aspect-[3/4] overflow-hidden">
                {!brokenImg['gov-bio'] ? (
                  <img
                    src={GOV_PORTRAIT_EDITORIAL_URL}
                    alt="His Excellency Mallam AbdulRahman AbdulRazaq CON, Executive Governor of Kwara State"
                    referrerPolicy="no-referrer"
                    onError={() => setBrokenImg((p) => ({...p, 'gov-bio': true}))}
                    className="w-full h-full object-cover object-top"
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-[#F97316] to-[#0F172A]" />
                )}
              </div>
              <figcaption className="px-4 py-2.5 text-xs font-medium text-[#0F172A] dark:text-slate-200 bg-[#FFF7ED]/70 dark:bg-slate-900 border-t border-[#FED7AA] dark:border-slate-800">
                His Excellency, Mallam AbdulRahman AbdulRazaq (CON) — Executive Governor of Kwara State.
              </figcaption>
            </figure>

            <p>
              Born into a distinguished legal and public-service family in Ilorin, Mallam
              AbdulRahman AbdulRazaq built a steady career in enterprise, community philanthropy,
              and civic advocacy before assuming office as the Executive Governor of Kwara State in
              May 2019 and winning a decisive renewal of mandate in 2023.
            </p>
            <p>
              Guided by the philosophy of rebuilding foundational public institutions, his
              administration cleared years of salary and counterpart-funding backlogs, revitalized
              basic education through KwaraLEARN, upgraded general hospitals across the three
              senatorial districts, and opened rural feeder corridors connecting farming wards to
              regional markets.
            </p>

            <figure className="sm:float-right sm:ml-7 my-4 w-full sm:w-64 rounded-2xl overflow-hidden border border-[#E2E8F0] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-950 shadow-sm">
              <div className="aspect-video overflow-hidden">
                {!brokenImg['gov-bio-infra'] ? (
                  <img
                    src={GOV_PROJECT_FLYOVER_URL}
                    alt="Completed urban road and flyover renewal project"
                    referrerPolicy="no-referrer"
                    onError={() => setBrokenImg((p) => ({...p, 'gov-bio-infra': true}))}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-[#009A44] to-[#0F172A]" />
                )}
              </div>
              <figcaption className="px-3.5 py-2 text-[11px] font-medium text-[#475569] dark:text-slate-300 border-t border-[#E2E8F0] dark:border-slate-800">
                Urban renewal &amp; solar-lit corridor expansions transforming daily mobility.
              </figcaption>
            </figure>

            <p>
              In recognition of his broad-based consensus leadership, fellow state governors
              elected him Chairman of the Nigeria Governors&apos; Forum (NGF), while he holds the
              national honour of Commander of the Order of the Niger (CON) and the traditional title
              of Sardauna Geri.
            </p>
            <p>
              Within Kwara State, he continues to champion youth digital literacy through the
              Ilorin Innovation Hub, women&apos;s social protection via the Kwara State Social
              Investment Programme (KWASSIP), and transparent ward-level citizen engagement anchored
              through recognized grassroots support groups.
            </p>
            <div className="pt-1">
              <button
                type="button"
                onClick={() => onNavigate('governor-works')}
                className="min-h-[42px] inline-flex items-center gap-2 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white text-xs sm:text-sm font-semibold px-4 py-2 transition-colors"
              >
                <span>Read More: Full 7-Year Administration &amp; Works Report</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
            <div className="clear-both" />
          </div>
        </section>

        {/* 3. Special Adviser's Biography */}
        <section className="rounded-2xl border border-[#FED7AA] dark:border-orange-900/60 bg-[#FFF7ED]/35 dark:bg-slate-900 p-6 sm:p-8 space-y-5">
          <div className="border-b border-[#FED7AA]/70 dark:border-slate-800 pb-4">
            <p className="text-xs font-bold uppercase tracking-wider text-[#EA580C] dark:text-[#FB923C]">
              Office of the Special Adviser · Grassroots Mobilization
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0F172A] dark:text-white mt-1">
              Hon. Ibrahim Kehinde MAGAJI
            </h2>
            <p className="text-sm font-medium text-[#475569] dark:text-slate-400 mt-0.5">
              Special Adviser on Support Group Mobilization to the Kwara State Governor
            </p>
          </div>

          <div className="text-sm sm:text-[15px] text-[#475569] dark:text-slate-300 leading-relaxed space-y-4">
            <figure className="sm:float-right sm:ml-7 mb-4 w-full sm:w-72 md:w-80 rounded-2xl overflow-hidden border border-[#FED7AA] dark:border-slate-700 bg-white dark:bg-slate-950 shadow-sm">
              <div className="aspect-[3/4] overflow-hidden">
                {!brokenImg['sa-bio'] ? (
                  <img
                    src={SA_PORTRAIT_EDITORIAL_URL}
                    alt="Special Adviser engaging directly with community coordinators and ward leaders"
                    referrerPolicy="no-referrer"
                    onError={() => setBrokenImg((p) => ({...p, 'sa-bio': true}))}
                    className="w-full h-full object-cover object-top"
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-[#F97316] to-[#EA580C]" />
                )}
              </div>
              <figcaption className="px-4 py-2.5 text-xs font-medium text-[#0F172A] dark:text-slate-200 bg-white dark:bg-slate-900 border-t border-[#FED7AA] dark:border-slate-800">
                Direct ward-level engagement uniting community groups across all 16 LGAs.
              </figcaption>
            </figure>

            <p>
              Hon. Ibrahim Kehinde MAGAJI serves as the Special Adviser on Support Group
              Mobilization to the Executive Governor of Kwara State. Widely respected for his
              door-to-door grassroots organizing and consensus building, his office serves as the
              official bridge between accredited community associations, volunteer coalitions, and
              the Kwara State Government.
            </p>
            <p>
              Under his stewardship, the Office of the Special Adviser launched the SGM-Hub Digital
              Registry to replace fragmented paper registers with an auditable, single-VIN
              membership system across all 16 Local Government Areas and 193 electoral wards.
            </p>
            <p>
              His core priorities include accrediting authentic community groups, equipping Group
              Leaders with instant referral tools and ward rosters, issuing verifiable Digital
              Membership Cards featuring both Association and APC emblems, and ensuring feedback
              from artisans, market women, farmers, and youth directly informs state outreach.
            </p>
            <div className="clear-both" />
          </div>
        </section>

        {/* 4. Relevant Governance Pillars & Senatorial Coverage */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {[
            {
              title: 'Kwara Central Synergy',
              desc: 'Coordinating urban associations, youth tech hubs, and market cooperatives across Ilorin West, Ilorin East, Ilorin South, and Asa.',
              icon: Landmark,
            },
            {
              title: 'Kwara South Heritage & Enterprise',
              desc: 'Connecting artisan guilds, education alumni, and stakeholder forums across Offa, Oyun, Ifelodun, Irepodun, Isin, Ekiti, and Oke-Ero.',
              icon: HeartHandshake,
            },
            {
              title: 'Kwara North Agrarian Frontiers',
              desc: 'Mobilizing farming cooperatives, border communities, and ward leaders across Edu, Patigi, Baruten, Kaiama, and Moro.',
              icon: Compass,
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="rounded-2xl border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900 p-5 space-y-2.5"
              >
                <span className="w-10 h-10 rounded-xl bg-white dark:bg-slate-800 border border-[#FED7AA] dark:border-slate-700 text-[#F97316] flex items-center justify-center">
                  <Icon className="w-5 h-5" />
                </span>
                <h3 className="font-display text-base font-bold text-[#0F172A] dark:text-white">
                  {item.title}
                </h3>
                <p className="text-xs sm:text-sm text-[#475569] dark:text-slate-300 leading-relaxed">
                  {item.desc}
                </p>
              </div>
            );
          })}
        </section>

        {/* Bottom CTA Strip */}
        <section className="rounded-2xl border border-[#FED7AA] dark:border-orange-900/60 bg-white dark:bg-slate-900 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#16A34A] dark:text-emerald-400">
              <ShieldCheck className="w-4 h-4" />
              <span>Verified Grassroots Participation</span>
            </div>
            <h3 className="font-display text-lg font-bold text-[#0F172A] dark:text-white">
              Ready to Join Your Ward Chapter or Register as a Group Leader?
            </h3>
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
              <span>View Chapters</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </section>
      </div>
    </div>
  );
};
