import React, {useEffect, useMemo, useState} from 'react';
import {AnimatePresence, motion} from 'motion/react';
import {
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  Upload,
  UserCheck,
  ShieldCheck,
  Search,
  Lock,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  ImagePlus,
  KeyRound,
  Sparkles,
} from 'lucide-react';
import {AD_DIGITAL_PASS_IMAGE_URL, KWARA_LGAS} from '../data/kwaraConfig';
import type {AdItem, AuthSession, Member, RouteView, SupportGroup} from '../types';
import {
  fetchWardsByLga,
  registerGroupLeader,
  registerMember,
  resolveReferralCode,
} from '../services/memberService';
import {
  checkVinAndDuplicates,
  getRemainingCooldownSeconds,
  normalizePhone,
  normalizeVin,
  recordSubmissionTimestamp,
  validateVinFormat,
} from '../services/vinValidation';
import {requestPushPermission} from '../services/notificationService';
import {GroupAssociationLogo} from '../components/BrandAssets';
import {MemberIdCard} from '../components/MemberIdCard';
import {AdCarousel} from '../components/AdCarousel';
import {PageHeaderBanner} from '../components/PageHeaderBanner';

interface RegisterPageProps {
  members: Member[];
  groups: SupportGroup[];
  positions: string[];
  ads: AdItem[];
  prefillLgaId?: string;
  initialMode?: 'referral' | 'search' | 'leader';
  initialReferralCode?: string;
  onMemberRegistered: (member: Member) => void;
  onLeaderRegistered: (result: {
    member: Member;
    group: SupportGroup;
    session: AuthSession;
  }) => void;
  onNavigate: (route: RouteView) => void;
  onToast: (type: 'success' | 'error' | 'info', msg: string) => void;
}

