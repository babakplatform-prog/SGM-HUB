import React, {useMemo, useState} from 'react';
import {AnimatePresence, motion} from 'motion/react';
import {
  Search,
  UserPlus,
  Upload,
  Download,
  LogOut,
  X,
  CheckCircle2,
  Copy,
  Share2,
  Link2,
  ShieldCheck,
  MapPin,
  Bell,
  BellRing,
  UserCheck,
  UserX,
  Clock,
  Check,
} from 'lucide-react';
import {AD_OUTREACH_IMAGE_URL, KWARA_LGAS} from '../data/kwaraConfig';
import type {
  AppNotification,
  AuthSession,
  Member,
  MemberStatus,
  SupportGroup,
} from '../types';
import {
  approveGroupMember,
  exportMembersToCsv,
  registerMember,
  updateMember,
} from '../services/memberService';
import {
  getPushPermissionState,
  markNotificationRead,
  requestPushPermission,
  type PushPermissionState,
} from '../services/notificationService';
import {normalizeVin, validateVinFormat} from '../services/vinValidation';
import {ApcLogoMark, GroupAssociationLogo} from '../components/BrandAssets';
import {MemberTable} from '../components/MemberTable';
import {MemberIdCard} from '../components/MemberIdCard';
import {PageHeaderBanner} from '../components/PageHeaderBanner';
import {CoordinatorSkeletonLoader} from '../components/SkeletonLoaders';
import {CsvImportModal} from '../components/CsvImportModal';

interface CoordinatorDashboardProps {
  loading?: boolean;
  session: AuthSession;
  members: Member[];
  groups: SupportGroup[];
  positions: string[];
  notifications?: AppNotification[];
  onRefreshData: () => Promise<void>;
  onOpenVerification?: (membershipId: string) => void;
  onLogout: () => void;
  onToast: (type: 'success' | 'error' | 'info', msg: string) => void;
}

