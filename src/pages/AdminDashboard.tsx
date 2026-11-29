import React, {useMemo, useState} from 'react';
import {
  Download,
  Printer,
  Search,
  Plus,
  LogOut,
  X,
  BarChart3,
  Users,
  Layers,
  Megaphone,
  Trash2,
  Eye,
  EyeOff,
  ArrowLeftRight,
} from 'lucide-react';
import {
  AD_DIGITAL_PASS_IMAGE_URL,
  AD_OUTREACH_IMAGE_URL,
  AD_VIDEO_POSTER_URL,
  ATTACHED_CAMPAIGN_BANNER_URL,
  CIVIC_COMPLEX_IMAGE_URL,
  KWARA_LGAS,
} from '../data/kwaraConfig';
import type {
  AdItem,
  AdPlacement,
  AdType,
  AuthSession,
  Member,
  MemberStatus,
  SupportGroup,
  TransferAuditEntry,
  VerificationStatus,
} from '../types';
import {
  addCustomPosition,
  createSupportGroup,
  exportMembersToCsv,
  transferMemberGroup,
  updateMember,
} from '../services/memberService';
import {deleteAd, saveAd, toggleAdStatus} from '../services/adsService';
import {MemberTable} from '../components/MemberTable';
import {MemberIdCard} from '../components/MemberIdCard';
import {PageHeaderBanner} from '../components/PageHeaderBanner';

interface AdminDashboardProps {
  session: AuthSession;
  members: Member[];
  groups: SupportGroup[];
  positions: string[];
  ads: AdItem[];
  transfers: TransferAuditEntry[];
  onRefreshData: () => Promise<void>;
  onLogout: () => void;
  onToast: (type: 'success' | 'error' | 'info', msg: string) => void;
}