export const RegisterPage: React.FC<RegisterPageProps> = ({
  members,
  groups,
  positions,
  ads,
  prefillLgaId,
  initialMode,
  initialReferralCode,
  onMemberRegistered,
  onLeaderRegistered,
  onNavigate,
  onToast,
}) => {
  const [step, setStep] = useState<1 | 2>(1);
  const [submitting, setSubmitting] = useState(false);
  const [createdMember, setCreatedMember] = useState<Member | null>(null);
  const [showOptionalExtras, setShowOptionalExtras] = useState(false);

  // Simple 2-way role intent
  const [roleIntent, setRoleIntent] = useState<'Member' | 'Group Leader'>(
    initialMode === 'leader' ? 'Group Leader' : 'Member',
  );
  const [lockedByGroup, setLockedByGroup] = useState<SupportGroup | null>(() =>
    initialReferralCode ? resolveReferralCode(initialReferralCode) : null,
  );
  const [groupSearchQuery, setGroupSearchQuery] = useState('');

  // Step 1: Essential Personal & Voter Card Info (+ Group Leader Password)
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [voterVin, setVoterVin] = useState('');
  const [residentialAddress, setResidentialAddress] = useState('');
  const [email, setEmail] = useState('');
  const [voterStatus, setVoterStatus] = useState<Member['voterStatus']>(
    'Registered (VIN Verified)',
  );
  const [photoUrl, setPhotoUrl] = useState<string>('');
  const [leaderPassword, setLeaderPassword] = useState('');
  const [leaderConfirmPassword, setLeaderConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Step 2: Town / Group (+ Group Leader Mandatory Logo & Acronym)
  const [lgaId, setLgaId] = useState<string>(prefillLgaId || 'ilorin-west');
  const [fetchedWards, setFetchedWards] = useState<string[]>(() => {
    const match = KWARA_LGAS.find((l) => l.id === (prefillLgaId || 'ilorin-west'));
    return match ? match.wards : KWARA_LGAS[0].wards;
  });
  const [loadingWards, setLoadingWards] = useState(false);
  const [ward, setWard] = useState<string>('');
  const [groupId, setGroupId] = useState<string>(groups[0]?.id || '');
  const [leaderCreateNewGroup, setLeaderCreateNewGroup] = useState(true);
  const [leaderGroupName, setLeaderGroupName] = useState('');
  const [leaderGroupAcronym, setLeaderGroupAcronym] = useState('');
  const [leaderAcronymTouched, setLeaderAcronymTouched] = useState(false);
  const [leaderFocusArea, setLeaderFocusArea] = useState('');
  const [leaderGroupLogoUrl, setLeaderGroupLogoUrl] = useState('');
  const [positionSelection, setPositionSelection] = useState<string>('Member');
  const [customPosition, setCustomPosition] = useState<string>('');
  const [ndpaConsent, setNdpaConsent] = useState(false);
  const [honeypot, setHoneypot] = useState('');
  const [humanVerified, setHumanVerified] = useState(false);
  const [cooldownSeconds, setCooldownSeconds] = useState(0);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (initialReferralCode) {
      const matched = resolveReferralCode(initialReferralCode);
      if (matched) {
        setLockedByGroup(matched);
        setRoleIntent('Member');
        setLgaId(matched.lgaId);
        setWard(matched.ward);
        setGroupId(matched.id);
      }
    }
  }, [initialReferralCode]);

  useEffect(() => {
    if (initialMode === 'leader') {
      setRoleIntent('Group Leader');
      setPositionSelection('Group Leader');
      setLockedByGroup(null);
    } else if (initialMode === 'search' || initialMode === 'referral') {
      setRoleIntent('Member');
      if (positionSelection === 'Group Leader') {
        setPositionSelection('Member');
      }
    }
  }, [initialMode]);

  useEffect(() => {
    if (prefillLgaId && !lockedByGroup && KWARA_LGAS.some((l) => l.id === prefillLgaId)) {
      setLgaId(prefillLgaId);
    }
  }, [prefillLgaId, lockedByGroup]);

  useEffect(() => {
    if (cooldownSeconds <= 0) return;
    const t = window.setInterval(() => {
      setCooldownSeconds(getRemainingCooldownSeconds());
    }, 500);
    return () => window.clearInterval(t);
  }, [cooldownSeconds]);

  const selectedLga = useMemo(
    () => KWARA_LGAS.find((l) => l.id === lgaId) ?? KWARA_LGAS[0],
    [lgaId],
  );

  // Auto-fetch wards whenever selected LGA changes (or is pre-selected before registration)
  useEffect(() => {
    let active = true;
    setLoadingWards(true);
    void fetchWardsByLga(lgaId).then((wards) => {
      if (!active) return;
      setFetchedWards(wards);
      setLoadingWards(false);
      if (!lockedByGroup) {
        setWard((curr) => (wards.includes(curr) ? curr : wards[0] || ''));
      }
    });
    return () => {
      active = false;
    };
  }, [lgaId, lockedByGroup]);

  // Show groups matching selected LGA first (or search query across all groups)
  const filteredGroups = useMemo(() => {
    const q = groupSearchQuery.trim().toLowerCase();
    const list = groups.filter((g) => {
      const lga = KWARA_LGAS.find((l) => l.id === g.lgaId);
      if (!q) return true;
      return (
        g.name.toLowerCase().includes(q) ||
        g.acronym.toLowerCase().includes(q) ||
        g.ward.toLowerCase().includes(q) ||
        (lga && lga.name.toLowerCase().includes(q))
      );
    });
    return [...list].sort((a, b) => {
      const aMatch = a.lgaId === lgaId ? 0 : 1;
      const bMatch = b.lgaId === lgaId ? 0 : 1;
      return aMatch - bMatch;
    });
  }, [groups, groupSearchQuery, lgaId]);

  const regAds = useMemo(
    () => ads.filter((a) => a.placement === 'Registration Page' && a.active),
    [ads],
  );

  const normalizedVinPreview = useMemo(() => normalizeVin(voterVin), [voterVin]);

  const computedAcronym = useMemo(() => {
    const raw = leaderGroupAcronym.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
    if (raw.length >= 2) return raw.slice(0, 8);
    const initials = leaderGroupName
      .split(/\s+/)
      .filter(Boolean)
      .map((w) => w[0]?.toUpperCase() || '')
      .join('')
      .replace(/[^A-Z0-9]/g, '');
    return (initials || 'GRP').slice(0, 8);
  }, [leaderGroupAcronym, leaderGroupName]);

  const selectedExistingGroup = useMemo(
    () => groups.find((g) => g.id === groupId),
    [groups, groupId],
  );

  const previewReferralCode = useMemo(() => {
    if (roleIntent === 'Group Leader' && !leaderCreateNewGroup && selectedExistingGroup) {
      return selectedExistingGroup.referralCode;
    }
    return `KWSGM-${selectedLga.code}-${computedAcronym}`;
  }, [roleIntent, leaderCreateNewGroup, selectedExistingGroup, selectedLga.code, computedAcronym]);

  const handleSelectGroupCard = (g: SupportGroup) => {
    setLockedByGroup(null);
    setGroupId(g.id);
    setLgaId(g.lgaId);
    setWard(g.ward);
    if (g.logoUrl && !leaderGroupLogoUrl) {
      setLeaderGroupLogoUrl(g.logoUrl);
    }
    setErrors((prev) => {
      const next = {...prev};
      delete next.duplicateCheck;
      delete next.groupId;
      delete next.leaderGroupLogo;
      return next;
    });
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      onToast('error', 'Passport photo must be smaller than 2MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPhotoUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleGroupLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      onToast('error', 'Support Group Logo must be smaller than 2MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setLeaderGroupLogoUrl(reader.result);
        setErrors((prev) => {
          const next = {...prev};
          delete next.leaderGroupLogo;
          return next;
        });
      }
    };
    reader.readAsDataURL(file);
  };

  const validateStep1 = (): boolean => {
    const nextErrors: Record<string, string> = {};
    if (fullName.trim().length < 3) {
      nextErrors.fullName = 'Please write your full name.';
    }
    const cleanPhone = phone.replace(/[\s-]/g, '');
    const ngPhoneRegex = /^(\+?234|0)[789][01]\d{8}$/;
    if (!ngPhoneRegex.test(cleanPhone)) {
      nextErrors.phone = 'Enter an 11-digit Nigerian phone number (e.g. 08031234567).';
    }
    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      nextErrors.email = 'Please check your email address or leave it empty.';
    }
    if (residentialAddress.trim().length < 4) {
      nextErrors.residentialAddress = 'Please write your street or town area.';
    }
    const vinResult = validateVinFormat(voterVin);
    if (!vinResult.valid) {
      nextErrors.voterVin =
        vinResult.error || 'Please enter the Voter Card Number (VIN) from your PVC.';
    }

    if (roleIntent === 'Group Leader') {
      if (leaderPassword.length < 6) {
        nextErrors.leaderPassword =
          'Create a password of at least 6 characters for your Group Leader dashboard.';
      }
      if (leaderConfirmPassword !== leaderPassword) {
        nextErrors.leaderConfirmPassword = 'Passwords do not match. Please re-type.';
      }
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (honeypot.trim().length > 0) {
      onToast('error', 'Automated submission blocked.');
      return;
    }

    const rem = getRemainingCooldownSeconds();
    if (rem > 0) {
      setCooldownSeconds(rem);
      setErrors({
        cooldown: `Please wait ${rem}s before registering another person.`,
      });
      return;
    }

    const nextErrors: Record<string, string> = {};
    if (!lgaId) nextErrors.lgaId = 'Please pick your Local Government.';
    if (!ward) nextErrors.ward = 'Please pick your Ward.';

    const vinResult = validateVinFormat(voterVin);
    if (!vinResult.valid) {
      nextErrors.voterVin = vinResult.error || 'Please check your Voter Card Number (VIN).';
    }

    if (roleIntent === 'Group Leader') {
      if (leaderPassword.length < 6) {
        nextErrors.leaderPassword = 'Password must be at least 6 characters.';
      }
      if (leaderConfirmPassword !== leaderPassword) {
        nextErrors.leaderConfirmPassword = 'Passwords do not match.';
      }
      if (leaderCreateNewGroup) {
        if (leaderGroupName.trim().length < 3) {
          nextErrors.leaderGroupName = 'Enter your Support Group full name.';
        }
        if (computedAcronym.length < 2) {
          nextErrors.leaderGroupAcronym = 'Enter a short 2–8 letter Group Acronym (e.g. KYV).';
        }
        if (!leaderGroupLogoUrl.trim()) {
          nextErrors.leaderGroupLogo =
            'Uploading your Support Group Logo is mandatory so members recognize your group.';
        }
      } else {
        if (!groupId) {
          nextErrors.groupId = 'Please select the Support Group you lead.';
        }
        const effectiveLogo = leaderGroupLogoUrl.trim() || selectedExistingGroup?.logoUrl || '';
        if (!effectiveLogo) {
          nextErrors.leaderGroupLogo =
            'Please upload a Support Group Logo so members can recognize your group.';
        }
      }
    } else {
      if (!groupId) nextErrors.groupId = 'Please tap a Support Group to join.';
      if (positionSelection === '__custom__' && customPosition.trim().length < 2) {
        nextErrors.customPosition = 'Please write your title.';
      }
      if (vinResult.valid && groupId) {
        const dup = checkVinAndDuplicates({
          normalizedVin: vinResult.normalized,
          normalizedPhone: normalizePhone(phone),
          fullName,
          lgaId,
          groupId,
          roleIntent,
          existingMembers: members,
        });
        if (!dup.ok) {
          nextErrors.duplicateCheck = dup.error || 'This Voter VIN is already registered.';
        }
      }
    }

    if (!humanVerified) {
      nextErrors.humanCheck = 'Please tap the green confirm box below to show you are a real person.';
    }
    if (!ndpaConsent) {
      nextErrors.ndpaConsent = 'Please tick the box to confirm your details.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setSubmitting(true);
    try {
      if (roleIntent === 'Group Leader') {
        const effectiveLogo = leaderGroupLogoUrl.trim() || selectedExistingGroup?.logoUrl || '';
        const res = await registerGroupLeader({
          fullName,
          phone,
          email,
          residentialAddress,
          voterStatus,
          voterVin: normalizedVinPreview,
          photoUrl: photoUrl || undefined,
          password: leaderPassword,
          lgaId,
          ward,
          createNewGroup: leaderCreateNewGroup,
          groupId: leaderCreateNewGroup ? undefined : groupId,
          groupName: leaderCreateNewGroup ? leaderGroupName.trim() : undefined,
          groupAcronym: leaderCreateNewGroup ? computedAcronym : undefined,
          focusArea: leaderFocusArea.trim() || undefined,
          groupLogoUrl: effectiveLogo,
          ndpaConsent,
        });

        recordSubmissionTimestamp();
        setCooldownSeconds(8);
        void requestPushPermission();
        onToast(
          'success',
          `Dashboard ready! Invite code ${res.group.referralCode} created for ${res.group.name}.`,
        );
        onLeaderRegistered(res);
        return;
      }

      const resolvedPosition =
        positionSelection === '__custom__' ? customPosition.trim() : positionSelection;

      const member = await registerMember({
        fullName,
        phone,
        email,
        residentialAddress,
        voterStatus,
        voterVin: normalizedVinPreview,
        photoUrl: photoUrl || undefined,
        lgaId,
        ward,
        groupId,
        position: resolvedPosition,
        roleIntent: 'Member',
        referredByCode: lockedByGroup?.referralCode,
        ndpaConsent,
      });

      recordSubmissionTimestamp();
      setCooldownSeconds(8);
      setCreatedMember(member);
      onMemberRegistered(member);
      void requestPushPermission();
      onToast(
        'info',
        `Submitted! Your Group Leader has been notified to approve ID ${member.membershipId}.`,
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to save registration.';
      setErrors({submitError: msg});
      onToast('error', msg);
    } finally {
      setSubmitting(false);
    }
  };

  const resetWizard = () => {
    setCreatedMember(null);
    setStep(1);
    setFullName('');
    setPhone('');
    setEmail('');
    setResidentialAddress('');
    setVoterVin('');
    setPhotoUrl('');
    setLeaderPassword('');
    setLeaderConfirmPassword('');
    setLeaderGroupName('');
    setLeaderGroupAcronym('');
    setLeaderAcronymTouched(false);
    setLeaderFocusArea('');
    setLeaderGroupLogoUrl('');
    setNdpaConsent(false);
    setHumanVerified(false);
    setErrors({});
  };

  return (
    <div className="space-y-8 pb-14">
      <PageHeaderBanner
        imageUrl={AD_DIGITAL_PASS_IMAGE_URL}
        imageAlt="Kwara State grassroots coordinator holding smartphone during easy registration"
        kicker="Easy 2-Step Registration · For Members & Group Leaders"
        title={
          createdMember
            ? 'Welcome! Your SGM ID Card Is Ready'
            : 'Simple Member & Group Leader Sign-Up'
        }
        description={
          createdMember
            ? 'Save or print your official KW-SGM ID card below. Keep it on your phone for meetings.'
            : 'Fill your basic details in Step 1, pick your town and support group in Step 2, and get your Digital ID immediately.'
        }
      />

      <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-6">
        {createdMember ? (
          <div className="space-y-8">
            <div
              className={`rounded-2xl border p-4 flex items-start gap-3 ${
                createdMember.status === 'Pending Approval'
                  ? 'border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200'
                  : 'border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200'
              }`}
            >
              {createdMember.status === 'Pending Approval' ? (
                <AlertTriangle className="w-5 h-5 text-[#D97706] dark:text-amber-400 shrink-0 mt-0.5" />
              ) : (
                <CheckCircle2 className="w-5 h-5 text-[#16A34A] dark:text-emerald-400 shrink-0 mt-0.5" />
              )}
              <div className="text-sm space-y-1">
                <p className="font-bold">
                  {createdMember.status === 'Pending Approval'
                    ? 'Registration Submitted — Awaiting Group Leader Approval'
                    : 'Registration Complete!'}
                </p>
                <p>
                  ID Number: <span className="font-mono-id font-bold">{createdMember.membershipId}</span>{' '}
                  · Group: <strong>{createdMember.groupName}</strong> ({createdMember.lgaName} ·{' '}
                  {createdMember.ward}).
                </p>
                {createdMember.status === 'Pending Approval' && (
                  <p className="text-xs opacity-90">
                    Your Group Leader has been notified to verify and approve your membership so
                    your Digital ID becomes officially validated.
                  </p>
                )}
              </div>
            </div>

            <MemberIdCard
              member={createdMember}
              group={groups.find((g) => g.id === createdMember.groupId)}
            />

            <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-[#E2E8F0] dark:border-slate-800">
              <button
                type="button"
                onClick={resetWizard}
                className="min-h-[46px] rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white text-sm font-semibold px-5 py-2.5 transition-colors"
              >
                Register Another Person
              </button>
              <button
                type="button"
                onClick={() => onNavigate('member')}
                className="min-h-[46px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-[#F8FAFC] dark:hover:bg-slate-800 text-[#0F172A] dark:text-white text-sm font-semibold px-5 py-2.5 transition-colors"
              >
                Open My Member Portal
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Simple Role Selector: 2 Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[
                {
                  role: 'Member' as const,
                  title: 'I am a Member',
                  sub: 'Join a support group in my ward',
                },
                {
                  role: 'Group Leader' as const,
                  title: 'I am a Group Leader',
                  sub: 'Register to manage my group',
                },
              ].map((item) => {
                const active = roleIntent === item.role;
                return (
                  <button
                    key={item.role}
                    type="button"
                    onClick={() => {
                      setRoleIntent(item.role);
                      if (item.role === 'Group Leader') {
                        setPositionSelection('Group Leader');
                        setLockedByGroup(null);
                      } else if (positionSelection === 'Group Leader') {
                        setPositionSelection('Member');
                      }
                    }}
                    className={`min-h-[56px] text-left rounded-2xl border p-3.5 sm:p-4 transition-colors ${
                      active
                        ? 'border-[#F97316] bg-[#FFF7ED] dark:bg-orange-950/35'
                        : 'border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-[#FED7AA]'
                    }`}
                  >
                    <div
                      className={`font-display text-sm sm:text-base font-bold ${
                        active
                          ? 'text-[#EA580C] dark:text-[#FB923C]'
                          : 'text-[#0F172A] dark:text-white'
                      }`}
                    >
                      {item.title}
                    </div>
                    <div className="text-xs text-[#475569] dark:text-slate-400 mt-0.5">
                      {item.sub}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Clean 2-Step Progress Bar */}
            <div aria-label="Registration steps" className="grid grid-cols-2 gap-2 sm:gap-3">
              {[
                {num: 1 as const, shortLabel: 'Your Details', label: 'Step 1 · Your Details'},
                {num: 2 as const, shortLabel: 'Group & Finish', label: 'Step 2 · Pick Group & Finish'},
              ].map((item) => {
                const active = step === item.num;
                const completed = step > item.num;
                return (
                  <button
                    key={item.num}
                    type="button"
                    onClick={() => {
                      if (item.num === 1 || validateStep1()) setStep(item.num);
                    }}
                    className={`min-h-[48px] rounded-xl border p-2.5 sm:p-3.5 flex items-center gap-2 text-left transition-colors min-w-0 ${
                      active
                        ? 'border-[#F97316] bg-[#FFF7ED] dark:bg-orange-950/35'
                        : completed
                        ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30'
                        : 'border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900'
                    }`}
                  >
                    <span
                      className={`w-6 h-6 sm:w-7 sm:h-7 rounded-full text-xs font-bold flex items-center justify-center shrink-0 ${
                        active
                          ? 'bg-[#F97316] text-white'
                          : completed
                          ? 'bg-[#16A34A] text-white'
                          : 'bg-slate-200 dark:bg-slate-800 text-[#475569] dark:text-slate-300'
                      }`}
                    >
                      {completed ? '✓' : item.num}
                    </span>
                    <span
                      className={`text-xs sm:text-sm font-bold truncate ${
                        active
                          ? 'text-[#EA580C] dark:text-[#FB923C]'
                          : 'text-[#0F172A] dark:text-white'
                      }`}
                    >
                      <span className="sm:hidden">{item.shortLabel}</span>
                      <span className="hidden sm:inline">{item.label}</span>
                    </span>
                  </button>
                );
              })}
            </div>

            <form
              onSubmit={handleSubmit}
              className="rounded-2xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-7 space-y-5"
              noValidate
            >
              {/* Hidden Honeypot Anti-Bot Field */}
              <div className="sr-only" aria-hidden="true">
                <label htmlFor="sgm-website-hp">Leave this field empty</label>
                <input
                  id="sgm-website-hp"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={honeypot}
                  onChange={(e) => setHoneypot(e.target.value)}
                />
              </div>

              {/* STEP 1: Essential Details Only */}
              <AnimatePresence mode="wait">
                {step === 1 && (
                  <motion.div
                    key="reg-step-1"
                    initial={{opacity: 0, x: -12}}
                    animate={{opacity: 1, x: 0}}
                    exit={{opacity: 0, x: 12}}
                    transition={{duration: 0.18}}
                    className="space-y-4"
                  >
                  <div className="border-b border-[#E2E8F0] dark:border-slate-800 pb-3">
                    <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-white">
                      Step 1: Tell Us About Yourself
                    </h2>
                    <p className="text-xs text-[#475569] dark:text-slate-400 mt-0.5">
                      Only 4 quick fields needed. Write them just as they appear on your card.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="reg-fullname" className="block text-sm font-semibold text-[#0F172A] dark:text-slate-200 mb-1.5">
                        1. Full Name <span className="text-[#DC2626]">*</span>
                      </label>
                      <input
                        id="reg-fullname"
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="e.g. Aishat Ibrahim"
                        className="w-full min-h-[48px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-base text-[#0F172A] dark:text-white focus:outline-none focus:border-[#F97316]"
                      />
                      {errors.fullName && (
                        <p className="text-xs font-medium text-[#DC2626] mt-1">{errors.fullName}</p>
                      )}
                    </div>

                    <div>
                      <label htmlFor="reg-phone" className="block text-sm font-semibold text-[#0F172A] dark:text-slate-200 mb-1.5">
                        2. Phone Number <span className="text-[#DC2626]">*</span>
                      </label>
                      <input
                        id="reg-phone"
                        type="tel"
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="e.g. 08031234567"
                        className="w-full min-h-[48px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-base text-[#0F172A] dark:text-white focus:outline-none focus:border-[#F97316]"
                      />
                      {errors.phone && (
                        <p className="text-xs font-medium text-[#DC2626] mt-1">{errors.phone}</p>
                      )}
                    </div>

                    <div className="sm:col-span-2 rounded-xl border border-[#FED7AA] dark:border-orange-800/70 bg-[#FFF7ED]/50 dark:bg-orange-950/30 p-4 space-y-1.5">
                      <label htmlFor="reg-vin" className="block text-sm font-bold text-[#0F172A] dark:text-white">
                        3. Voter&apos;s Card Number (VIN) <span className="text-[#DC2626]">*</span>
                      </label>
                      <p className="text-xs text-[#475569] dark:text-slate-300">
                        Copy the long number written on the front of your INEC Voter&apos;s Card (PVC).
                      </p>
                      <input
                        id="reg-vin"
                        type="text"
                        required
                        value={voterVin}
                        onChange={(e) => setVoterVin(e.target.value)}
                        placeholder="e.g. 90F5B12840039174821"
                        className="w-full min-h-[48px] rounded-xl border border-[#FED7AA] dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 font-mono-id text-base text-[#0F172A] dark:text-white uppercase focus:outline-none focus:border-[#F97316]"
                      />
                      {errors.voterVin && (
                        <p className="text-xs font-semibold text-[#DC2626] mt-1">{errors.voterVin}</p>
                      )}
                    </div>

                    <div className="sm:col-span-2">
                      <label htmlFor="reg-address" className="block text-sm font-semibold text-[#0F172A] dark:text-slate-200 mb-1.5">
                        4. Home Street or Town Area <span className="text-[#DC2626]">*</span>
                      </label>
                      <input
                        id="reg-address"
                        type="text"
                        required
                        value={residentialAddress}
                        onChange={(e) => setResidentialAddress(e.target.value)}
                        placeholder="e.g. Alanamu Area, Ilorin"
                        className="w-full min-h-[48px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-base text-[#0F172A] dark:text-white focus:outline-none focus:border-[#F97316]"
                      />
                      {errors.residentialAddress && (
                        <p className="text-xs font-medium text-[#DC2626] mt-1">
                          {errors.residentialAddress}
                        </p>
                      )}
                    </div>

                    {roleIntent === 'Group Leader' && (
                      <div className="sm:col-span-2 rounded-xl border border-[#FED7AA] dark:border-orange-800/70 bg-[#FFF7ED]/70 dark:bg-orange-950/30 p-4 space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 text-sm font-bold text-[#0F172A] dark:text-white">
                            <KeyRound className="w-4 h-4 text-[#F97316]" />
                            <span>5. Create Group Leader Portal Password <span className="text-[#DC2626]">*</span></span>
                          </div>
                          <button
                            type="button"
                            onClick={() => setShowPassword((v) => !v)}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-[#EA580C] dark:text-[#FB923C]"
                          >
                            {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                            <span>{showPassword ? 'Hide' : 'Show'}</span>
                          </button>
                        </div>
                        <p className="text-xs text-[#475569] dark:text-slate-300">
                          You will be logged directly into your Group Leader Dashboard after submitting, and use this password for future sign-ins.
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label htmlFor="leader-password" className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200 mb-1">
                              Password (min. 6 characters) <span className="text-[#DC2626]">*</span>
                            </label>
                            <input
                              id="leader-password"
                              type={showPassword ? 'text' : 'password'}
                              required
                              value={leaderPassword}
                              onChange={(e) => setLeaderPassword(e.target.value)}
                              placeholder="Create a secure password"
                              className="w-full min-h-[46px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-sm text-[#0F172A] dark:text-white focus:outline-none focus:border-[#F97316]"
                            />
                            {errors.leaderPassword && (
                              <p className="text-xs font-medium text-[#DC2626] mt-1">
                                {errors.leaderPassword}
                              </p>
                            )}
                          </div>
                          <div>
                            <label htmlFor="leader-confirm-password" className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200 mb-1">
                              Confirm Password <span className="text-[#DC2626]">*</span>
                            </label>
                            <input
                              id="leader-confirm-password"
                              type={showPassword ? 'text' : 'password'}
                              required
                              value={leaderConfirmPassword}
                              onChange={(e) => setLeaderConfirmPassword(e.target.value)}
                              placeholder="Re-type password"
                              className="w-full min-h-[46px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-sm text-[#0F172A] dark:text-white focus:outline-none focus:border-[#F97316]"
                            />
                            {errors.leaderConfirmPassword && (
                              <p className="text-xs font-medium text-[#DC2626] mt-1">
                                {errors.leaderConfirmPassword}
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Collapsible Optional Fields so Screen Stays Clean */}
                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={() => setShowOptionalExtras((v) => !v)}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#EA580C] dark:text-[#FB923C] hover:underline"
                    >
                      {showOptionalExtras ? (
                        <ChevronUp className="w-4 h-4" />
                      ) : (
                        <ChevronDown className="w-4 h-4" />
                      )}
                      <span>Optional: Add Passport Photo or Email</span>
                    </button>

                    {showOptionalExtras && (
                      <div className="mt-3 grid grid-cols-1 sm:grid-cols-3 gap-3 rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-950 p-3.5">
                        <div>
                          <label htmlFor="reg-email" className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200 mb-1">
                            Email (Optional)
                          </label>
                          <input
                            id="reg-email"
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="name@example.com"
                            className="w-full min-h-[42px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs text-[#0F172A] dark:text-white"
                          />
                          {errors.email && (
                            <p className="text-xs text-[#DC2626] mt-1">{errors.email}</p>
                          )}
                        </div>

                        <div>
                          <label htmlFor="reg-voter-status" className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200 mb-1">
                            Card Status
                          </label>
                          <select
                            id="reg-voter-status"
                            value={voterStatus}
                            onChange={(e) =>
                              setVoterStatus(e.target.value as Member['voterStatus'])
                            }
                            className="w-full min-h-[42px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-xs text-[#0F172A] dark:text-white"
                          >
                            <option value="Registered (VIN Verified)">Have PVC Card</option>
                            <option value="Registered (Awaiting Card)">Awaiting PVC Card</option>
                          </select>
                        </div>

                        <div>
                          <span className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200 mb-1">
                            Passport Photo
                          </span>
                          <div className="flex items-center gap-2">
                            {photoUrl && (
                              <img
                                src={photoUrl}
                                alt="Passport preview"
                                className="w-10 h-10 rounded-lg object-cover border border-[#FED7AA]"
                              />
                            )}
                            <label className="min-h-[42px] flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs font-semibold text-[#0F172A] dark:text-white cursor-pointer">
                              <Upload className="w-3.5 h-3.5 text-[#F97316]" />
                              <span>{photoUrl ? 'Change' : 'Upload'}</span>
                              <input
                                type="file"
                                accept="image/*"
                                onChange={handlePhotoUpload}
                                className="sr-only"
                              />
                            </label>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="pt-4 border-t border-[#E2E8F0] dark:border-slate-800 flex justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        if (validateStep1()) setStep(2);
                      }}
                      className="w-full sm:w-auto min-h-[50px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white text-sm sm:text-base font-bold px-7 py-3 transition-colors shadow-sm"
                    >
                      <span>Next: Choose Your Group</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                  </motion.div>
                )}

                {/* STEP 2: Pick LGA, Ward & Group + 1-Tap Confirm */}
                {step === 2 && (
                  <motion.div
                    key="reg-step-2"
                    initial={{opacity: 0, x: 12}}
                    animate={{opacity: 1, x: 0}}
                    exit={{opacity: 0, x: -12}}
                    transition={{duration: 0.18}}
                    className="space-y-5"
                  >
                  <div className="border-b border-[#E2E8F0] dark:border-slate-800 pb-3">
                    <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-white">
                      Step 2: Pick Your Town, Group &amp; Finish
                    </h2>
                    <p className="text-xs text-[#475569] dark:text-slate-400 mt-0.5">
                      Choose your Local Government, tap your Support Group, and tap Finish below.
                    </p>
                  </div>

                  {lockedByGroup ? (
                    <div className="rounded-xl border border-[#FED7AA] dark:border-orange-800 bg-[#FFF7ED] dark:bg-orange-950/35 p-4 space-y-1.5">
                      <div className="flex items-center gap-2 text-xs font-bold text-[#EA580C] dark:text-[#FB923C]">
                        <Lock className="w-4 h-4" />
                        <span>Selected Support Group</span>
                      </div>
                      <div className="text-sm font-bold text-[#0F172A] dark:text-white">
                        {lockedByGroup.name}
                      </div>
                      <div className="text-xs text-[#475569] dark:text-slate-300">
                        {selectedLga.name} · {ward} Ward
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label htmlFor="reg-lga" className="block text-sm font-semibold text-[#0F172A] dark:text-slate-200 mb-1.5">
                            Local Government Area <span className="text-[#DC2626]">*</span>
                          </label>
                          <select
                            id="reg-lga"
                            value={lgaId}
                            onChange={(e) => setLgaId(e.target.value)}
                            className="w-full min-h-[48px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-sm text-[#0F172A] dark:text-white"
                          >
                            {KWARA_LGAS.map((lga) => (
                              <option key={lga.id} value={lga.id}>
                                {lga.name} ({lga.zone})
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <div className="flex items-center justify-between mb-1.5">
                            <label htmlFor="reg-ward" className="block text-sm font-semibold text-[#0F172A] dark:text-slate-200">
                              Ward <span className="text-[#DC2626]">*</span>
                            </label>
                            <span className="text-[11px] font-medium text-[#EA580C] dark:text-[#FB923C]">
                              {loadingWards
                                ? 'Fetching wards...'
                                : `${fetchedWards.length} wards loaded`}
                            </span>
                          </div>
                          <select
                            id="reg-ward"
                            value={ward}
                            disabled={loadingWards}
                            onChange={(e) => setWard(e.target.value)}
                            className="w-full min-h-[48px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-sm text-[#0F172A] dark:text-white disabled:opacity-60"
                          >
                            {fetchedWards.map((w) => (
                              <option key={w} value={w}>
                                {w}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      {/* Group Leader Setup OR Member Group Picker */}
                      {roleIntent === 'Group Leader' ? (
                        <div className="rounded-xl border border-[#FED7AA] dark:border-orange-800/70 bg-[#FFF7ED]/50 dark:bg-orange-950/25 p-4 space-y-4">
                          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#FED7AA]/70 dark:border-orange-800/50 pb-3">
                            <div>
                              <h3 className="font-display text-sm sm:text-base font-bold text-[#0F172A] dark:text-white">
                                Support Group &amp; Official Logo Setup
                              </h3>
                              <p className="text-xs text-[#475569] dark:text-slate-300">
                                Your Group Acronym is embedded inside your unique Invite Code &amp; Member IDs.
                              </p>
                            </div>
                            <div className="inline-flex w-full sm:w-auto rounded-xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 p-1">
                              <button
                                type="button"
                                onClick={() => setLeaderCreateNewGroup(true)}
                                className={`flex-1 sm:flex-none min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                                  leaderCreateNewGroup
                                    ? 'bg-[#F97316] text-white'
                                    : 'text-[#475569] dark:text-slate-300'
                                }`}
                              >
                                Create New Group
                              </button>
                              <button
                                type="button"
                                onClick={() => setLeaderCreateNewGroup(false)}
                                className={`flex-1 sm:flex-none min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                                  !leaderCreateNewGroup
                                    ? 'bg-[#F97316] text-white'
                                    : 'text-[#475569] dark:text-slate-300'
                                }`}
                              >
                                Lead Existing Group
                              </button>
                            </div>
                          </div>

                          {leaderCreateNewGroup ? (
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                              <div className="sm:col-span-2">
                                <label htmlFor="leader-group-name" className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200 mb-1">
                                  Support Group Full Name <span className="text-[#DC2626]">*</span>
                                </label>
                                <input
                                  id="leader-group-name"
                                  type="text"
                                  value={leaderGroupName}
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    setLeaderGroupName(val);
                                    if (!leaderAcronymTouched) {
                                      const auto = val
                                        .split(/\s+/)
                                        .filter(Boolean)
                                        .map((w) => w[0]?.toUpperCase() || '')
                                        .join('')
                                        .replace(/[^A-Z0-9]/g, '')
                                        .slice(0, 8);
                                      setLeaderGroupAcronym(auto);
                                    }
                                  }}
                                  placeholder="e.g. Kwara Progressive Women Forum"
                                  className="w-full min-h-[46px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-sm text-[#0F172A] dark:text-white"
                                />
                                {errors.leaderGroupName && (
                                  <p className="text-xs font-medium text-[#DC2626] mt-1">
                                    {errors.leaderGroupName}
                                  </p>
                                )}
                              </div>

                              <div>
                                <label htmlFor="leader-group-acronym" className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200 mb-1">
                                  Acronym (In ID/Code) <span className="text-[#DC2626]">*</span>
                                </label>
                                <input
                                  id="leader-group-acronym"
                                  type="text"
                                  maxLength={8}
                                  value={leaderGroupAcronym}
                                  onChange={(e) => {
                                    setLeaderAcronymTouched(true);
                                    setLeaderGroupAcronym(e.target.value.toUpperCase());
                                  }}
                                  placeholder="e.g. KPWF"
                                  className="w-full min-h-[46px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 font-mono-id text-sm uppercase text-[#0F172A] dark:text-white"
                                />
                                {errors.leaderGroupAcronym && (
                                  <p className="text-xs font-medium text-[#DC2626] mt-1">
                                    {errors.leaderGroupAcronym}
                                  </p>
                                )}
                              </div>

                              <div className="sm:col-span-3">
                                <label htmlFor="leader-focus-area" className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200 mb-1">
                                  Mobilization Focus Area (Optional)
                                </label>
                                <input
                                  id="leader-focus-area"
                                  type="text"
                                  value={leaderFocusArea}
                                  onChange={(e) => setLeaderFocusArea(e.target.value)}
                                  placeholder="e.g. Youth Outreach, Market Women, Artisans, Ward Mobilization"
                                  className="w-full min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-sm text-[#0F172A] dark:text-white"
                                />
                              </div>
                            </div>
                          ) : (
                            <div className="space-y-2.5">
                              <div className="relative">
                                <Search className="w-4 h-4 text-[#94A3B8] absolute left-3.5 top-1/2 -translate-y-1/2" />
                                <input
                                  type="search"
                                  value={groupSearchQuery}
                                  onChange={(e) => setGroupSearchQuery(e.target.value)}
                                  placeholder="Search existing group by name, acronym, or town..."
                                  className="w-full min-h-[44px] pl-10 pr-4 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-[#0F172A] dark:text-white"
                                />
                              </div>
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-52 overflow-y-auto pr-1">
                                {filteredGroups.map((g) => {
                                  const lga = KWARA_LGAS.find((l) => l.id === g.lgaId);
                                  const active = g.id === groupId;
                                  return (
                                    <button
                                      key={g.id}
                                      type="button"
                                      onClick={() => handleSelectGroupCard(g)}
                                      className={`text-left rounded-xl p-3 border transition-colors flex items-center gap-3 ${
                                        active
                                          ? 'border-[#F97316] bg-[#FFF7ED] dark:bg-orange-950/40 ring-1 ring-[#F97316]'
                                          : 'border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-[#FED7AA]'
                                      }`}
                                    >
                                      <GroupAssociationLogo group={g} className="w-10 h-10 shrink-0" />
                                      <div className="min-w-0 flex-1">
                                        <div className="flex items-center justify-between gap-1.5">
                                          <span className="font-display text-xs sm:text-sm font-bold text-[#0F172A] dark:text-white truncate">
                                            {g.name}
                                          </span>
                                          {active && <CheckCircle2 className="w-4 h-4 text-[#F97316] shrink-0" />}
                                        </div>
                                        <div className="text-[11px] text-[#475569] dark:text-slate-400 mt-0.5 truncate">
                                          {g.acronym} · {lga?.name || g.lgaId} · {g.ward}
                                        </div>
                                      </div>
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          )}

                          {/* Mandatory Group Logo Upload + Live Unique Code Preview */}
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                            <div className="rounded-xl border border-[#FED7AA] dark:border-orange-800 bg-white dark:bg-slate-950 p-3.5 space-y-2">
                              <div className="text-xs font-bold text-[#0F172A] dark:text-white">
                                Support Group Logo <span className="text-[#DC2626]">* Mandatory</span>
                              </div>
                              <p className="text-[11px] text-[#475569] dark:text-slate-400">
                                Displayed on member search cards, ID cards, and your dashboard.
                              </p>
                              <div className="flex items-center gap-3">
                                <GroupAssociationLogo
                                  group={{
                                    name: leaderCreateNewGroup
                                      ? leaderGroupName || 'SGM Group'
                                      : selectedExistingGroup?.name || 'SGM Group',
                                    acronym: leaderCreateNewGroup
                                      ? computedAcronym
                                      : selectedExistingGroup?.acronym,
                                    logoUrl:
                                      leaderGroupLogoUrl ||
                                      (!leaderCreateNewGroup ? selectedExistingGroup?.logoUrl : undefined),
                                  }}
                                  className="w-14 h-14 shrink-0"
                                />
                                <label className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#F97316] bg-[#FFF7ED] dark:bg-orange-950/40 hover:bg-[#F97316] hover:text-white text-xs font-bold text-[#EA580C] dark:text-[#FB923C] px-3 cursor-pointer transition-colors">
                                  <ImagePlus className="w-4 h-4" />
                                  <span>
                                    {leaderGroupLogoUrl
                                      ? 'Change Group Logo'
                                      : 'Upload Group Logo *'}
                                  </span>
                                  <input
                                    type="file"
                                    accept="image/*"
                                    onChange={handleGroupLogoUpload}
                                    className="sr-only"
                                  />
                                </label>
                              </div>
                              {errors.leaderGroupLogo && (
                                <p className="text-xs font-semibold text-[#DC2626]">
                                  {errors.leaderGroupLogo}
                                </p>
                              )}
                            </div>

                            <div className="rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-950 p-3.5 space-y-2">
                              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#EA580C] dark:text-[#FB923C]">
                                <Sparkles className="w-3.5 h-3.5" />
                                <span>Auto-Generated Group Codes</span>
                              </div>
                              <div className="text-[11px] text-[#475569] dark:text-slate-400">
                                Unique Group Invite Code:
                              </div>
                              <div className="font-mono-id text-sm font-extrabold text-[#0F172A] dark:text-white">
                                {previewReferralCode}
                              </div>
                              <div className="text-[11px] text-[#475569] dark:text-slate-400">
                                Leader &amp; Member ID Format:
                                <div className="font-mono-id font-semibold text-[#EA580C] dark:text-[#FB923C] mt-0.5">
                                  KW-SGM-{selectedLga.code}-{computedAcronym}-004837
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-950/70 p-4 space-y-3">
                          <label htmlFor="reg-group-search" className="block text-sm font-bold text-[#0F172A] dark:text-white">
                            Tap Your Support Group Below <span className="text-[#DC2626]">*</span>
                          </label>
                          <div className="relative">
                            <Search className="w-4 h-4 text-[#94A3B8] absolute left-3.5 top-1/2 -translate-y-1/2" />
                            <input
                              id="reg-group-search"
                              type="search"
                              value={groupSearchQuery}
                              onChange={(e) => setGroupSearchQuery(e.target.value)}
                              placeholder="Search group name, acronym, or town..."
                              className="w-full min-h-[44px] pl-10 pr-4 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-[#0F172A] dark:text-white focus:outline-none focus:border-[#F97316]"
                            />
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-60 overflow-y-auto pr-1">
                            {filteredGroups.map((g) => {
                              const lga = KWARA_LGAS.find((l) => l.id === g.lgaId);
                              const active = g.id === groupId;
                              return (
                                <button
                                  key={g.id}
                                  type="button"
                                  onClick={() => handleSelectGroupCard(g)}
                                  className={`text-left rounded-xl p-3 border transition-colors flex items-center gap-3 ${
                                    active
                                      ? 'border-[#F97316] bg-[#FFF7ED] dark:bg-orange-950/40 ring-1 ring-[#F97316]'
                                      : 'border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-[#FED7AA]'
                                  }`}
                                >
                                  <GroupAssociationLogo
                                    group={g}
                                    className="w-10 h-10 shrink-0"
                                  />
                                  <div className="min-w-0 flex-1">
                                    <div className="flex items-center justify-between gap-2">
                                      <span className="font-display text-xs sm:text-sm font-bold text-[#0F172A] dark:text-white truncate">
                                        {g.name}
                                      </span>
                                      {active && (
                                        <CheckCircle2 className="w-4 h-4 text-[#F97316] shrink-0" />
                                      )}
                                    </div>
                                    <div className="text-[11px] text-[#475569] dark:text-slate-400 mt-0.5 truncate">
                                      {g.acronym} · {lga?.name || g.lgaId} · {g.ward} Ward
                                    </div>
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                          {errors.groupId && (
                            <p className="text-xs font-medium text-[#DC2626]">{errors.groupId}</p>
                          )}
                        </div>
                      )}
                    </>
                  )}

                  {roleIntent !== 'Group Leader' && (
                    <div>
                      <label htmlFor="reg-position" className="block text-sm font-semibold text-[#0F172A] dark:text-slate-200 mb-1.5">
                        Your Role in the Group (Usually &quot;Member&quot;)
                      </label>
                      <select
                        id="reg-position"
                        value={positionSelection}
                        onChange={(e) => setPositionSelection(e.target.value)}
                        className="w-full min-h-[46px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-sm text-[#0F172A] dark:text-white"
                      >
                        {positions
                          .filter((p) => p !== 'Group Leader')
                          .map((pos) => (
                            <option key={pos} value={pos}>
                              {pos}
                            </option>
                          ))}
                        <option value="__custom__">+ Type Other Role</option>
                      </select>

                      {positionSelection === '__custom__' && (
                        <input
                          type="text"
                          value={customPosition}
                          onChange={(e) => setCustomPosition(e.target.value)}
                          placeholder="e.g. Ward Welfare Officer"
                          className="mt-2.5 w-full min-h-[46px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-sm text-[#0F172A] dark:text-white"
                        />
                      )}
                    </div>
                  )}

                  {/* Simple 1-Tap Confirmations */}
                  <div className="space-y-3 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setHumanVerified((v) => !v);
                        setErrors((prev) => {
                          const next = {...prev};
                          delete next.humanCheck;
                          return next;
                        });
                      }}
                      className={`w-full min-h-[48px] rounded-xl border px-4 py-2.5 flex items-center gap-3 text-left transition-colors ${
                        humanVerified
                          ? 'border-[#16A34A] bg-emerald-50 dark:bg-emerald-950/35 text-emerald-900 dark:text-emerald-200'
                          : 'border-[#E2E8F0] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-950 text-[#0F172A] dark:text-slate-200'
                      }`}
                    >
                      <span
                        className={`w-5 h-5 rounded-md border flex items-center justify-center text-xs font-bold shrink-0 ${
                          humanVerified
                            ? 'bg-[#16A34A] border-[#16A34A] text-white'
                            : 'border-slate-400 bg-white dark:bg-slate-900'
                        }`}
                      >
                        {humanVerified ? '✓' : ''}
                      </span>
                      <span className="text-xs sm:text-sm font-semibold">
                        Tap here to confirm you are a real person
                      </span>
                    </button>
                    {errors.humanCheck && (
                      <p className="text-xs font-medium text-[#DC2626]">{errors.humanCheck}</p>
                    )}

                    <label className="flex items-start gap-3 rounded-xl border border-[#FED7AA] dark:border-orange-800/70 bg-[#FFF7ED]/60 dark:bg-orange-950/30 p-3.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={ndpaConsent}
                        onChange={(e) => setNdpaConsent(e.target.checked)}
                        className="mt-0.5 w-5 h-5 rounded accent-[#F97316] shrink-0"
                      />
                      <span className="text-xs sm:text-sm text-[#0F172A] dark:text-slate-200 leading-snug">
                        I confirm this Voter Card Number belongs to me and I want to join this
                        support group (NDPA 2023 protected).
                      </span>
                    </label>
                    {errors.ndpaConsent && (
                      <p className="text-xs font-medium text-[#DC2626]">{errors.ndpaConsent}</p>
                    )}
                  </div>

                  {(errors.duplicateCheck ||
                    errors.submitError ||
                    errors.cooldown ||
                    errors.voterVin ||
                    errors.leaderGroupLogo ||
                    errors.leaderGroupName ||
                    errors.leaderGroupAcronym ||
                    errors.leaderPassword ||
                    errors.leaderConfirmPassword) && (
                    <div className="rounded-xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 p-3.5 text-xs sm:text-sm font-medium text-[#DC2626] dark:text-red-300">
                      {errors.duplicateCheck ||
                        errors.submitError ||
                        errors.cooldown ||
                        errors.voterVin ||
                        errors.leaderGroupLogo ||
                        errors.leaderGroupName ||
                        errors.leaderGroupAcronym ||
                        errors.leaderPassword ||
                        errors.leaderConfirmPassword}
                    </div>
                  )}

                  <div className="pt-4 border-t border-[#E2E8F0] dark:border-slate-800 flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => setStep(1)}
                      className="min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 hover:bg-[#F8FAFC] dark:hover:bg-slate-800 text-[#0F172A] dark:text-white text-sm font-semibold px-4 sm:px-5 py-2.5"
                    >
                      <ArrowLeft className="w-4 h-4" />
                      <span>Back</span>
                    </button>
                    <motion.button
                      whileTap={{scale: 0.985}}
                      type="submit"
                      disabled={submitting || cooldownSeconds > 0}
                      className="w-full sm:w-auto min-h-[50px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#F97316] hover:bg-[#EA580C] disabled:opacity-60 text-white text-sm sm:text-base font-bold px-6 py-3 shadow-sm"
                    >
                      <UserCheck className="w-4 h-4 shrink-0" />
                      <span>
                        {submitting
                          ? 'Saving...'
                          : cooldownSeconds > 0
                          ? `Wait ${cooldownSeconds}s`
                          : roleIntent === 'Group Leader'
                          ? 'Create Group & Open Dashboard'
                          : 'Submit & Get My ID Card'}
                      </span>
                    </motion.button>
                  </div>
                </motion.div>
              )}
              </AnimatePresence>
            </form>

            <div className="flex items-center gap-2 text-xs text-[#475569] dark:text-slate-400">
              <ShieldCheck className="w-4 h-4 text-[#16A34A] shrink-0" />
              <span>
                Need help? Your Ward or Group Leader can also register you on their phone.
              </span>
            </div>
          </>
        )}

        {regAds.length > 0 && (
          <div className="pt-2">
            <AdCarousel ads={regAds} onNavigate={onNavigate} />
          </div>
        )}
      </div>
    </div>
  );
};
