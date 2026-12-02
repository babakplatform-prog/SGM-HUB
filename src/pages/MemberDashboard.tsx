import React, {useEffect, useMemo, useState} from 'react';
import QRCode from 'qrcode';
import {
  Bell,
  BellRing,
  Clock,
  MapPin,
  Users,
  LogOut,
  QrCode,
  ExternalLink,
  Copy,
  Check,
} from 'lucide-react';
import {AD_DIGITAL_PASS_IMAGE_URL} from '../data/kwaraConfig';
import {getMemberVerificationUrl} from '../services/memberVerification';
import {
  getPushPermissionState,
  markNotificationRead,
  requestPushPermission,
  type PushPermissionState,
} from '../services/notificationService';
import type {
  AdItem,
  AppNotification,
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
  notifications?: AppNotification[];
  onRefreshData?: () => Promise<void>;
  onNavigate: (route: RouteView) => void;
  onOpenVerification: (membershipId: string) => void;
  onLogout: () => void;
}

export const MemberDashboard: React.FC<MemberDashboardProps> = ({
  session,
  members,
  groups,
  ads,
  announcements,
  notifications = [],
  onRefreshData,
  onNavigate,
  onOpenVerification,
  onLogout,
}) => {
  const [profileQrUrl, setProfileQrUrl] = useState('');
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [pushPermission, setPushPermission] = useState<PushPermissionState>(() =>
    getPushPermissionState(),
  );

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

  const verificationUrl = useMemo(
    () => (activeMember ? getMemberVerificationUrl(activeMember.membershipId) : ''),
    [activeMember],
  );

  useEffect(() => {
    if (!verificationUrl) return;
    let active = true;
    QRCode.toDataURL(verificationUrl, {
      width: 240,
      margin: 1,
      errorCorrectionLevel: 'M',
      color: {dark: '#0F172A', light: '#FFFFFF'},
    })
      .then((url) => {
        if (active) setProfileQrUrl(url);
      })
      .catch(() => {
        if (active) setProfileQrUrl('');
      });
    return () => {
      active = false;
    };
  }, [verificationUrl]);

  const memberNotifications = useMemo(() => {
    const mId = activeMember?.membershipId;
    return notifications.filter(
      (n) =>
        (n.recipientRole === 'member' || n.recipientRole === 'all') &&
        (!n.membershipId || n.membershipId === mId),
    );
  }, [notifications, activeMember]);

  const handleEnablePush = async () => {
    const next = await requestPushPermission();
    setPushPermission(next);
  };

  const handleMarkAllRead = async () => {
    await markNotificationRead({});
    if (onRefreshData) {
      await onRefreshData();
    }
  };

  const handleCopyLink = async () => {
    if (!verificationUrl) return;
    try {
      await navigator.clipboard.writeText(verificationUrl);
      setCopiedUrl(true);
      window.setTimeout(() => setCopiedUrl(false), 2000);
    } catch {
      setCopiedUrl(false);
    }
  };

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
        {activeMember?.status === 'Pending Approval' && (
          <div className="rounded-2xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/35 p-4 flex items-start gap-3 text-amber-900 dark:text-amber-200">
            <Clock className="w-5 h-5 text-[#D97706] dark:text-amber-400 shrink-0 mt-0.5" />
            <div className="text-xs sm:text-sm space-y-0.5">
              <div className="font-bold">Awaiting Group Leader Validation</div>
              <p>
                Your Group Leader ({memberGroup?.coordinatorName || 'Coordinator'}) has been
                notified to review and approve your registration for{' '}
                <strong>{activeMember.groupName}</strong>. Enable Push Alerts below to get
                notified immediately once approved.
              </p>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 space-y-4">
            <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-white">
              Official Digital Membership ID
            </h2>
            {activeMember ? (
              <MemberIdCard
                member={activeMember}
                group={memberGroup}
                onOpenVerification={onOpenVerification}
              />
            ) : (
              <div className="rounded-2xl border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900 p-6 text-sm text-[#475569] dark:text-slate-400">
                No member profile linked to this account yet.
              </div>
            )}
          </div>

          <div className="lg:col-span-5 space-y-6">
            {activeMember && (
              <>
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

                {/* Instant Profile QR Verification Pass */}
                <div className="rounded-2xl border border-[#FED7AA] dark:border-orange-900/60 bg-[#FFF7ED]/70 dark:bg-orange-950/25 p-5 space-y-4">
                  <div className="flex items-center gap-4">
                    <div className="bg-white p-2 rounded-xl border border-[#E2E8F0] shadow-xs shrink-0">
                      {profileQrUrl ? (
                        <img
                          src={profileQrUrl}
                          alt={`QR code for ${activeMember.membershipId}`}
                          className="w-20 h-20"
                        />
                      ) : (
                        <div className="w-20 h-20 flex items-center justify-center">
                          <QrCode className="w-8 h-8 text-[#0F172A]" />
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 space-y-1">
                      <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#EA580C] dark:text-[#FB923C]">
                        <QrCode className="w-3.5 h-3.5" />
                        <span>Public QR Verification Link</span>
                      </div>
                      <h3 className="font-display text-sm sm:text-base font-bold text-[#0F172A] dark:text-white">
                        Instant Membership Scan
                      </h3>
                      <p className="text-xs text-[#475569] dark:text-slate-300 leading-relaxed">
                        Ward marshals or event coordinators can scan this QR code directly from
                        your profile to verify your <span className="font-mono-id">{activeMember.membershipId}</span> pass.
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenVerification(activeMember.membershipId)}
                      className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white text-xs font-semibold px-3.5 py-2 transition-colors"
                    >
                      <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                      <span>Open Public Verification</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleCopyLink()}
                      className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#FED7AA] dark:border-orange-800 bg-white dark:bg-slate-900 hover:bg-orange-50 dark:hover:bg-slate-800 text-xs font-semibold text-[#0F172A] dark:text-white px-3.5 py-2 transition-colors"
                    >
                      {copiedUrl ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-[#16A34A]" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5 text-[#F97316]" />
                          <span>Copy Link</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </>
            )}

            <div className="rounded-2xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <BellRing className="w-4 h-4 text-[#F97316]" />
                  <h3 className="font-display text-base font-bold text-[#0F172A] dark:text-white">
                    Push Alerts &amp; Updates
                  </h3>
                </div>
                {memberNotifications.some((n) => !n.read) && (
                  <button
                    type="button"
                    onClick={() => void handleMarkAllRead()}
                    className="text-xs font-semibold text-[#EA580C] dark:text-[#FB923C] hover:underline"
                  >
                    Mark Read
                  </button>
                )}
              </div>

              {pushPermission !== 'unsupported' && pushPermission !== 'granted' && (
                <div className="flex items-center justify-between gap-2 rounded-xl bg-[#FFF7ED] dark:bg-orange-950/30 border border-[#FED7AA] dark:border-orange-800 p-2.5 text-xs">
                  <span className="text-[#0F172A] dark:text-slate-200">
                    Turn on push notifications for approval alerts.
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleEnablePush()}
                    className="shrink-0 min-h-[38px] rounded-lg bg-[#F97316] hover:bg-[#EA580C] text-white font-bold px-3.5 py-1.5"
                  >
                    Enable
                  </button>
                </div>
              )}

              {memberNotifications.length > 0 ? (
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {memberNotifications.slice(0, 5).map((n) => (
                    <div
                      key={n.id}
                      className={`rounded-xl border p-2.5 text-xs ${
                        n.read
                          ? 'border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-950/60'
                          : 'border-[#FED7AA] dark:border-orange-800 bg-[#FFF7ED]/70 dark:bg-orange-950/30'
                      }`}
                    >
                      <div className="font-bold text-[#0F172A] dark:text-white">{n.title}</div>
                      <p className="text-[#475569] dark:text-slate-300 mt-0.5">{n.body}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-[#475569] dark:text-slate-400">
                  No direct alerts yet.
                </p>
              )}
            </div>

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
