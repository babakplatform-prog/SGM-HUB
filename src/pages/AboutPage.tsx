import React from 'react';
import {ArrowRight, Building2, Users, ShieldCheck} from 'lucide-react';
import {
  CIVIC_COMPLEX_IMAGE_URL,
  GOV_PORTRAIT_EDITORIAL_URL,
  SA_PORTRAIT_EDITORIAL_URL,
} from '../data/kwaraConfig';
import type {RouteView} from '../types';
import {PageHeaderBanner} from '../components/PageHeaderBanner';

export const AboutPage: React.FC<{onNavigate: (route: RouteView) => void}> = ({onNavigate}) => {
  return (
    <div className="space-y-10 pb-14">
      <PageHeaderBanner
        imageUrl={CIVIC_COMPLEX_IMAGE_URL}
        imageAlt="Kwara State Government Secretariat Complex in Ilorin"
        kicker="Kwara State Government · Institutional Mandate"
        title="About SGM-Hub & The Office of the Special Adviser"
        description="Coordinating, verifying, and empowering grassroots support groups across all 16 Local Government Areas and 193 electoral wards in Kwara State."
      >
        <button
          type="button"
          onClick={() => onNavigate('register')}
          className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white text-sm font-semibold px-5 py-2.5 transition-colors shadow-lg shadow-orange-950/20"
        >
          <span>Join SGM-Hub Now</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </PageHeaderBanner>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-10">
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-7 space-y-4 flex flex-col justify-center">
            <p className="text-xs font-semibold text-[#EA580C] dark:text-[#FB923C]">
              Support Group Mobilization · Grassroots Registry
            </p>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#0F172A] dark:text-white tracking-tight text-balance">
              Office of the Special Adviser on Support Group Mobilization
            </h2>
            <p className="text-sm sm:text-[15px] text-[#475569] dark:text-slate-300 leading-relaxed">
              Established to coordinate, verify, and empower grassroots support groups across Kwara
              Central, Kwara South, and Kwara North, SGM-Hub bridges community associations and
              state-level governance under the leadership of His Excellency, Mallam AbdulRahman
              AbdulRazaq (Sardauna Geri, CON).
            </p>
            <p className="text-sm sm:text-[15px] text-[#475569] dark:text-slate-300 leading-relaxed">
              Every member is verified with a unique Voter Identification Number (VIN) tied to a
              single primary support group, eliminating multi-group duplication while issuing an
              instant Digital Membership Pass.
            </p>
          </div>

          <div className="lg:col-span-5">
            <div className="h-full min-h-[240px] rounded-2xl overflow-hidden border border-[#E2E8F0] dark:border-slate-800">
              <img
                src={CIVIC_COMPLEX_IMAGE_URL}
                alt="Kwara State Government Secretariat Complex in Ilorin"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </section>

        <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              title: '01. Single-VIN Data Integrity',
              desc: 'Maintain an accurate, deduplicated registry of support groups and verified members mapped down to individual electoral wards across all 16 LGAs.',
              icon: ShieldCheck,
            },
            {
              title: '02. Chapter Coordination',
              desc: 'Equip Group Leaders with verified member rosters and ward-level coordination tools to strengthen civic participation.',
              icon: Users,
            },
            {
              title: '03. Public Information & Synergy',
              desc: 'Deliver timely state policy bulletins, town hall schedules, and verified media updates directly to grassroots stakeholders.',
              icon: Building2,
            },
          ].map((pillar) => {
            const Icon = pillar.icon;
            return (
              <article
                key={pillar.title}
                className="rounded-2xl border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900 p-6 space-y-3"
              >
                <span className="w-10 h-10 rounded-xl bg-white dark:bg-slate-800 border border-[#FED7AA] dark:border-slate-700 text-[#F97316] flex items-center justify-center">
                  <Icon className="w-5 h-5" />
                </span>
                <h3 className="font-display text-base sm:text-lg font-bold text-[#0F172A] dark:text-white">
                  {pillar.title}
                </h3>
                <p className="text-sm text-[#475569] dark:text-slate-300 leading-relaxed">
                  {pillar.desc}
                </p>
              </article>
            );
          })}
        </section>

        <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="rounded-2xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <div className="flex items-center gap-4">
                <img
                  src={GOV_PORTRAIT_EDITORIAL_URL}
                  alt="His Excellency Mallam AbdulRahman AbdulRazaq CON"
                  referrerPolicy="no-referrer"
                  className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover object-top border border-[#FED7AA] shrink-0"
                />
                <div>
                  <div className="text-xs font-semibold text-[#EA580C] dark:text-[#FB923C]">
                    Principal Patron
                  </div>
                  <h3 className="font-display text-base sm:text-lg font-bold text-[#0F172A] dark:text-white">
                    His Excellency, Mallam AbdulRahman AbdulRazaq (Sardauna Geri, CON)
                  </h3>
                  <p className="text-xs text-[#475569] dark:text-slate-400">
                    Executive Governor of Kwara State
                  </p>
                </div>
              </div>
              <p className="text-sm text-[#475569] dark:text-slate-300 leading-relaxed">
                Providing visionary leadership focused on infrastructure renewal, education, youth
                enterprise, and inclusive rural-urban development across Kwara State.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('governor-works')}
              className="self-start inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#EA580C] dark:text-[#FB923C] hover:underline"
            >
              <span>Read More: 7 Years of Service &amp; Great Works</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="rounded-2xl border border-[#FED7AA] dark:border-orange-900/60 bg-[#FFF7ED]/45 dark:bg-slate-900 p-6 flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <div className="flex items-center gap-4">
                <img
                  src={SA_PORTRAIT_EDITORIAL_URL}
                  alt="Hon. Ibrahim Kehinde MAGAJI"
                  referrerPolicy="no-referrer"
                  className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover object-top border border-[#FED7AA] shrink-0"
                />
                <div>
                  <div className="text-xs font-semibold text-[#EA580C] dark:text-[#FB923C]">
                    Special Adviser
                  </div>
                  <h3 className="font-display text-base sm:text-lg font-bold text-[#0F172A] dark:text-white">
                    Hon. Ibrahim Kehinde MAGAJI
                  </h3>
                  <p className="text-xs text-[#475569] dark:text-slate-400">
                    Special Adviser on Support Group Mobilization, Kwara State
                  </p>
                </div>
              </div>
              <p className="text-sm text-[#475569] dark:text-slate-300 leading-relaxed">
                Coordinating support group accreditation, grassroots mobilization strategy, and digital
                empowerment for Group Leaders across all 16 Local Government Areas.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('leadership')}
              className="self-start inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#EA580C] dark:text-[#FB923C] hover:underline"
            >
              <span>View Leadership &amp; Projects</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </section>
      </div>
    </div>
  );
};
