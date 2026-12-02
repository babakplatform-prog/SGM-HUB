import React, {useEffect, useMemo, useState} from 'react';
import {motion} from 'motion/react';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Loader2,
  MapPin,
  Printer,
  QrCode,
  Search,
  ShieldAlert,
  ShieldCheck,
  Users,
  XCircle,
} from 'lucide-react';
import {AD_DIGITAL_PASS_IMAGE_URL} from '../data/kwaraConfig';
import {maskVoterVin} from '../services/memberVerification';
import {verifyMemberPublic, type PublicVerificationResult} from '../services/memberService';
import type {Member, RouteView, SupportGroup} from '../types';
import {
  ApcLogoMark,
  GroupAssociationLogo,
  KwaraStateLogoMark,
} from '../components/BrandAssets';
import {PageHeaderBanner} from '../components/PageHeaderBanner';

interface VerifyMemberPageProps {
  membershipId?: string;
  members: Member[];
  groups: SupportGroup[];
  onNavigate: (route: RouteView) => void;
}

export const VerifyMemberPage: React.FC<VerifyMemberPageProps> = ({
  membershipId,
  members,
  groups,
  onNavigate,
}) => {
  const [lookupInput, setLookupInput] = useState(membershipId || '');
  const [activeQuery, setActiveQuery] = useState(membershipId || '');
  const [loading, setLoading] = useState(false);
  const [serverResult, setServerResult] = useState<PublicVerificationResult | null>(null);

  useEffect(() => {
    if (membershipId !== undefined) {
      setLookupInput(membershipId);
      setActiveQuery(membershipId);
    }
  }, [membershipId]);

  useEffect(() => {
    const clean = activeQuery.trim().toUpperCase();
    if (!clean) {
      setServerResult(null);
      setLoading(false);
      return;
    }

    let active = true;
    setLoading(true);
    void verifyMemberPublic(clean)
      .then((res) => {
        if (active) {
          setServerResult(res);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [activeQuery]);

  // Fallback to authenticated in-memory roster if offline
  const localFallbackMatch = useMemo(() => {
    const clean = activeQuery.trim().toUpperCase();
    if (!clean) return null;
    return (
      members.find((m) => m.membershipId.toUpperCase() === clean) ??
      members.find((m) => m.voterVin.toUpperCase() === clean) ??
      null
    );
  }, [activeQuery, members]);

  const matchedMember = useMemo(() => {
    if (serverResult?.member) {
      return {
        ...serverResult.member,
        flagReason: localFallbackMatch?.flagReason,
      };
    }
    if (!localFallbackMatch) return null;
    return {
      id: localFallbackMatch.id,
      membershipId: localFallbackMatch.membershipId,
      fullName: localFallbackMatch.fullName,
      photoUrl: localFallbackMatch.photoUrl,
      lgaId: localFallbackMatch.lgaId,
      lgaName: localFallbackMatch.lgaName,
      ward: localFallbackMatch.ward,
      groupId: localFallbackMatch.groupId,
      primaryGroupId: localFallbackMatch.primaryGroupId,
      groupName: localFallbackMatch.groupName,
      position: localFallbackMatch.position,
      status: localFallbackMatch.status,
      verificationStatus: localFallbackMatch.verificationStatus,
      registeredAt: localFallbackMatch.registeredAt,
      maskedVin: maskVoterVin(localFallbackMatch.voterVin),
      flagReason: localFallbackMatch.flagReason,
    };
  }, [serverResult, localFallbackMatch]);

  const matchedGroup = useMemo(() => {
    if (serverResult?.group) return serverResult.group;
    if (!matchedMember) return undefined;
    const gid = matchedMember.primaryGroupId || matchedMember.groupId;
    return groups.find((g) => g.id === gid);
  }, [serverResult, matchedMember, groups]);

  const handleLookupSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setActiveQuery(lookupInput.trim());
  };

  const initials = matchedMember
    ? matchedMember.fullName
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map((p) => p[0]?.toUpperCase())
        .join('')
    : 'KW';

  const isFullyVerified =
    matchedMember &&
    matchedMember.status === 'Active' &&
    matchedMember.verificationStatus !== 'Flagged Duplicate';

  const isPendingOrFlagged =
    matchedMember &&
    !isFullyVerified &&
    (matchedMember.status === 'Pending' ||
      matchedMember.status === 'Pending Approval' ||
      matchedMember.verificationStatus === 'Flagged Duplicate');

  const verifiedAtLabel = useMemo(() => {
    return new Date().toLocaleString(undefined, {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  }, [activeQuery]);

  const sampleIds = useMemo(
    () =>
      members.length > 0
        ? members.slice(0, 2).map((m) => m.membershipId)
        : ['KW-SGM-ILW-004821', 'KW-SGM-OFA-004824'],
    [members],
  );

  return (
    <div className="space-y-6 sm:space-y-8 pb-14">
      <PageHeaderBanner
        imageUrl={AD_DIGITAL_PASS_IMAGE_URL}
        imageAlt="Official Kwara State SGM Public Membership Verification"
        kicker="Public Credential Verification · Kwara State SGM Registry"
        title="Verify Digital Membership ID"
        description="Instant public verification of SGM-Hub membership credentials, primary support group assignment, and NDPA-protected VIN integrity across all 16 LGAs."
      >
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-white/15 hover:bg-white/25 border border-white/30 text-white text-xs sm:text-sm font-semibold px-4 py-2 transition-colors no-print"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to SGM-Hub</span>
        </button>
      </PageHeaderBanner>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-6">
        {/* Manual ID / QR Lookup Bar */}
        <form
          onSubmit={handleLookupSubmit}
          className="rounded-2xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 shadow-xs space-y-3 no-print"
        >
          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#94A3B8] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={lookupInput}
                onChange={(e) => setLookupInput(e.target.value)}
                placeholder="Enter Membership ID (e.g. KW-SGM-ILW-004821)..."
                className="w-full min-h-[46px] pl-10 pr-4 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-950 text-base sm:text-sm font-mono-id text-[#0F172A] dark:text-white focus:outline-none focus:border-[#F97316]"
              />
            </div>
            <motion.button
              whileTap={{scale: 0.98}}
              type="submit"
              disabled={loading}
              className="min-h-[46px] px-5 rounded-xl bg-[#F97316] hover:bg-[#EA580C] disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors shrink-0"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <QrCode className="w-4 h-4" />}
              <span>{loading ? 'Checking...' : 'Verify Credential'}</span>
            </motion.button>
          </div>

          {!activeQuery && (
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#475569] dark:text-slate-400">
              <span>Quick sample check:</span>
              {sampleIds.map((sampleId) => (
                <button
                  key={sampleId}
                  type="button"
                  onClick={() => {
                    setLookupInput(sampleId);
                    setActiveQuery(sampleId);
                  }}
                  className="font-mono-id min-h-[34px] px-2.5 py-1 rounded-lg border border-[#FED7AA] dark:border-orange-900 bg-[#FFF7ED] dark:bg-orange-950/40 text-[#EA580C] dark:text-[#FB923C] hover:bg-orange-100 dark:hover:bg-orange-950/60 transition-colors"
                >
                  {sampleId}
                </button>
              ))}
            </div>
          )}
        </form>

        {/* Verification Result */}
        {loading ? (
          <div className="rounded-2xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center space-y-3">
            <Loader2 className="w-8 h-8 text-[#F97316] animate-spin mx-auto" />
            <p className="text-sm font-semibold text-[#0F172A] dark:text-white">
              Verifying credential against Kwara SGM central registry...
            </p>
          </div>
        ) : !activeQuery ? (
          <div className="rounded-2xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-7 sm:p-8 text-center space-y-3">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-[#FFF7ED] dark:bg-orange-950/50 border border-[#FED7AA] dark:border-orange-800/70 flex items-center justify-center">
              <QrCode className="w-7 h-7 text-[#F97316]" />
            </div>
            <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-white">
              Scan a Digital ID QR Code or Enter a Membership ID
            </h2>
            <p className="text-sm text-[#475569] dark:text-slate-400 max-w-md mx-auto">
              Every official KW-SGM Digital Membership ID carries a unique QR verification link to
              confirm authentic ward enrollment and single-group registration.
            </p>
          </div>
        ) : !matchedMember ? (
          <motion.div
            initial={{opacity: 0, y: 6}}
            animate={{opacity: 1, y: 0}}
            className="rounded-2xl border border-red-200 dark:border-red-900 bg-red-50/70 dark:bg-red-950/30 p-6 sm:p-8 text-center space-y-3"
          >
            <XCircle className="w-11 h-11 text-[#DC2626] dark:text-red-400 mx-auto" />
            <h2 className="font-display text-xl font-extrabold text-[#0F172A] dark:text-white">
              Membership Record Not Found
            </h2>
            <p className="text-sm text-[#475569] dark:text-slate-300 max-w-md mx-auto">
              No registered member matches credential{' '}
              <span className="font-mono-id font-bold text-[#DC2626] dark:text-red-400 break-all">
                {activeQuery}
              </span>
              . Public verification requires an exact Membership ID (or sign in for full VIN search).
            </p>
          </motion.div>
        ) : (
          <motion.article
            initial={{opacity: 0, y: 8}}
            animate={{opacity: 1, y: 0}}
            className="rounded-2xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 shadow-lg overflow-hidden"
          >
            {/* Verification Status Strip */}
            <div
              className={`px-4 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b ${
                isFullyVerified
                  ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-900'
                  : isPendingOrFlagged
                  ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-900'
                  : 'bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-900'
              }`}
            >
              <div className="flex items-start sm:items-center gap-3">
                {isFullyVerified ? (
                  <CheckCircle2 className="w-7 h-7 text-[#16A34A] dark:text-emerald-400 shrink-0" />
                ) : isPendingOrFlagged ? (
                  <Clock className="w-7 h-7 text-[#D97706] dark:text-amber-400 shrink-0" />
                ) : (
                  <ShieldAlert className="w-7 h-7 text-[#DC2626] dark:text-red-400 shrink-0" />
                )}
                <div className="min-w-0">
                  <div
                    className={`font-display text-base sm:text-lg font-extrabold ${
                      isFullyVerified
                        ? 'text-[#15803D] dark:text-emerald-300'
                        : isPendingOrFlagged
                        ? 'text-[#B45309] dark:text-amber-300'
                        : 'text-[#DC2626] dark:text-red-300'
                    }`}
                  >
                    {isFullyVerified
                      ? 'Verified Authentic SGM Member'
                      : isPendingOrFlagged
                      ? `Verification Pending (${matchedMember.status})`
                      : `Inactive Membership (${matchedMember.status})`}
                  </div>
                  <div className="text-xs text-[#475569] dark:text-slate-300">
                    Checked {verifiedAtLabel} · Registry Status: {matchedMember.verificationStatus}
                  </div>
                </div>
              </div>

              <div className="self-start sm:self-center flex items-center gap-2 bg-white/90 dark:bg-slate-900 px-3 py-1.5 rounded-xl border border-[#E2E8F0] dark:border-slate-700 shrink-0">
                <ApcLogoMark className="w-6 h-6" />
                <KwaraStateLogoMark className="w-6 h-6" />
                <span className="text-[11px] font-bold text-[#0F172A] dark:text-white">
                  Kwara SGM Seal
                </span>
              </div>
            </div>

            {/* Member Profile Body */}
            <div className="p-4 sm:p-7 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-5">
                {matchedMember.photoUrl ? (
                  <img
                    src={matchedMember.photoUrl}
                    alt={matchedMember.fullName}
                    className="w-24 h-28 rounded-2xl object-cover border border-[#FED7AA] shrink-0"
                  />
                ) : (
                  <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-[#FFF7ED] dark:bg-orange-950/40 border border-[#FED7AA] dark:border-orange-800/70 flex items-center justify-center shrink-0">
                    <span className="font-display text-2xl sm:text-3xl font-extrabold text-[#EA580C] dark:text-[#FB923C]">
                      {initials}
                    </span>
                  </div>
                )}

                <div className="space-y-1.5 min-w-0">
                  <div className="font-mono-id text-sm font-bold text-[#EA580C] dark:text-[#FB923C] break-all">
                    {matchedMember.membershipId}
                  </div>
                  <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[#0F172A] dark:text-white break-words">
                    {matchedMember.fullName}
                  </h2>
                  <p className="text-sm font-semibold text-[#475569] dark:text-slate-300">
                    {matchedMember.position} · Registered {matchedMember.registeredAt}
                  </p>
                </div>
              </div>

              {/* Verification Detail Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-[#E2E8F0] dark:border-slate-800">
                <div className="rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-950 p-4 flex items-center gap-3.5">
                  <GroupAssociationLogo
                    group={matchedGroup ?? undefined}
                    fallbackName={matchedMember.groupName}
                    className="w-12 h-12 shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="text-xs text-[#475569] dark:text-slate-400">
                      Primary Support Group
                    </div>
                    <div className="font-bold text-sm text-[#0F172A] dark:text-white break-words">
                      {matchedMember.groupName}
                    </div>
                    {matchedGroup && (
                      <div className="text-xs text-[#475569] dark:text-slate-400 truncate">
                        Leader: {matchedGroup.coordinatorName}
                      </div>
                    )}
                  </div>
                </div>

                <div className="rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-950 p-4 flex items-start gap-3">
                  <MapPin className="w-5 h-5 text-[#F97316] shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <div className="text-xs text-[#475569] dark:text-slate-400">
                      Local Government &amp; Ward
                    </div>
                    <div className="font-bold text-sm text-[#0F172A] dark:text-white">
                      {matchedMember.lgaName} LGA · {matchedMember.ward} Ward
                    </div>
                    <div className="text-xs text-[#475569] dark:text-slate-400 mt-0.5">
                      Kwara State Grassroots Structure
                    </div>
                  </div>
                </div>

                <div className="rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-950 p-4 flex items-start gap-3">
                  <ShieldCheck className="w-5 h-5 text-[#16A34A] dark:text-emerald-400 shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <div className="text-xs text-[#475569] dark:text-slate-400">
                      Voter VIN Check (NDPA Masked)
                    </div>
                    <div className="font-mono-id font-bold text-sm text-[#0F172A] dark:text-white">
                      {matchedMember.maskedVin}
                    </div>
                    <div className="text-xs text-[#475569] dark:text-slate-400 mt-0.5">
                      Verified on Registry
                    </div>
                  </div>
                </div>

                <div className="rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-950 p-4 flex items-start gap-3">
                  <Users className="w-5 h-5 text-[#F97316] shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <div className="text-xs text-[#475569] dark:text-slate-400">
                      Single-Group Integrity
                    </div>
                    <div className="font-bold text-sm text-[#0F172A] dark:text-white">
                      One Citizen · One VIN · One Primary Group
                    </div>
                    <div className="text-xs text-[#475569] dark:text-slate-400 mt-0.5">
                      Verification: {matchedMember.verificationStatus}
                    </div>
                  </div>
                </div>
              </div>

              {matchedMember.flagReason && (
                <div className="rounded-xl border border-amber-200 dark:border-amber-900 bg-amber-50/70 dark:bg-amber-950/30 p-3.5 text-xs text-amber-900 dark:text-amber-300">
                  <strong>Audit Note:</strong> {matchedMember.flagReason}
                </div>
              )}

              <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3 no-print">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#0F172A] dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 text-white text-xs sm:text-sm font-semibold px-4 py-2 transition-colors"
                >
                  <Printer className="w-4 h-4" />
                  <span>Print Verification Slip</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('login')}
                  className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border border-[#FED7AA] dark:border-orange-800 bg-[#FFF7ED] dark:bg-orange-950/40 text-[#EA580C] dark:text-[#FB923C] text-xs sm:text-sm font-semibold px-4 py-2 transition-colors"
                >
                  <span>Member &amp; Leader Portal</span>
                </button>
              </div>
            </div>
          </motion.article>
        )}
      </div>
    </div>
  );
};