export const CoordinatorDashboard: React.FC<CoordinatorDashboardProps> = ({
  loading = false,
  session,
  members,
  groups,
  positions,
  notifications = [],
  onRefreshData,
  onOpenVerification,
  onLogout,
  onToast,
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | MemberStatus>('All');
  const [viewingCard, setViewingCard] = useState<Member | null>(null);
  const [editingMember, setEditingMember] = useState<Member | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showCsvImportModal, setShowCsvImportModal] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [pushPermission, setPushPermission] = useState<PushPermissionState>(() =>
    getPushPermissionState(),
  );

  const assignedGroup = useMemo(
    () => groups.find((g) => g.id === session.assignedGroupId) ?? groups[0],
    [groups, session.assignedGroupId],
  );

  const groupLga = useMemo(
    () => KWARA_LGAS.find((l) => l.id === assignedGroup?.lgaId) ?? KWARA_LGAS[0],
    [assignedGroup],
  );

  const referralCode = assignedGroup?.referralCode || session.referralCode || 'KWSGM-ILW-GRP01';
  const shareableInviteUrl = `${window.location.origin}/?ref=${referralCode}#register`;

  const groupMembers = useMemo(
    () =>
      members.filter(
        (m) => (m.primaryGroupId || m.groupId) === assignedGroup?.id,
      ),
    [members, assignedGroup],
  );

  const pendingApprovalMembers = useMemo(
    () => groupMembers.filter((m) => m.status === 'Pending Approval'),
    [groupMembers],
  );

  const leaderNotifications = useMemo(
    () =>
      notifications.filter(
        (n) =>
          (n.recipientRole === 'coordinator' || n.recipientRole === 'all') &&
          (!n.groupId || n.groupId === assignedGroup?.id),
      ),
    [notifications, assignedGroup],
  );

  const unreadNotificationsCount = leaderNotifications.filter((n) => !n.read).length;

  const filteredMembers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return groupMembers.filter((m) => {
      if (statusFilter !== 'All' && m.status !== statusFilter) return false;
      if (!q) return true;
      return (
        m.fullName.toLowerCase().includes(q) ||
        m.membershipId.toLowerCase().includes(q) ||
        m.voterVin.toLowerCase().includes(q) ||
        m.phone.toLowerCase().includes(q) ||
        m.ward.toLowerCase().includes(q)
      );
    });
  }, [groupMembers, search, statusFilter]);

  const activeCount = groupMembers.filter((m) => m.status === 'Active').length;
  const flaggedCount = groupMembers.filter(
    (m) => m.verificationStatus === 'Flagged Duplicate',
  ).length;

  // Manual Member Entry modal state
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newVin, setNewVin] = useState('');
  const [newAddress, setNewAddress] = useState('');
  const [newWard, setNewWard] = useState(groupLga.wards[0] || '');
  const [newPosition, setNewPosition] = useState('Member');
  const [addError, setAddError] = useState('');

  // Edit Member modal state
  const [editPhone, setEditPhone] = useState('');
  const [editWard, setEditWard] = useState('');
  const [editPosition, setEditPosition] = useState('');
  const [editStatus, setEditStatus] = useState<MemberStatus>('Active');

  const copyText = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      onToast('success', `${label} copied to clipboard.`);
    } catch {
      onToast('info', `${label}: ${text}`);
    }
  };

  const shareWhatsApp = () => {
    const msg = encodeURIComponent(
      `Join ${assignedGroup?.name} on SGM (Support Group Mobilization, Kwara State) using my official referral link:\n${shareableInviteUrl}\n\nReferral Code: ${referralCode}`,
    );
    window.open(`https://wa.me/?text=${msg}`, '_blank', 'noopener,noreferrer');
  };

  const openEdit = (m: Member) => {
    setEditingMember(m);
    setEditPhone(m.phone);
    setEditWard(m.ward);
    setEditPosition(m.position);
    setEditStatus(m.status);
  };

  const handleQuickAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddError('');

    if (newName.trim().length < 3 || newPhone.trim().length < 8 || !assignedGroup) {
      setAddError('Enter member full name and a valid Nigerian phone number.');
      return;
    }

    const vinCheck = validateVinFormat(newVin);
    if (!vinCheck.valid) {
      setAddError(vinCheck.error || 'Compulsory Voter VIN is invalid.');
      return;
    }

    setIsSyncing(true);
    try {
      const created = await registerMember({
        fullName: newName,
        phone: newPhone,
        voterVin: vinCheck.normalized,
        residentialAddress: newAddress.trim() || `${newWard}, ${groupLga.name}`,
        voterStatus: 'Registered (VIN Verified)',
        lgaId: groupLga.id,
        ward: newWard,
        groupId: assignedGroup.id,
        position: newPosition,
        referredByCode: referralCode,
        ndpaConsent: true,
        bypassCooldown: true,
      });
      await onRefreshData();
      setShowAddModal(false);
      setNewName('');
      setNewPhone('');
      setNewVin('');
      setNewAddress('');
      onToast(
        created.verificationStatus === 'Flagged Duplicate' ? 'info' : 'success',
        `Added ${created.fullName} (${created.membershipId})`,
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to add member.';
      setAddError(msg);
      onToast('error', msg);
    } finally {
      setIsSyncing(false);
    }
  };

  const handleEnablePush = async () => {
    const next = await requestPushPermission();
    setPushPermission(next);
    if (next === 'granted') {
      onToast('success', 'Push alerts enabled! You will be notified when members register.');
    } else if (next === 'denied') {
      onToast('info', 'Browser notifications are blocked. Check your browser site settings.');
    }
  };

  const handleMarkNotificationsRead = async () => {
    await markNotificationRead({groupId: assignedGroup?.id});
    await onRefreshData();
    onToast('info', 'Notifications marked as read.');
  };

  const handleApprovalDecision = async (member: Member, decision: 'approve' | 'decline') => {
    setIsSyncing(true);
    try {
      await approveGroupMember({
        memberId: member.id,
        decision,
        approvedBy: session.displayName,
      });
      await onRefreshData();
      onToast(
        decision === 'approve' ? 'success' : 'info',
        decision === 'approve'
          ? `Approved & validated ${member.fullName} (${member.membershipId}).`
          : `Declined registration for ${member.fullName}.`,
      );
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Unable to process decision.');
    } finally {
      setIsSyncing(false);
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMember) return;
    setIsSyncing(true);
    try {
      await updateMember(editingMember.id, {
        phone: editPhone,
        ward: editWard,
        position: editPosition,
        status: editStatus,
      });
      await onRefreshData();
      setEditingMember(null);
      onToast('success', 'Member record updated.');
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Unable to save member changes.');
    } finally {
      setIsSyncing(false);
    }
  };

  if (loading || isSyncing) {
    return <CoordinatorSkeletonLoader />;
  }

  return (
    <div className="space-y-8 pb-12">
      <PageHeaderBanner
        imageUrl={AD_OUTREACH_IMAGE_URL}
        imageAlt="Grassroots town hall meeting of Kwara State community coordinators"
        kicker={`Group Account Portal · ${groupLga.name} LGA`}
        title={assignedGroup?.name || 'Support Group Roster'}
        description={`Association Leader: ${
          assignedGroup?.coordinatorName || session.displayName
        } · Ward: ${assignedGroup?.ward || 'Central'} · ${
          assignedGroup?.focusArea || 'Grassroots Mobilization'
        }`}
      >
        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setAddError('');
              setShowAddModal(true);
            }}
            className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white text-xs sm:text-sm font-semibold px-3 sm:px-4 py-2 transition-colors shadow-sm"
          >
            <UserPlus className="w-4 h-4 shrink-0" />
            <span className="truncate">Manual Entry</span>
          </button>
          <button
            type="button"
            onClick={() => setShowCsvImportModal(true)}
            className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-white hover:bg-[#FFF7ED] text-[#0F172A] text-xs sm:text-sm font-semibold px-3 sm:px-4 py-2 transition-colors shadow-sm"
          >
            <Upload className="w-4 h-4 text-[#F97316] shrink-0" />
            <span className="truncate">Import CSV</span>
          </button>
          <button
            type="button"
            onClick={() =>
              exportMembersToCsv(
                filteredMembers,
                `${assignedGroup?.acronym || 'group'}-roster.csv`,
              )
            }
            className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-white hover:bg-[#FFF7ED] text-[#0F172A] text-xs sm:text-sm font-semibold px-3 sm:px-4 py-2 transition-colors"
          >
            <Download className="w-4 h-4 text-[#F97316] shrink-0" />
            <span className="truncate">Export CSV</span>
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/30 bg-slate-900/70 hover:bg-red-600 text-white px-3.5 py-2 text-xs font-semibold transition-colors"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span>Sign Out</span>
          </button>
        </div>
      </PageHeaderBanner>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
        {/* Group Account Identity Card: Association Logo Avatar + Group Leader Information */}
        <section className="rounded-2xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5 shadow-xs">
          <div className="flex items-center gap-4 min-w-0">
            <div className="relative shrink-0">
              <GroupAssociationLogo
                group={assignedGroup}
                className="w-16 h-16 sm:w-20 sm:h-20 shadow-sm"
              />
              <span className="absolute -bottom-1.5 -right-1.5 bg-white dark:bg-slate-900 rounded-lg p-0.5 border border-[#E2E8F0] dark:border-slate-700 shadow-xs">
                <ApcLogoMark className="w-6 h-6" />
              </span>
            </div>

            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono-id text-xs font-bold text-[#EA580C] dark:text-[#FB923C]">
                  {assignedGroup?.acronym || 'GROUP'}
                </span>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#16A34A] dark:text-emerald-400">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  {assignedGroup?.leaderStatus || 'Approved'} Association Account
                </span>
              </div>
              <h2 className="font-display text-lg sm:text-xl font-extrabold text-[#0F172A] dark:text-white truncate">
                {assignedGroup?.name}
              </h2>
              <p className="text-xs sm:text-sm text-[#475569] dark:text-slate-300">
                <strong>Group Leader:</strong> {session.displayName} (
                {assignedGroup?.coordinatorName})
              </p>
              <p className="text-xs text-[#475569] dark:text-slate-400 inline-flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#F97316]" />
                <span>
                  {groupLga.name} LGA · {assignedGroup?.ward} Ward · {assignedGroup?.focusArea}
                </span>
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-[#FED7AA] dark:border-orange-900/60 bg-[#FFF7ED]/70 dark:bg-orange-950/30 px-4 py-3 text-left sm:text-right shrink-0">
            <div className="text-[11px] font-medium text-[#475569] dark:text-slate-400">
              Leader Contact / Portal ID
            </div>
            <div className="font-mono-id text-xs sm:text-sm font-bold text-[#0F172A] dark:text-white mt-0.5">
              {session.email}
            </div>
            <div className="text-[11px] font-semibold text-[#EA580C] dark:text-[#FB923C] mt-0.5">
              Invite Code: {referralCode}
            </div>
          </div>
        </section>

        {/* Referral Link & Code Generator Card */}
        <section className="rounded-2xl border border-[#FED7AA] dark:border-orange-800/70 bg-[#FFF7ED]/60 dark:bg-orange-950/30 p-5 sm:p-6 space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs font-bold text-[#EA580C] dark:text-[#FB923C]">
                <Link2 className="w-4 h-4" />
                <span>Leader Referral Link &amp; Invite Code Generator</span>
              </div>
              <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-white">
                Share Your Group Onboarding Link
              </h2>
              <p className="text-xs sm:text-sm text-[#475569] dark:text-slate-300">
                Members opening this link have <strong>{groupLga.name}</strong>,{' '}
                <strong>{assignedGroup?.ward}</strong>, and <strong>{assignedGroup?.name}</strong>{' '}
                pre-selected and locked automatically.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:flex sm:flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => copyText(referralCode, 'Referral code')}
                className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#FED7AA] dark:border-orange-700 bg-white dark:bg-slate-900 hover:bg-orange-50 dark:hover:bg-slate-800 px-3.5 py-2 text-xs font-semibold text-[#0F172A] dark:text-white"
              >
                <Copy className="w-3.5 h-3.5 text-[#F97316] shrink-0" />
                <span>Copy Code ({referralCode})</span>
              </button>
              <button
                type="button"
                onClick={() => copyText(shareableInviteUrl, 'Invite URL')}
                className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0F172A] dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 px-3.5 py-2 text-xs font-semibold text-white"
              >
                <Copy className="w-3.5 h-3.5 shrink-0" />
                <span>Copy Invite URL</span>
              </button>
              <button
                type="button"
                onClick={shareWhatsApp}
                className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#16A34A] hover:bg-emerald-700 px-4 py-2 text-xs font-semibold text-white"
              >
                <Share2 className="w-3.5 h-3.5 shrink-0" />
                <span>Share via WhatsApp</span>
              </button>
            </div>
          </div>

          <div className="rounded-xl border border-[#FED7AA] dark:border-orange-800/70 bg-white dark:bg-slate-950 px-3.5 py-2.5 font-mono-id text-xs text-[#0F172A] dark:text-slate-200 break-all">
            {shareableInviteUrl}
          </div>
        </section>

        {/* Group Leader Push Notifications & Pending Member Approvals */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Pending Member Approvals Queue */}
          <section className="lg:col-span-7 rounded-2xl border border-[#FED7AA] dark:border-orange-900/60 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Clock className="w-5 h-5 text-[#F97316]" />
                <div>
                  <h2 className="font-display text-base sm:text-lg font-bold text-[#0F172A] dark:text-white">
                    Pending Member Approvals ({pendingApprovalMembers.length})
                  </h2>
                  <p className="text-xs text-[#475569] dark:text-slate-400">
                    Validate members who registered under your group before activating their Digital ID.
                  </p>
                </div>
              </div>
            </div>

            {pendingApprovalMembers.length === 0 ? (
              <div className="rounded-xl bg-[#F8FAFC] dark:bg-slate-950 border border-[#E2E8F0] dark:border-slate-800 p-4 text-xs sm:text-sm text-[#475569] dark:text-slate-400">
                All registered members in your group have been reviewed. New self-registrations will appear here automatically.
              </div>
            ) : (
              <div className="space-y-3">
                {pendingApprovalMembers.map((pm) => (
                  <div
                    key={pm.id}
                    className="rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/50 dark:bg-amber-950/20 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-display font-bold text-sm text-[#0F172A] dark:text-white">
                          {pm.fullName}
                        </span>
                        <span className="font-mono-id text-[11px] font-semibold text-[#EA580C] dark:text-[#FB923C]">
                          {pm.membershipId}
                        </span>
                      </div>
                      <div className="text-xs text-[#475569] dark:text-slate-300">
                        {pm.ward} Ward · Phone: <span className="tabular-nums">{pm.phone}</span> · VIN:{' '}
                        <span className="font-mono-id">{pm.voterVin}</span>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 sm:flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => void handleApprovalDecision(pm, 'approve')}
                        className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#16A34A] hover:bg-emerald-700 text-white px-3 py-1.5 text-xs font-bold transition-colors"
                      >
                        <UserCheck className="w-3.5 h-3.5 shrink-0" />
                        <span>Approve</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleApprovalDecision(pm, 'decline')}
                        className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-red-200 dark:border-red-900 bg-white dark:bg-slate-900 hover:bg-red-50 text-[#DC2626] dark:text-red-400 px-3 py-1.5 text-xs font-semibold transition-colors"
                      >
                        <UserX className="w-3.5 h-3.5 shrink-0" />
                        <span>Decline</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Push Notifications Inbox */}
          <section className="lg:col-span-5 rounded-2xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-2 border-b border-[#E2E8F0] dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Bell className="w-5 h-5 text-[#F97316]" />
                <h2 className="font-display text-base font-bold text-[#0F172A] dark:text-white">
                  Alerts &amp; Push Updates ({unreadNotificationsCount} unread)
                </h2>
              </div>
              {unreadNotificationsCount > 0 && (
                <button
                  type="button"
                  onClick={() => void handleMarkNotificationsRead()}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#EA580C] dark:text-[#FB923C] hover:underline"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Mark Read</span>
                </button>
              )}
            </div>

            {pushPermission !== 'unsupported' && (
              <div className="flex items-center justify-between gap-3 rounded-xl bg-[#F8FAFC] dark:bg-slate-950 border border-[#E2E8F0] dark:border-slate-800 p-3">
                <div className="flex items-center gap-2 text-xs text-[#475569] dark:text-slate-300">
                  <BellRing className="w-4 h-4 text-[#F97316] shrink-0" />
                  <span>
                    {pushPermission === 'granted'
                      ? 'Browser Push Alerts active on this device.'
                      : 'Enable instant browser push alerts for new members.'}
                  </span>
                </div>
                {pushPermission !== 'granted' && (
                  <button
                    type="button"
                    onClick={() => void handleEnablePush()}
                    className="shrink-0 rounded-lg bg-[#F97316] hover:bg-[#EA580C] text-white text-xs font-bold px-3 py-1.5"
                  >
                    Enable Push
                  </button>
                )}
              </div>
            )}

            <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
              {leaderNotifications.length === 0 ? (
                <p className="text-xs text-[#475569] dark:text-slate-400">
                  No alerts yet.
                </p>
              ) : (
                leaderNotifications.slice(0, 8).map((notif) => (
                  <div
                    key={notif.id}
                    className={`rounded-xl border p-3 text-xs space-y-1 ${
                      notif.read
                        ? 'border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-950/60 opacity-80'
                        : 'border-[#FED7AA] dark:border-orange-800 bg-[#FFF7ED]/70 dark:bg-orange-950/30'
                    }`}
                  >
                    <div className="font-bold text-[#0F172A] dark:text-white flex items-center justify-between gap-2">
                      <span>{notif.title}</span>
                      {!notif.read && (
                        <span className="w-2 h-2 rounded-full bg-[#F97316] shrink-0" />
                      )}
                    </div>
                    <p className="text-[#475569] dark:text-slate-300 leading-relaxed">
                      {notif.body}
                    </p>
                  </div>
                ))
              )}
            </div>
          </section>
        </div>

        {/* Group KPIs */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-2xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
            <div className="text-xs font-medium text-[#475569] dark:text-slate-400">Assigned Group Headcount</div>
            <div className="font-display text-2xl sm:text-3xl font-extrabold text-[#0F172A] dark:text-white mt-1 tabular-nums">
              {groupMembers.length}
            </div>
          </div>
          <div className="rounded-2xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
            <div className="text-xs font-medium text-[#475569] dark:text-slate-400">Active Group Members</div>
            <div className="font-display text-2xl sm:text-3xl font-extrabold text-[#16A34A] dark:text-emerald-400 mt-1 tabular-nums">
              {activeCount}
            </div>
          </div>
          <div className="rounded-2xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
            <div className="text-xs font-medium text-[#475569] dark:text-slate-400">Flagged Duplicate Checks</div>
            <div className="font-display text-2xl sm:text-3xl font-extrabold text-[#DC2626] dark:text-red-400 mt-1 tabular-nums">
              {flaggedCount}
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#F8FAFC] dark:bg-slate-900 p-4 rounded-2xl border border-[#E2E8F0] dark:border-slate-800">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-[#94A3B8] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, VIN, Membership ID, or phone..."
              className="w-full min-h-[42px] pl-10 pr-4 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-[#0F172A] dark:text-white focus:outline-none focus:border-[#F97316]"
            />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            {(['All', 'Pending Approval', 'Active', 'Pending', 'Inactive'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  statusFilter === st
                    ? 'bg-[#F97316] text-white'
                    : 'bg-white dark:bg-slate-950 border border-[#E2E8F0] dark:border-slate-700 text-[#475569] dark:text-slate-300 hover:text-[#0F172A] dark:hover:text-white'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        {/* Scoped Roster Table */}
        <MemberTable
          members={filteredMembers}
          onViewCard={setViewingCard}
          onEditMember={openEdit}
          emptyActionLabel="Register New Group Member"
          onEmptyAction={() => setShowAddModal(true)}
        />
      </div>

      {/* Manual Member Entry Modal with Compulsory VIN */}
      <AnimatePresence>
        {showAddModal && (
          <motion.div
            key="coord-add-modal"
            initial={{opacity: 0}}
            animate={{opacity: 1}}
            exit={{opacity: 0}}
            transition={{duration: 0.18}}
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 backdrop-blur-xs p-2 sm:p-4"
          >
            <motion.form
              initial={{opacity: 0, y: 24, scale: 0.98}}
              animate={{opacity: 1, y: 0, scale: 1}}
              exit={{opacity: 0, y: 20, scale: 0.98}}
              transition={{duration: 0.2}}
              onSubmit={handleQuickAdd}
              className="w-full max-w-md max-h-[92dvh] overflow-y-auto rounded-2xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 p-5 sm:p-6 space-y-4 shadow-xl"
            >
              <div className="flex items-center justify-between border-b border-[#E2E8F0] dark:border-slate-800 pb-3">
                <h3 className="font-display text-lg font-bold text-[#0F172A] dark:text-white">
                  Manual Member Entry
                </h3>
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#475569] dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                  aria-label="Close modal"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="text-xs text-[#475569] dark:text-slate-200 bg-[#FFF7ED] dark:bg-orange-950/40 border border-[#FED7AA] dark:border-orange-800/70 rounded-xl p-3">
                Enrolling under <strong>{assignedGroup?.name}</strong> ({groupLga.name} LGA)
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200 mb-1">
                  Full Name <span className="text-[#DC2626]">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Member full name"
                  className="w-full min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-[#0F172A] dark:text-white px-3 text-base sm:text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200 mb-1">
                  Phone Number <span className="text-[#DC2626]">*</span>
                </label>
                <input
                  type="tel"
                  required
                  value={newPhone}
                  onChange={(e) => setNewPhone(e.target.value)}
                  placeholder="0803 000 0000"
                  className="w-full min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-[#0F172A] dark:text-white px-3 text-base sm:text-sm"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-semibold text-[#0F172A] dark:text-slate-200">
                    Voter&apos;s Card VIN <span className="text-[#DC2626]">* Compulsory</span>
                  </label>
                  {newVin && (
                    <span className="font-mono-id text-[11px] text-[#EA580C] dark:text-[#FB923C]">
                      {normalizeVin(newVin)}
                    </span>
                  )}
                </div>
                <input
                  type="text"
                  required
                  value={newVin}
                  onChange={(e) => setNewVin(e.target.value)}
                  placeholder="e.g. 90F5B12840039174829"
                  className="w-full min-h-[44px] rounded-xl border border-[#FED7AA] dark:border-slate-700 bg-white dark:bg-slate-950 text-[#0F172A] dark:text-white px-3 font-mono-id text-base sm:text-sm uppercase"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200 mb-1">Ward</label>
                  <select
                    value={newWard}
                    onChange={(e) => setNewWard(e.target.value)}
                    className="w-full min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-[#0F172A] dark:text-white px-2.5 text-base sm:text-sm"
                  >
                    {groupLga.wards.map((w) => (
                      <option key={w} value={w}>
                        {w}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200 mb-1">Position</label>
                  <select
                    value={newPosition}
                    onChange={(e) => setNewPosition(e.target.value)}
                    className="w-full min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-[#0F172A] dark:text-white px-2.5 text-base sm:text-sm"
                  >
                    {positions.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200 mb-1">
                  Residential Address
                </label>
                <input
                  type="text"
                  value={newAddress}
                  onChange={(e) => setNewAddress(e.target.value)}
                  placeholder="Street or landmark"
                  className="w-full min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-[#0F172A] dark:text-white px-3 text-base sm:text-sm"
                />
              </div>

              {addError && (
                <div className="rounded-xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 p-3 text-xs font-medium text-[#DC2626] dark:text-red-300">
                  {addError}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="min-h-[44px] px-4 rounded-xl border border-[#E2E8F0] dark:border-slate-700 text-xs font-semibold text-[#475569] dark:text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="min-h-[44px] px-5 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Add &amp; Issue ID</span>
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}

        {/* Edit Member Modal */}
        {editingMember && (
          <motion.div
            key="coord-edit-modal"
            initial={{opacity: 0}}
            animate={{opacity: 1}}
            exit={{opacity: 0}}
            transition={{duration: 0.18}}
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 backdrop-blur-xs p-2 sm:p-4"
          >
            <motion.form
              initial={{opacity: 0, y: 24, scale: 0.98}}
              animate={{opacity: 1, y: 0, scale: 1}}
              exit={{opacity: 0, y: 20, scale: 0.98}}
              transition={{duration: 0.2}}
              onSubmit={handleSaveEdit}
              className="w-full max-w-md max-h-[92dvh] overflow-y-auto rounded-2xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 p-5 sm:p-6 space-y-4 shadow-xl"
            >
              <div className="flex items-center justify-between border-b border-[#E2E8F0] dark:border-slate-800 pb-3">
                <div className="min-w-0">
                  <h3 className="font-display text-lg font-bold text-[#0F172A] dark:text-white">
                    Edit Member Profile
                  </h3>
                  <p className="font-mono-id text-xs text-[#EA580C] dark:text-[#FB923C] truncate">
                    {editingMember.membershipId} · {editingMember.fullName}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingMember(null)}
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#475569] dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200 mb-1">Phone</label>
                <input
                  type="tel"
                  value={editPhone}
                  onChange={(e) => setEditPhone(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-[#0F172A] dark:text-white px-3 text-base sm:text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200 mb-1">Ward</label>
                <select
                  value={editWard}
                  onChange={(e) => setEditWard(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-[#0F172A] dark:text-white px-3 text-base sm:text-sm"
                >
                  {groupLga.wards.map((w) => (
                    <option key={w} value={w}>
                      {w}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200 mb-1">Position</label>
                  <select
                    value={editPosition}
                    onChange={(e) => setEditPosition(e.target.value)}
                    className="w-full min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-[#0F172A] dark:text-white px-2.5 text-base sm:text-sm"
                  >
                    {positions.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200 mb-1">Status</label>
                  <select
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value as MemberStatus)}
                    className="w-full min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-[#0F172A] dark:text-white px-2.5 text-base sm:text-sm"
                  >
                    <option value="Active">Active</option>
                    <option value="Pending">Pending</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingMember(null)}
                  className="min-h-[44px] px-4 rounded-xl border border-[#E2E8F0] dark:border-slate-700 text-xs font-semibold text-[#475569] dark:text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="min-h-[44px] px-5 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white text-xs font-semibold"
                >
                  Save Changes
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}

        {/* Digital ID Modal */}
        {viewingCard && (
          <motion.div
            key="coord-id-modal"
            initial={{opacity: 0}}
            animate={{opacity: 1}}
            exit={{opacity: 0}}
            transition={{duration: 0.18}}
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 backdrop-blur-xs p-2 sm:p-4"
          >
            <motion.div
              initial={{opacity: 0, y: 24, scale: 0.98}}
              animate={{opacity: 1, y: 0, scale: 1}}
              exit={{opacity: 0, y: 20, scale: 0.98}}
              transition={{duration: 0.2}}
              className="w-full max-w-2xl max-h-[92dvh] overflow-y-auto rounded-2xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 p-4 sm:p-6 space-y-4 shadow-2xl"
            >
              <div className="flex items-center justify-between no-print">
                <h3 className="font-display text-base font-bold text-[#0F172A] dark:text-white">
                  Member Digital ID Preview
                </h3>
                <button
                  type="button"
                  onClick={() => setViewingCard(null)}
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg border border-[#E2E8F0] dark:border-slate-700 text-[#0F172A] dark:text-white hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <MemberIdCard
                member={viewingCard}
                group={assignedGroup}
                onOpenVerification={onOpenVerification}
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bulk CSV Import Modal */}
      {assignedGroup && (
        <CsvImportModal
          open={showCsvImportModal}
          group={assignedGroup}
          referralCode={referralCode}
          existingMembers={members}
          positions={positions}
          onClose={() => setShowCsvImportModal(false)}
          onImported={async () => {
            await onRefreshData();
          }}
          onToast={onToast}
        />
      )}
    </div>
  );
};