type AdminTab = 'analytics' | 'directory' | 'groups' | 'transfers' | 'ads';

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  session,
  members,
  groups,
  positions,
  ads,
  transfers,
  onRefreshData,
  onLogout,
  onToast,
}) => {
  const [activeTab, setActiveTab] = useState<AdminTab>('analytics');
  const [viewingCard, setViewingCard] = useState<Member | null>(null);
  const [transferringMember, setTransferringMember] = useState<Member | null>(null);
  const [transferToGroupId, setTransferToGroupId] = useState<string>('');
  const [transferToWard, setTransferToWard] = useState<string>('');
  const [transferReason, setTransferReason] = useState<string>('');

  // Directory filters
  const [search, setSearch] = useState('');
  const [filterLga, setFilterLga] = useState('all');
  const [filterWard, setFilterWard] = useState('all');
  const [filterGroup, setFilterGroup] = useState('all');
  const [filterVerification, setFilterVerification] = useState<'all' | VerificationStatus>('all');
  const [filterStatus, setFilterStatus] = useState<'all' | MemberStatus>('all');

  // Group Manager state
  const [grpName, setGrpName] = useState('');
  const [grpAcronym, setGrpAcronym] = useState('');
  const [grpLgaId, setGrpLgaId] = useState('ilorin-west');
  const [grpWard, setGrpWard] = useState('Alanamu');
  const [grpFocus, setGrpFocus] = useState('');
  const [grpCoordinator, setGrpCoordinator] = useState('');
  const [newPosTitle, setNewPosTitle] = useState('');

  // Ad CMS state
  const [adTitle, setAdTitle] = useState('');
  const [adDesc, setAdDesc] = useState('');
  const [adType, setAdType] = useState<AdType>('banner');
  const [adMediaUrl, setAdMediaUrl] = useState(ATTACHED_CAMPAIGN_BANNER_URL);
  const [adCtaLabel, setAdCtaLabel] = useState('Register Now');
  const [adDestUrl, setAdDestUrl] = useState('#register');
  const [adPlacement, setAdPlacement] = useState<AdPlacement>('Top Banner Grid');
  const [adStartDate, setAdStartDate] = useState('2026-01-01');
  const [adEndDate, setAdEndDate] = useState('2027-12-31');
  const [adSortOrder, setAdSortOrder] = useState(1);

  const selectedFilterLgaObj = useMemo(
    () => KWARA_LGAS.find((l) => l.id === filterLga),
    [filterLga],
  );

  const availableWardsForFilter = useMemo(() => {
    if (selectedFilterLgaObj) return selectedFilterLgaObj.wards;
    return Array.from(new Set(members.map((m) => m.ward))).sort();
  }, [selectedFilterLgaObj, members]);

  const filteredMembers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return members.filter((m) => {
      if (filterLga !== 'all' && m.lgaId !== filterLga) return false;
      if (filterWard !== 'all' && m.ward !== filterWard) return false;
      if (filterGroup !== 'all' && (m.primaryGroupId || m.groupId) !== filterGroup) return false;
      if (filterVerification !== 'all' && m.verificationStatus !== filterVerification) return false;
      if (filterStatus !== 'all' && m.status !== filterStatus) return false;
      if (!q) return true;
      return (
        m.fullName.toLowerCase().includes(q) ||
        m.membershipId.toLowerCase().includes(q) ||
        m.voterVin.toLowerCase().includes(q) ||
        m.phone.toLowerCase().includes(q)
      );
    });
  }, [members, search, filterLga, filterWard, filterGroup, filterVerification, filterStatus]);

  // KPIs
  const activeMembersCount = members.filter((m) => m.status === 'Active').length;
  const flaggedCount = members.filter((m) => m.verificationStatus === 'Flagged Duplicate').length;
  const pendingApprovalCount = members.filter(
    (m) => m.status === 'Pending Approval' || m.verificationStatus === 'Pending Review',
  ).length;

  // Analytics Distributions
  const lgaBreakdown = useMemo(() => {
    const counts = new Map<string, number>();
    members.forEach((m) => counts.set(m.lgaName, (counts.get(m.lgaName) ?? 0) + 1));
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
  }, [members]);

  const groupBreakdown = useMemo(() => {
    const counts = new Map<string, number>();
    members.forEach((m) => counts.set(m.groupName, (counts.get(m.groupName) ?? 0) + 1));
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
  }, [members]);

  const positionBreakdown = useMemo(() => {
    const counts = new Map<string, number>();
    members.forEach((m) => counts.set(m.position, (counts.get(m.position) ?? 0) + 1));
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
  }, [members]);

  const verificationBreakdown = useMemo(() => {
    const counts = new Map<string, number>();
    members.forEach((m) =>
      counts.set(m.verificationStatus, (counts.get(m.verificationStatus) ?? 0) + 1),
    );
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
  }, [members]);

  const handleStatusChange = async (memberId: string, status: MemberStatus) => {
    await updateMember(memberId, {status});
    await onRefreshData();
    onToast('success', `Member account status updated to ${status}.`);
  };

  const handleVerifyChange = async (memberId: string, verificationStatus: VerificationStatus) => {
    await updateMember(memberId, {
      verificationStatus,
      flagReason: verificationStatus === 'Verified' ? undefined : undefined,
    });
    await onRefreshData();
    onToast('success', `Verification tag updated to ${verificationStatus}.`);
  };

  const openTransferModal = (member: Member) => {
    setTransferringMember(member);
    const otherGroup = groups.find((g) => g.id !== (member.primaryGroupId || member.groupId)) ?? groups[0];
    setTransferToGroupId(otherGroup?.id || '');
    setTransferToWard(otherGroup?.ward || '');
    setTransferReason('');
  };

  const handleConfirmTransfer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!transferringMember || !transferToGroupId) return;
    if (transferReason.trim().length < 4) {
      onToast('error', 'Provide an administrative reason for the group transfer audit log.');
      return;
    }
    await transferMemberGroup({
      memberId: transferringMember.id,
      toGroupId: transferToGroupId,
      toWard: transferToWard,
      reason: transferReason,
      performedBy: `${session.displayName} (Super Admin)`,
    });
    await onRefreshData();
    setTransferringMember(null);
    onToast('success', 'Member transferred & recorded in Audit Trail.');
  };

  const handleCreateGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!grpName.trim() || !grpAcronym.trim() || !grpCoordinator.trim()) {
      onToast('error', 'Enter group name, acronym, and leader name.');
      return;
    }
    const created = await createSupportGroup({
      name: grpName,
      acronym: grpAcronym,
      lgaId: grpLgaId,
      ward: grpWard,
      focusArea: grpFocus || 'Grassroots Community Mobilisation',
      coordinatorName: grpCoordinator,
    });
    await onRefreshData();
    setGrpName('');
    setGrpAcronym('');
    setGrpFocus('');
    setGrpCoordinator('');
    onToast('success', `Created group with Referral Code ${created.referralCode}`);
  };

  const handleAddPosition = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPosTitle.trim().length < 2) return;
    await addCustomPosition(newPosTitle);
    await onRefreshData();
    setNewPosTitle('');
    onToast('success', 'Custom position added.');
  };

  const handleCreateAd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adTitle.trim() || !adMediaUrl.trim()) {
      onToast('error', 'Enter ad title and media URL.');
      return;
    }
    await saveAd({
      title: adTitle,
      description: adDesc || 'Official announcement from the Office of the Special Adviser.',
      type: adType,
      mediaUrl: adMediaUrl,
      videoPosterUrl: adType === 'video' ? AD_VIDEO_POSTER_URL : undefined,
      ctaLabel: adCtaLabel || 'Learn More',
      destinationUrl: adDestUrl || '#register',
      placement: adPlacement,
      startDate: adStartDate,
      endDate: adEndDate,
      sortOrder: Number(adSortOrder) || 1,
      active: true,
    });
    await onRefreshData();
    setAdTitle('');
    setAdDesc('');
    onToast('success', 'Promotional item published to Ad CMS.');
  };

  const handleAdImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setAdMediaUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const grpLgaObj = KWARA_LGAS.find((l) => l.id === grpLgaId) ?? KWARA_LGAS[0];
  const destTransferGroup = groups.find((g) => g.id === transferToGroupId);
  const destTransferLga = KWARA_LGAS.find((l) => l.id === destTransferGroup?.lgaId);

  return (
    <div className="space-y-8 pb-12">
      <PageHeaderBanner
        imageUrl={CIVIC_COMPLEX_IMAGE_URL}
        imageAlt="Kwara State Government Secretariat Complex"
        kicker="SGM Super Administrator Console · Office of the SA"
        title="Statewide Mobilization & Anti-Duplication Command Center"
        description={`Signed in as ${session.displayName} · Manage VIN verification, leader approvals, group transfers, and Ad CMS`}
      >
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => exportMembersToCsv(filteredMembers)}
            className="min-h-[42px] inline-flex items-center gap-2 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white text-xs sm:text-sm font-semibold px-4 py-2 transition-colors shadow-sm"
          >
            <Download className="w-4 h-4" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="min-h-[42px] inline-flex items-center gap-2 rounded-xl bg-white hover:bg-[#FFF7ED] text-[#0F172A] text-xs sm:text-sm font-semibold px-4 py-2 transition-colors"
          >
            <Printer className="w-4 h-4 text-[#F97316]" />
            <span>Print Report</span>
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="min-h-[42px] inline-flex items-center gap-1.5 rounded-xl border border-white/30 bg-slate-900/70 hover:bg-red-600 text-white px-3.5 py-2 text-xs font-semibold transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </PageHeaderBanner>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
        {/* KPI Overview Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-2xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
            <div className="text-xs font-medium text-[#475569] dark:text-slate-400">Total Unique Members</div>
            <div className="font-display text-2xl sm:text-3xl font-extrabold text-[#0F172A] dark:text-white mt-1 tabular-nums">
              {members.length}
            </div>
            <div className="text-xs text-[#475569] dark:text-slate-400 mt-1">Active: {activeMembersCount}</div>
          </div>

          <div className="rounded-2xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
            <div className="text-xs font-medium text-[#475569] dark:text-slate-400">Total Support Groups</div>
            <div className="font-display text-2xl sm:text-3xl font-extrabold text-[#0F172A] dark:text-white mt-1 tabular-nums">
              {groups.length}
            </div>
            <div className="text-xs text-[#EA580C] dark:text-[#FB923C] font-medium mt-1">With Referral Codes</div>
          </div>

          <div className="rounded-2xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
            <div className="text-xs font-medium text-[#475569] dark:text-slate-400">Pending Review / Approval</div>
            <div className="font-display text-2xl sm:text-3xl font-extrabold text-[#D97706] dark:text-amber-400 mt-1 tabular-nums">
              {pendingApprovalCount}
            </div>
            <div className="text-xs text-[#475569] dark:text-slate-400 mt-1">Leader & Member checks</div>
          </div>

          <div className="rounded-2xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
            <div className="text-xs font-medium text-[#475569] dark:text-slate-400">Flagged Duplicate Checks</div>
            <div className="font-display text-2xl sm:text-3xl font-extrabold text-[#DC2626] dark:text-red-400 mt-1 tabular-nums">
              {flaggedCount}
            </div>
            <div className="text-xs text-[#475569] dark:text-slate-400 mt-1">Cross-group phone/name audit</div>
          </div>
        </div>

        {/* Segmented Navigation Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-2xl bg-[#F8FAFC] dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 no-print">
          {[
            {id: 'analytics' as AdminTab, label: 'LGA & VIN Analytics', icon: BarChart3},
            {id: 'directory' as AdminTab, label: `Directory & Audit (${members.length})`, icon: Users},
            {id: 'groups' as AdminTab, label: `Groups & Codes (${groups.length})`, icon: Layers},
            {id: 'transfers' as AdminTab, label: `Transfer Log (${transfers.length})`, icon: ArrowLeftRight},
            {id: 'ads' as AdminTab, label: `Digital Ad CMS (${ads.length})`, icon: Megaphone},
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#F97316] text-white shadow-xs'
                    : 'text-[#475569] dark:text-slate-300 hover:text-[#0F172A] dark:hover:text-white hover:bg-white dark:hover:bg-slate-800'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* TAB 1: Distribution Analytics */}
        {activeTab === 'analytics' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {[
              {title: 'Membership by Local Government Area', rows: lgaBreakdown},
              {title: 'Membership by Primary Support Group', rows: groupBreakdown},
              {title: 'VIN & Anti-Duplication Verification Status', rows: verificationBreakdown},
              {title: 'Distribution by Group Position', rows: positionBreakdown},
            ].map((chart) => {
              const maxVal = Math.max(...chart.rows.map((r) => r[1]), 1);
              return (
                <section
                  key={chart.title}
                  className="rounded-2xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-4"
                >
                  <h2 className="font-display text-base font-bold text-[#0F172A] dark:text-white border-b border-[#E2E8F0] dark:border-slate-800 pb-3">
                    {chart.title}
                  </h2>
                  <div className="space-y-3">
                    {chart.rows.map(([label, count]) => {
                      const pct = Math.round((count / Math.max(members.length, 1)) * 100);
                      const widthPct = Math.round((count / maxVal) * 100);
                      return (
                        <div key={label} className="space-y-1">
                          <div className="flex items-center justify-between gap-3 text-xs sm:text-sm">
                            <span className="font-medium text-[#0F172A] dark:text-slate-200 truncate">{label}</span>
                            <span className="font-mono-id font-semibold text-[#EA580C] dark:text-[#FB923C] tabular-nums shrink-0">
                              {count} ({pct}%)
                            </span>
                          </div>
                          <div className="h-2.5 w-full rounded-full bg-[#F8FAFC] dark:bg-slate-950 border border-[#E2E8F0] dark:border-slate-800 overflow-hidden">
                            <div
                              className="h-full rounded-full bg-[#F97316]"
                              style={{width: `${widthPct}%`}}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              );
            })}
          </div>
        )}

        {/* TAB 2: Member Directory, VIN Verification & Group Transfer */}
        {activeTab === 'directory' && (
          <div className="space-y-5">
            <div className="rounded-2xl border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900 p-4 space-y-3 no-print">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
                <div className="sm:col-span-2 relative">
                  <Search className="w-4 h-4 text-[#94A3B8] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="search"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search name, VIN, Membership ID, or phone..."
                    className="w-full min-h-[42px] pl-10 pr-3 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-[#0F172A] dark:text-white text-sm"
                  />
                </div>

                <select
                  aria-label="Filter by LGA"
                  value={filterLga}
                  onChange={(e) => {
                    setFilterLga(e.target.value);
                    setFilterWard('all');
                  }}
                  className="min-h-[42px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-[#0F172A] dark:text-white px-3 text-xs font-medium"
                >
                  <option value="all">All 16 LGAs</option>
                  {KWARA_LGAS.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.name}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Filter by Ward"
                  value={filterWard}
                  onChange={(e) => setFilterWard(e.target.value)}
                  className="min-h-[42px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-[#0F172A] dark:text-white px-3 text-xs font-medium"
                >
                  <option value="all">All Wards</option>
                  {availableWardsForFilter.map((w) => (
                    <option key={w} value={w}>
                      {w}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Filter by Support Group"
                  value={filterGroup}
                  onChange={(e) => setFilterGroup(e.target.value)}
                  className="min-h-[42px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-[#0F172A] dark:text-white px-3 text-xs font-medium"
                >
                  <option value="all">All Support Groups</option>
                  {groups.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name}
                    </option>
                  ))}
                </select>

                <div className="flex gap-2">
                  <select
                    aria-label="Filter by Verification Status"
                    value={filterVerification}
                    onChange={(e) =>
                      setFilterVerification(e.target.value as 'all' | VerificationStatus)
                    }
                    className="flex-1 min-h-[42px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-[#0F172A] dark:text-white px-2 text-xs font-medium"
                  >
                    <option value="all">All Verify</option>
                    <option value="Verified">Verified</option>
                    <option value="Format Validated">Format Validated</option>
                    <option value="Pending Review">Pending Review</option>
                    <option value="Flagged Duplicate">Flagged Duplicate</option>
                  </select>
                  <select
                    aria-label="Filter by Status"
                    value={filterStatus}
                    onChange={(e) => setFilterStatus(e.target.value as 'all' | MemberStatus)}
                    className="min-h-[42px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-[#0F172A] dark:text-white px-2 text-xs font-medium"
                  >
                    <option value="all">All Status</option>
                    <option value="Active">Active</option>
                    <option value="Pending">Pending</option>
                    <option value="Pending Approval">Pending Approval</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>
              </div>
              <div className="text-xs text-[#475569] dark:text-slate-400 tabular-nums">
                Showing {filteredMembers.length} of {members.length} single-group records
              </div>
            </div>

            <MemberTable
              members={filteredMembers}
              onViewCard={setViewingCard}
              onTransferMember={openTransferModal}
              onQuickStatusChange={handleStatusChange}
              onQuickVerifyChange={handleVerifyChange}
            />
          </div>
        )}

        {/* TAB 3: Group & Position Manager */}
        {activeTab === 'groups' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-5 space-y-6">
              <form
                onSubmit={handleCreateGroup}
                className="rounded-2xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-4"
              >
                <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-white border-b border-[#E2E8F0] dark:border-slate-800 pb-3">
                  Create Support Group & Referral Code
                </h2>
                <div>
                  <label className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200 mb-1">
                    Group Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={grpName}
                    onChange={(e) => setGrpName(e.target.value)}
                    placeholder="e.g. Asa Women Progressive Forum"
                    className="w-full min-h-[42px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-[#0F172A] dark:text-white px-3 text-sm"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200 mb-1">
                      Acronym
                    </label>
                    <input
                      type="text"
                      required
                      value={grpAcronym}
                      onChange={(e) => setGrpAcronym(e.target.value)}
                      placeholder="AWPF"
                      className="w-full min-h-[42px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-[#0F172A] dark:text-white px-3 text-sm uppercase"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200 mb-1">LGA</label>
                    <select
                      value={grpLgaId}
                      onChange={(e) => {
                        const nextLga = KWARA_LGAS.find((l) => l.id === e.target.value);
                        setGrpLgaId(e.target.value);
                        setGrpWard(nextLga?.wards[0] || '');
                      }}
                      className="w-full min-h-[42px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-[#0F172A] dark:text-white px-2.5 text-sm"
                    >
                      {KWARA_LGAS.map((l) => (
                        <option key={l.id} value={l.id}>
                          {l.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200 mb-1">
                      Primary Ward
                    </label>
                    <select
                      value={grpWard}
                      onChange={(e) => setGrpWard(e.target.value)}
                      className="w-full min-h-[42px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-[#0F172A] dark:text-white px-2.5 text-sm"
                    >
                      {grpLgaObj.wards.map((w) => (
                        <option key={w} value={w}>
                          {w}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200 mb-1">
                      Group Leader Name
                    </label>
                    <input
                      type="text"
                      required
                      value={grpCoordinator}
                      onChange={(e) => setGrpCoordinator(e.target.value)}
                      placeholder="Lead Coordinator"
                      className="w-full min-h-[42px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-[#0F172A] dark:text-white px-3 text-sm"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200 mb-1">
                    Focus Area
                  </label>
                  <input
                    type="text"
                    value={grpFocus}
                    onChange={(e) => setGrpFocus(e.target.value)}
                    placeholder="Youth, Women, Artisans, Traders..."
                    className="w-full min-h-[42px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-[#0F172A] dark:text-white px-3 text-sm"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white text-sm font-semibold transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Support Group</span>
                </button>
              </form>

              <form
                onSubmit={handleAddPosition}
                className="rounded-2xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-4"
              >
                <h2 className="font-display text-base font-bold text-[#0F172A] dark:text-white">
                  Recognized Group Positions
                </h2>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newPosTitle}
                    onChange={(e) => setNewPosTitle(e.target.value)}
                    placeholder="Add custom position (e.g. Publicity Secretary)"
                    className="flex-1 min-h-[42px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-[#0F172A] dark:text-white px-3 text-sm"
                  />
                  <button
                    type="submit"
                    className="min-h-[42px] px-4 rounded-xl bg-[#0F172A] dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 text-white text-xs font-semibold"
                  >
                    Add
                  </button>
                </div>
                <p className="text-xs text-[#475569] dark:text-slate-400 leading-relaxed">
                  Active titles: {positions.join(' · ')}
                </p>
              </form>
            </div>

            <div className="lg:col-span-7 space-y-3">
              <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-white">
                Registered Support Groups ({groups.length})
              </h2>
              <div className="space-y-3">
                {groups.map((g) => {
                  const lga = KWARA_LGAS.find((l) => l.id === g.lgaId);
                  const count = members.filter(
                    (m) => (m.primaryGroupId || m.groupId) === g.id,
                  ).length;
                  return (
                    <article
                      key={g.id}
                      className="rounded-2xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div>
                        <div className="text-xs font-semibold text-[#EA580C] dark:text-[#FB923C]">
                          {g.acronym} · <span className="font-mono-id">{g.referralCode}</span> ·{' '}
                          {lga?.name || g.lgaId} · {g.ward} Ward
                        </div>
                        <h3 className="font-display text-base font-bold text-[#0F172A] dark:text-white mt-0.5">
                          {g.name}
                        </h3>
                        <p className="text-xs text-[#475569] dark:text-slate-400 mt-0.5">
                          Leader: {g.coordinatorName} · {g.focusArea}
                        </p>
                      </div>
                      <div className="text-left sm:text-right shrink-0 tabular-nums">
                        <div className="font-display text-xl font-extrabold text-[#0F172A] dark:text-white">
                          {count}
                        </div>
                        <div className="text-xs text-[#475569] dark:text-slate-400">Members</div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: Group/Ward Transfer Audit Trail */}
        {activeTab === 'transfers' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-white">
                  Official Group & Ward Transfer Audit Trail
                </h2>
                <p className="text-xs sm:text-sm text-[#475569] dark:text-slate-400">
                  Under the SGM One-VIN / Single Primary Group rule, only Super Admins can transfer
                  a member between groups, and every change is logged below.
                </p>
              </div>
            </div>

            {transfers.length === 0 ? (
              <div className="rounded-2xl border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900 p-8 text-center text-sm text-[#475569] dark:text-slate-400">
                No transfers logged yet. Use the Transfer button in the Member Directory tab.
              </div>
            ) : (
              <div className="space-y-3">
                {transfers.map((tr) => (
                  <article
                    key={tr.id}
                    className="rounded-2xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="text-xs font-mono-id font-semibold text-[#EA580C] dark:text-[#FB923C]">
                        {tr.membershipId} · {tr.transferredAt}
                      </div>
                      <h3 className="font-display text-base font-bold text-[#0F172A] dark:text-white">
                        {tr.memberName}
                      </h3>
                      <p className="text-xs text-[#475569] dark:text-slate-400">
                        From: <strong className="text-[#0F172A] dark:text-white">{tr.fromGroupName}</strong> ({tr.fromWard}) →{' '}
                        To: <strong className="text-[#16A34A] dark:text-emerald-400">{tr.toGroupName}</strong> ({tr.toWard})
                      </p>
                      <p className="text-xs text-[#475569] dark:text-slate-400">
                        Reason: {tr.reason} · Authorized by: {tr.performedBy}
                      </p>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 5: Digital Advertising CMS */}
        {activeTab === 'ads' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <form
              onSubmit={handleCreateAd}
              className="lg:col-span-5 rounded-2xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-4"
            >
              <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-white border-b border-[#E2E8F0] dark:border-slate-800 pb-3">
                Publish Banner or Video Ad
              </h2>

              <div>
                <label className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200 mb-1">
                  Campaign Title
                </label>
                <input
                  type="text"
                  required
                  value={adTitle}
                  onChange={(e) => setAdTitle(e.target.value)}
                  placeholder="e.g. Kwara South Coordinators Summit"
                  className="w-full min-h-[42px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-[#0F172A] dark:text-white px-3 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200 mb-1">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={adDesc}
                  onChange={(e) => setAdDesc(e.target.value)}
                  placeholder="Brief campaign message..."
                  className="w-full rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-[#0F172A] dark:text-white p-3 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200 mb-1">
                    Format Type
                  </label>
                  <select
                    value={adType}
                    onChange={(e) => setAdType(e.target.value as AdType)}
                    className="w-full min-h-[42px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-[#0F172A] dark:text-white px-2.5 text-sm"
                  >
                    <option value="banner">Banner Image</option>
                    <option value="video">Video Embed / Spotlight</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200 mb-1">
                    Display Placement
                  </label>
                  <select
                    value={adPlacement}
                    onChange={(e) => setAdPlacement(e.target.value as AdPlacement)}
                    className="w-full min-h-[42px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-[#0F172A] dark:text-white px-2.5 text-sm"
                  >
                    <option value="Top Banner Grid">Top Advert Banner Grid (Under Header)</option>
                    <option value="Homepage Carousel">Homepage Carousel</option>
                    <option value="Registration Page">Registration Page</option>
                    <option value="Member Dashboard">Member Dashboard</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200 mb-1">
                  Media URL or Preset Visual
                </label>
                <input
                  type="text"
                  value={adMediaUrl}
                  onChange={(e) => setAdMediaUrl(e.target.value)}
                  placeholder="https://... or upload image below"
                  className="w-full min-h-[42px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-[#0F172A] dark:text-white px-3 text-xs"
                />
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {[
                    {label: 'Íwájú La Ńlọ Banner', url: ATTACHED_CAMPAIGN_BANNER_URL},
                    {label: 'Outreach Banner', url: AD_OUTREACH_IMAGE_URL},
                    {label: 'Digital ID', url: AD_DIGITAL_PASS_IMAGE_URL},
                    {label: 'Civic Complex', url: CIVIC_COMPLEX_IMAGE_URL},
                    {label: 'Video Poster', url: AD_VIDEO_POSTER_URL},
                  ].map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => setAdMediaUrl(preset.url)}
                      className="px-2.5 py-1 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-950 hover:border-[#F97316] text-[11px] font-medium text-[#0F172A] dark:text-slate-200"
                    >
                      {preset.label}
                    </button>
                  ))}
                  <label className="px-2.5 py-1 rounded-lg border border-[#FED7AA] dark:border-orange-800 bg-[#FFF7ED] dark:bg-orange-950/40 text-[11px] font-semibold text-[#EA580C] dark:text-[#FB923C] cursor-pointer">
                    Upload File
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleAdImageUpload}
                      className="sr-only"
                    />
                  </label>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200 mb-1">
                    Button Label
                  </label>
                  <input
                    type="text"
                    value={adCtaLabel}
                    onChange={(e) => setAdCtaLabel(e.target.value)}
                    className="w-full min-h-[42px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-[#0F172A] dark:text-white px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200 mb-1">
                    Destination Route/URL
                  </label>
                  <input
                    type="text"
                    value={adDestUrl}
                    onChange={(e) => setAdDestUrl(e.target.value)}
                    placeholder="#register"
                    className="w-full min-h-[42px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-[#0F172A] dark:text-white px-3 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200 mb-1">
                    Start Date
                  </label>
                  <input
                    type="date"
                    value={adStartDate}
                    onChange={(e) => setAdStartDate(e.target.value)}
                    className="w-full min-h-[40px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-[#0F172A] dark:text-white px-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200 mb-1">
                    End Date
                  </label>
                  <input
                    type="date"
                    value={adEndDate}
                    onChange={(e) => setAdEndDate(e.target.value)}
                    className="w-full min-h-[40px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-[#0F172A] dark:text-white px-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200 mb-1">Order</label>
                  <input
                    type="number"
                    min={1}
                    value={adSortOrder}
                    onChange={(e) => setAdSortOrder(Number(e.target.value))}
                    className="w-full min-h-[40px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-[#0F172A] dark:text-white px-2.5 text-xs tabular-nums"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white text-sm font-semibold transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span>Publish Ad Campaign</span>
              </button>
            </form>

            <div className="lg:col-span-7 space-y-3">
              <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-white">
                Scheduled Campaigns ({ads.length})
              </h2>
              <div className="space-y-3">
                {ads.map((ad) => (
                  <article
                    key={ad.id}
                    className="rounded-2xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between"
                  >
                    <div className="flex items-start gap-3.5 min-w-0">
                      <img
                        src={ad.videoPosterUrl || ad.mediaUrl}
                        alt={ad.title}
                        className="w-24 h-16 rounded-xl object-cover border border-[#E2E8F0] dark:border-slate-700 shrink-0 bg-[#F8FAFC] dark:bg-slate-950"
                      />
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-[#EA580C] dark:text-[#FB923C]">
                          #{ad.sortOrder} · {ad.placement} · {ad.type.toUpperCase()}
                        </div>
                        <h3 className="font-display text-sm sm:text-base font-bold text-[#0F172A] dark:text-white truncate">
                          {ad.title}
                        </h3>
                        <p className="text-xs text-[#475569] dark:text-slate-400 mt-0.5 tabular-nums">
                          {ad.startDate} to {ad.endDate} · Status:{' '}
                          <strong className={ad.active ? 'text-[#16A34A] dark:text-emerald-400' : 'text-[#DC2626] dark:text-red-400'}>
                            {ad.active ? 'Active' : 'Inactive'}
                          </strong>
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                      <button
                        type="button"
                        onClick={async () => {
                          await toggleAdStatus(ad.id);
                          await onRefreshData();
                          onToast('info', `Campaign ${ad.active ? 'paused' : 'activated'}.`);
                        }}
                        className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 hover:bg-[#FFF7ED] dark:hover:bg-slate-800 px-3 py-1.5 text-xs font-semibold text-[#0F172A] dark:text-white"
                      >
                        {ad.active ? (
                          <>
                            <EyeOff className="w-3.5 h-3.5 text-[#D97706]" />
                            <span>Pause</span>
                          </>
                        ) : (
                          <>
                            <Eye className="w-3.5 h-3.5 text-[#16A34A]" />
                            <span>Activate</span>
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await deleteAd(ad.id);
                          await onRefreshData();
                          onToast('info', 'Campaign deleted.');
                        }}
                        aria-label={`Delete ${ad.title}`}
                        className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-xl border border-[#E2E8F0] dark:border-slate-700 hover:bg-red-50 dark:hover:bg-red-950/40 hover:border-red-200 dark:hover:border-red-900 text-[#DC2626] dark:text-red-400"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Super Admin Group Transfer Modal */}
      {transferringMember && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4"
        >
          <form
            onSubmit={handleConfirmTransfer}
            className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-[#E2E8F0] dark:border-slate-800 pb-3">
              <div>
                <h3 className="font-display text-lg font-bold text-[#0F172A] dark:text-white">
                  Official Group / Ward Transfer
                </h3>
                <p className="text-xs text-[#475569] dark:text-slate-400">
                  {transferringMember.fullName} · {transferringMember.membershipId}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setTransferringMember(null)}
                className="p-1.5 rounded-lg text-[#475569] dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-xl bg-[#F8FAFC] dark:bg-slate-950 border border-[#E2E8F0] dark:border-slate-800 p-3 text-xs text-[#475569] dark:text-slate-300">
              Current Primary Group: <strong className="text-[#0F172A] dark:text-white">{transferringMember.groupName}</strong>{' '}
              ({transferringMember.ward}, {transferringMember.lgaName})
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200 mb-1">
                New Primary Support Group
              </label>
              <select
                value={transferToGroupId}
                onChange={(e) => {
                  const g = groups.find((x) => x.id === e.target.value);
                  setTransferToGroupId(e.target.value);
                  if (g) setTransferToWard(g.ward);
                }}
                className="w-full min-h-[42px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-[#0F172A] dark:text-white px-3 text-sm"
              >
                {groups.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name} ({g.acronym})
                  </option>
                ))}
              </select>
            </div>

            {destTransferLga && (
              <div>
                <label className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200 mb-1">
                  Destination Ward ({destTransferLga.name})
                </label>
                <select
                  value={transferToWard}
                  onChange={(e) => setTransferToWard(e.target.value)}
                  className="w-full min-h-[42px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-[#0F172A] dark:text-white px-3 text-sm"
                >
                  {destTransferLga.wards.map((w) => (
                    <option key={w} value={w}>
                      {w}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200 mb-1">
                Audit Transfer Reason <span className="text-[#DC2626]">*</span>
              </label>
              <input
                type="text"
                required
                value={transferReason}
                onChange={(e) => setTransferReason(e.target.value)}
                placeholder="e.g. Ward relocation request verified by LGA Coordinator"
                className="w-full min-h-[42px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-[#0F172A] dark:text-white px-3 text-sm"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setTransferringMember(null)}
                className="min-h-[42px] px-4 rounded-xl border border-[#E2E8F0] dark:border-slate-700 text-xs font-semibold text-[#475569] dark:text-slate-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="min-h-[42px] px-5 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white text-xs font-semibold"
              >
                Confirm & Log Transfer
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Digital ID Modal */}
      {viewingCard && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4 overflow-y-auto"
        >
          <div className="w-full max-w-2xl rounded-2xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 p-5 sm:p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between no-print">
              <h3 className="font-display text-base font-bold text-[#0F172A] dark:text-white">
                Member Digital ID Record
              </h3>
              <button
                type="button"
                onClick={() => setViewingCard(null)}
                className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg border border-[#E2E8F0] dark:border-slate-700 text-[#0F172A] dark:text-white hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <MemberIdCard member={viewingCard} />
          </div>
        </div>
      )}
    </div>
  );
};
