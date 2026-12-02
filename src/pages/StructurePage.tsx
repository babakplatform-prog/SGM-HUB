import React, {useMemo, useState} from 'react';
import {motion} from 'motion/react';
import {Search, ArrowRight, MapPin, Users} from 'lucide-react';
import {BG_STRUCTURE_KWARA, KWARA_LGAS} from '../data/kwaraConfig';
import type {
  Member,
  PublicRegistryStats,
  RouteView,
  SenatorialZone,
  SupportGroup,
} from '../types';
import {PageHeaderBanner} from '../components/PageHeaderBanner';
import {GroupAssociationLogo} from '../components/BrandAssets';

interface StructurePageProps {
  members: Member[];
  groups: SupportGroup[];
  stats?: PublicRegistryStats;
  onNavigate: (
    route: RouteView,
    options?: {lgaId?: string; referralCode?: string},
  ) => void;
}

export const StructurePage: React.FC<StructurePageProps> = ({
  members,
  groups,
  stats,
  onNavigate,
}) => {
  const [zoneFilter, setZoneFilter] = useState<'All' | SenatorialZone>('All');
  const [query, setQuery] = useState('');

  const filteredLgas = useMemo(() => {
    const q = query.trim().toLowerCase();
    return KWARA_LGAS.filter((lga) => {
      if (zoneFilter !== 'All' && lga.zone !== zoneFilter) return false;
      if (!q) return true;
      const wardHit = lga.wards.some((w) => w.toLowerCase().includes(q));
      const groupHit = groups.some(
        (g) => g.lgaId === lga.id && g.name.toLowerCase().includes(q),
      );
      return (
        lga.name.toLowerCase().includes(q) ||
        lga.code.toLowerCase().includes(q) ||
        wardHit ||
        groupHit
      );
    });
  }, [zoneFilter, query, groups]);

  return (
    <div className="space-y-6 sm:space-y-8 pb-14">
      <PageHeaderBanner
        imageUrl={BG_STRUCTURE_KWARA}
        imageAlt="Aerial golden hour view of Kwara State towns and connecting boulevards"
        kicker="SGM-Hub Kwara State Chapters Directory"
        title="16 Local Government Chapters, Wards & Support Groups"
        description="Browse recognized grassroots chapters across Kwara Central, Kwara South, and Kwara North and join your primary support group."
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6 sm:space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 sm:gap-4 bg-[#F8FAFC] dark:bg-slate-900 p-3.5 sm:p-4 rounded-2xl border border-[#E2E8F0] dark:border-slate-800">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            {(['All', 'Kwara Central', 'Kwara South', 'Kwara North'] as const).map((zone) => (
              <button
                key={zone}
                type="button"
                onClick={() => setZoneFilter(zone)}
                className={`min-h-[42px] px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  zoneFilter === zone
                    ? 'bg-[#F97316] text-white'
                    : 'bg-white dark:bg-slate-950 border border-[#E2E8F0] dark:border-slate-700 text-[#475569] dark:text-slate-300 hover:text-[#0F172A] dark:hover:text-white'
                }`}
              >
                {zone === 'All' ? 'All Zones (16 LGAs)' : zone}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-80">
            <Search className="w-4 h-4 text-[#94A3B8] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search LGA, ward, or chapter..."
              className="w-full min-h-[44px] pl-10 pr-4 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-base sm:text-sm text-[#0F172A] dark:text-white focus:outline-none focus:border-[#F97316]"
            />
          </div>
        </div>

        {filteredLgas.length === 0 ? (
          <div className="rounded-2xl border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900 p-10 text-center space-y-2">
            <p className="font-semibold text-[#0F172A] dark:text-white">
              No matching chapters or wards found
            </p>
            <p className="text-sm text-[#475569] dark:text-slate-400">
              Try clearing your search term or selecting All Zones.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
            {filteredLgas.map((lga) => {
              const lgaGroups = groups.filter((g) => g.lgaId === lga.id);
              const lgaMemberCount =
                stats?.lgaMemberCounts?.[lga.id] ??
                members.filter((m) => m.lgaId === lga.id).length;
              return (
                <motion.article
                  key={lga.id}
                  initial={{opacity: 0, y: 8}}
                  animate={{opacity: 1, y: 0}}
                  transition={{duration: 0.2}}
                  className="rounded-2xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-6 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-[#EA580C] dark:text-[#FB923C]">
                          {lga.zone} · Code {lga.code}
                        </div>
                        <h2 className="font-display text-lg sm:text-xl font-extrabold text-[#0F172A] dark:text-white mt-0.5">
                          {lga.name} Chapter
                        </h2>
                      </div>
                      <div className="text-right tabular-nums shrink-0">
                        <div className="text-sm font-bold text-[#0F172A] dark:text-white">
                          {lgaMemberCount} Members
                        </div>
                        <div className="text-xs text-[#475569] dark:text-slate-400">
                          {lga.wards.length} Wards
                        </div>
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-[#0F172A] dark:text-slate-200 mb-1.5">
                        <MapPin className="w-3.5 h-3.5 text-[#F97316]" />
                        <span>Electoral Wards</span>
                      </div>
                      <p className="text-xs text-[#475569] dark:text-slate-400 leading-relaxed">
                        {lga.wards.join(' · ')}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-[#E2E8F0] dark:border-slate-800">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-[#0F172A] dark:text-slate-200 mb-2">
                        <Users className="w-3.5 h-3.5 text-[#F97316]" />
                        <span>Registered Support Groups ({lgaGroups.length})</span>
                      </div>
                      {lgaGroups.length > 0 ? (
                        <div className="space-y-2">
                          {lgaGroups.map((g) => (
                            <div
                              key={g.id}
                              className="rounded-xl bg-[#F8FAFC] dark:bg-slate-950/70 border border-[#E2E8F0] dark:border-slate-800 px-3 py-2 text-xs flex items-center justify-between gap-2.5"
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <GroupAssociationLogo
                                  group={g}
                                  className="w-9 h-9 shrink-0"
                                />
                                <div className="min-w-0">
                                  <div className="font-semibold text-[#0F172A] dark:text-white truncate">
                                    {g.name} ({g.acronym})
                                  </div>
                                  <div className="text-[#475569] dark:text-slate-400 mt-0.5 truncate">
                                    {g.ward} Ward · Leader: {g.coordinatorName}
                                  </div>
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() => onNavigate('register', {lgaId: lga.id})}
                                className="shrink-0 min-h-[38px] px-3.5 py-1.5 rounded-lg bg-[#FFF7ED] dark:bg-orange-950/50 border border-[#FED7AA] dark:border-orange-800 text-[#EA580C] dark:text-[#FB923C] font-semibold hover:bg-[#F97316] hover:text-white transition-colors"
                              >
                                Join
                              </button>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-xs text-[#475569] dark:text-slate-400">
                          Open for ward-level group onboarding and member registration.
                        </p>
                      )}
                    </div>
                  </div>

                  <motion.button
                    whileTap={{scale: 0.985}}
                    type="button"
                    onClick={() => onNavigate('register', {lgaId: lga.id})}
                    className="min-h-[46px] w-full inline-flex items-center justify-center gap-2 rounded-xl border border-[#FED7AA] dark:border-orange-800 bg-[#FFF7ED] dark:bg-orange-950/40 hover:bg-[#F97316] text-[#EA580C] dark:text-[#FB923C] hover:text-white text-sm font-semibold transition-colors"
                  >
                    <span>Join a Group in {lga.name}</span>
                    <ArrowRight className="w-4 h-4" />
                  </motion.button>
                </motion.article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
