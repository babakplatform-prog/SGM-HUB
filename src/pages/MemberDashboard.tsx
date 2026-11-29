import React, {useMemo} from 'react';
import {Bell, MapPin, Users, LogOut} from 'lucide-react';
import {AD_DIGITAL_PASS_IMAGE_URL} from '../data/kwaraConfig';
import type {
  AdItem,
  AuthSession,
  Member,
  OfficialAnnouncement,
  RouteView,
  SupportGroup,
} from '../types';
import {ApcLogoMark, GroupAssociationLogo} from '../components/BrandAssets';
import {MemberIdCard} from '../components/MemberIdCard';
import {AdCarousel} from '../components/AdCarousel';
import {PageHeaderBanner} from '../components/PageHeaderBanner';

interface MemberDashboardProps {
  session: AuthSession;
  members: Member[];
  groups: SupportGroup[];
  ads: AdItem[];
  announcements: OfficialAnnouncement[];
  onNavigate: (route: RouteView) => void;
  onLogout: () => void;
}

export const MemberDashboard: React.FC<MemberDashboardProps> = ({
  session,
  members,
  groups,
  ads,
  announcements,
  onNavigate,
  onLogout,
}) => {
  const activeMember = useMemo(() => {
    if (session.membershipId) {
      const found = members.find((m) => m.membershipId === session.membershipId);
      if (found) return found;
    }
    return members[0];
  }, [members, session.membershipId]);

  const memberGroup = useMemo(() => {
    const gid = activeMember?.primaryGroupId || activeMember?.groupId || session.assignedGroupId;
    return groups.find((g) => g.id === gid);
  }, [activeMember, groups, session.assignedGroupId]);

  const dashboardAds = useMemo(
    () => ads.filter((a) => a.placement === 'Member Dashboard' && a.active),
    [ads],
  );

  return (
    <div className="space-y-8 pb-12">
      <PageHeaderBanner
        imageUrl={AD_DIGITAL_PASS_IMAGE_URL}
        imageAlt="Registered SGM-Hub member holding digital membership pass"
        kicker="SGM-Hub Member Portal"
        title={`Welcome, ${activeMember?.fullName || session.displayName}`}
        description={
          activeMember
            ? `${activeMember.position} · ${activeMember.groupName} · VIN: ${activeMember.voterVin}`
            : session.title
        }
      >
        <button
          type="button"
          onClick={onLogout}
          className="min-h-[42px] inline-flex items-center gap-2 rounded-xl border border-white/30 bg-slate-900/70 hover:bg-red-600 px-4 py-2 text-xs font-semibold text-white transition-colors"
        >
          <LogOut className="w-4 h-4" />
          <span>Sign Out</span>
        </button>
      </PageHeaderBanner>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 space-y-4">
            <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-white">
              Official Digital Membership ID
            </h2>
            {activeMember ? (
              <MemberIdCard member={activeMember} group={memberGroup} />
            ) : (
              <div className="rounded-2xl border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900 p-6 text-sm text-[#475569] dark:text-slate-400">
                No member profile linked to this account yet.
              </div>
            )}
          </div>

          <div className="lg:col-span-5 space-y-6">
            {activeMember && (
              <div className="rounded-2xl border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900 p-5 space-y-4">
                <div className="flex items-center gap-3 pb-3 border-b border-[#E2E8F0] dark:border-slate-800">
                  <div className="relative shrink-0">
                    <GroupAssociationLogo
                      group={memberGroup}
                      fallbackName={activeMember.groupName}
                      className="w-12 h-12"
                    />
                    <span className="absolute -bottom-1 -right-1 bg-white dark:bg-slate-900 rounded-md p-0.5 border border-[#E2E8F0] dark:border-slate-700">
                      <ApcLogoMark className="w-4 h-4" />
                    </span>
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-display text-base font-bold text-[#0F172A] dark:text-white truncate">
                      {activeMember.groupName}
                    </h3>
                    <p className="text-xs text-[#475569] dark:text-slate-400 truncate">
                      Group Leader: {memberGroup?.coordinatorName || 'Ward Chapter Coordinator'}
                    </p>
                  </div>
                </div>

                <div className="space-y-2.5 text-sm">
                  <div className="flex items-start gap-2.5">
                    <MapPin className="w-4 h-4 text-[#F97316] shrink-0 mt-0.5" />
                    <div>
                      <div className="text-xs text-[#475569] dark:text-slate-400">LGA &amp; Ward</div>
                      <div className="font-semibold text-[#0F172A] dark:text-white">
                        {activeMember.lgaName} LGA · {activeMember.ward} Ward
                      </div>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <Users className="w-4 h-4 text-[#F97316] shrink-0 mt-0.5" />
                    <div>
                      <div className="text-xs text-[#475569] dark:text-slate-400">
                        Primary Support Group &amp; Role
                      </div>
                      <div className="font-semibold text-[#0F172A] dark:text-white">
                        {activeMember.groupName} ({activeMember.position})
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            <div className="rounded-2xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
              <div className="flex items-center gap-2">
                <Bell className="w-4 h-4 text-[#F97316]" />
                <h3 className="font-display text-base font-bold text-[#0F172A] dark:text-white">
                  Office of the SA Announcements
                </h3>
              </div>
              <div className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
                {announcements.map((ann) => (
                  <article key={ann.id} className="py-3 first:pt-0 last:pb-0 space-y-1">
                    <div className="text-xs font-medium text-[#EA580C] dark:text-[#FB923C]">
                      {ann.category} · <span className="tabular-nums">{ann.publishedAt}</span>
                    </div>
                    <h4 className="text-sm font-bold text-[#0F172A] dark:text-white">
                      {ann.title}
                    </h4>
                    <p className="text-xs text-[#475569] dark:text-slate-400 leading-relaxed">
                      {ann.summary}
                    </p>
                  </article>
                ))}
              </div>
            </div>
          </div>
        </div>

        {dashboardAds.length > 0 && (
          <section className="space-y-3 pt-2">
            <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-white">
              Mobilization Bulletins
            </h2>
            <AdCarousel ads={dashboardAds} onNavigate={onNavigate} />
          </section>
        )}
      </div>
    </div>
  );
};
