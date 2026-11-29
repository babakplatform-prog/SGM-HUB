import {KWARA_LGAS} from '../data/kwaraConfig';
import type {
  Member,
  MemberStatus,
  SupportGroup,
  TransferAuditEntry,
  VerificationStatus,
} from '../types';
import {apiSimulateLatency, readStore, writeStore} from './apiClient';
import {
  checkVinAndDuplicates,
  normalizePhone,
  validateVinFormat,
} from './vinValidation';

export interface RegisterMemberPayload {
  fullName: string;
  phone: string;
  email?: string;
  residentialAddress: string;
  voterStatus: Member['voterStatus'];
  voterVin: string;
  photoUrl?: string;
  lgaId: string;
  ward: string;
  groupId: string;
  position: string;
  roleIntent?: 'Member' | 'Group Leader';
  referredByCode?: string;
  ndpaConsent: boolean;
  bypassCooldown?: boolean;
}

export async function listMembers(): Promise<Member[]> {
  const store = readStore();
  return apiSimulateLatency(store.members);
}

export async function listGroups(): Promise<SupportGroup[]> {
  const store = readStore();
  return apiSimulateLatency(store.groups);
}

export async function listPositions(): Promise<string[]> {
  const store = readStore();
  return apiSimulateLatency(store.positions);
}

export async function listTransfers(): Promise<TransferAuditEntry[]> {
  const store = readStore();
  return apiSimulateLatency(store.transfers);
}

export async function fetchWardsByLga(lgaId: string): Promise<string[]> {
  const lga = KWARA_LGAS.find((item) => item.id === lgaId);
  return apiSimulateLatency(lga ? [...lga.wards] : [], 160);
}

export async function fetchGroupsByLga(lgaId: string): Promise<SupportGroup[]> {
  const store = readStore();
  return apiSimulateLatency(
    store.groups.filter((g) => g.lgaId === lgaId),
    140,
  );
}

export function resolveReferralCode(code: string): SupportGroup | null {
  const clean = code.trim().toUpperCase();
  if (!clean) return null;
  const store = readStore();
  return (
    store.groups.find((g) => g.referralCode.toUpperCase() === clean) ?? null
  );
}

export async function registerMember(payload: RegisterMemberPayload): Promise<Member> {
  const store = readStore();

  // 1. Validate & normalize compulsory VIN
  const vinCheck = validateVinFormat(payload.voterVin);
  if (!vinCheck.valid) {
    throw new Error(vinCheck.error || 'Invalid Voter Identification Number (VIN).');
  }

  const normalizedPhone = normalizePhone(payload.phone);

  // 2. Enforce Same-Group & Global Anti-Multi-Group VIN uniqueness + cross-group phone/name check
  const dupCheck = checkVinAndDuplicates({
    normalizedVin: vinCheck.normalized,
    normalizedPhone,
    fullName: payload.fullName,
    lgaId: payload.lgaId,
    groupId: payload.groupId,
    roleIntent: payload.roleIntent,
    existingMembers: store.members,
  });

  if (!dupCheck.ok) {
    throw new Error(dupCheck.error || 'Duplicate registration blocked.');
  }

  const lga = KWARA_LGAS.find((l) => l.id === payload.lgaId);
  const group = store.groups.find((g) => g.id === payload.groupId);

  const lgaCode = lga ? lga.code : 'KWR';
  const seqStr = String(store.nextSeq).padStart(6, '0');
  const membershipId = `KW-SGM-${lgaCode}-${seqStr}`;
  const today = new Date().toISOString().slice(0, 10);

  const isLeaderRegistration =
    payload.roleIntent === 'Group Leader' ||
    payload.position.trim().toLowerCase() === 'group leader';

  const initialStatus: MemberStatus = isLeaderRegistration
    ? 'Pending Approval'
    : dupCheck.verificationStatus === 'Flagged Duplicate'
    ? 'Pending'
    : 'Active';

  const newMember: Member = {
    id: `mem-${Date.now()}`,
    membershipId,
    fullName: payload.fullName.trim(),
    phone: normalizedPhone,
    email: payload.email?.trim() || undefined,
    residentialAddress: payload.residentialAddress.trim(),
    voterStatus: payload.voterStatus,
    voterVin: vinCheck.normalized,
    photoUrl: payload.photoUrl || undefined,
    lgaId: payload.lgaId,
    lgaName: lga ? lga.name : payload.lgaId,
    ward: payload.ward,
    groupId: payload.groupId,
    primaryGroupId: payload.groupId,
    groupName: group ? group.name : 'General Support Group',
    position: payload.position.trim() || (isLeaderRegistration ? 'Group Leader' : 'Member'),
    roleIntent: isLeaderRegistration ? 'Group Leader' : 'Member',
    referredByCode: payload.referredByCode?.trim().toUpperCase() || undefined,
    status: initialStatus,
    verificationStatus: dupCheck.verificationStatus,
    flagReason: dupCheck.flagReason,
    ndpaConsent: payload.ndpaConsent,
    registeredAt: today,
  };

  if (!store.positions.includes(newMember.position)) {
    store.positions = [...store.positions, newMember.position];
  }

  store.members = [newMember, ...store.members];
  store.nextSeq += 1;
  writeStore(store);

  return apiSimulateLatency(newMember, 120);
}

export async function updateMember(
  memberId: string,
  updates: Partial<
    Pick<
      Member,
      | 'fullName'
      | 'phone'
      | 'email'
      | 'ward'
      | 'position'
      | 'status'
      | 'verificationStatus'
      | 'flagReason'
      | 'residentialAddress'
    >
  >,
): Promise<Member | null> {
  const store = readStore();
  let updated: Member | null = null;
  store.members = store.members.map((m) => {
    if (m.id === memberId) {
      updated = {...m, ...updates};
      return updated;
    }
    return m;
  });
  writeStore(store);
  return apiSimulateLatency(updated);
}

export async function transferMemberGroup(input: {
  memberId: string;
  toGroupId: string;
  toWard: string;
  reason: string;
  performedBy: string;
}): Promise<{member: Member; audit: TransferAuditEntry}> {
  const store = readStore();
  const targetMember = store.members.find((m) => m.id === input.memberId);
  const destGroup = store.groups.find((g) => g.id === input.toGroupId);
  if (!targetMember || !destGroup) {
    throw new Error('Selected member or destination group not found.');
  }
  const destLga = KWARA_LGAS.find((l) => l.id === destGroup.lgaId);

  const audit: TransferAuditEntry = {
    id: `trf-${Date.now()}`,
    memberId: targetMember.id,
    membershipId: targetMember.membershipId,
    memberName: targetMember.fullName,
    fromGroupId: targetMember.primaryGroupId || targetMember.groupId,
    fromGroupName: targetMember.groupName,
    toGroupId: destGroup.id,
    toGroupName: destGroup.name,
    fromWard: targetMember.ward,
    toWard: input.toWard || destGroup.ward,
    performedBy: input.performedBy,
    reason: input.reason.trim() || 'Administrative transfer',
    transferredAt: new Date().toISOString().slice(0, 10),
  };

  let updatedMember: Member = targetMember;
  store.members = store.members.map((m) => {
    if (m.id === targetMember.id) {
      updatedMember = {
        ...m,
        groupId: destGroup.id,
        primaryGroupId: destGroup.id,
        groupName: destGroup.name,
        lgaId: destGroup.lgaId,
        lgaName: destLga ? destLga.name : destGroup.lgaId,
        ward: input.toWard || destGroup.ward,
      };
      return updatedMember;
    }
    return m;
  });

  store.transfers = [audit, ...store.transfers];
  writeStore(store);

  return apiSimulateLatency({member: updatedMember, audit});
}

export async function createSupportGroup(input: {
  name: string;
  acronym: string;
  lgaId: string;
  ward: string;
  focusArea: string;
  coordinatorName: string;
}): Promise<SupportGroup> {
  const store = readStore();
  const lga = KWARA_LGAS.find((l) => l.id === input.lgaId);
  const lgaCode = lga ? lga.code : 'KWR';
  const nextNum = String(store.groups.length + 1).padStart(2, '0');
  const referralCode = `KWSGM-${lgaCode}-GRP${nextNum}`;

  const newGroup: SupportGroup = {
    id: `grp-${Date.now()}`,
    name: input.name.trim(),
    acronym: input.acronym.trim().toUpperCase(),
    referralCode,
    lgaId: input.lgaId,
    ward: input.ward,
    focusArea: input.focusArea.trim(),
    coordinatorName: input.coordinatorName.trim(),
    leaderStatus: 'Approved',
    createdAt: new Date().toISOString().slice(0, 10),
  };
  store.groups = [newGroup, ...store.groups];
  writeStore(store);
  return apiSimulateLatency(newGroup);
}

export async function addCustomPosition(positionTitle: string): Promise<string[]> {
  const store = readStore();
  const clean = positionTitle.trim();
  if (clean && !store.positions.some((p) => p.toLowerCase() === clean.toLowerCase())) {
    store.positions = [...store.positions, clean];
    writeStore(store);
  }
  return apiSimulateLatency(store.positions);
}

export function exportMembersToCsv(
  members: Member[],
  filename = 'sgm-kwara-members.csv',
): void {
  const headers = [
    'Membership ID',
    'Full Name',
    'Phone Number',
    'Voter VIN',
    'Verification Status',
    'Email',
    'LGA',
    'Ward',
    'Primary Support Group',
    'Position',
    'Referred By Code',
    'Account Status',
    'Registered Date',
  ];

  const escapeCsv = (value: string | undefined) => {
    const safe = String(value ?? '').replace(/"/g, '""');
    return `"${safe}"`;
  };

  const rows = members.map((m) =>
    [
      m.membershipId,
      m.fullName,
      m.phone,
      m.voterVin,
      m.verificationStatus,
      m.email || '',
      m.lgaName,
      m.ward,
      m.groupName,
      m.position,
      m.referredByCode || '',
      m.status,
      m.registeredAt,
    ]
      .map(escapeCsv)
      .join(','),
  );

  const csvContent = [headers.join(','), ...rows].join('\n');
  const blob = new Blob([csvContent], {type: 'text/csv;charset=utf-8;'});
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function getVerificationBadgeStyle(status: VerificationStatus): string {
  switch (status) {
    case 'Verified':
      return 'text-[#16A34A] bg-emerald-50 border-emerald-200';
    case 'Format Validated':
      return 'text-[#0284C7] bg-sky-50 border-sky-200';
    case 'Pending Review':
      return 'text-[#D97706] bg-amber-50 border-amber-200';
    case 'Flagged Duplicate':
      return 'text-[#DC2626] bg-red-50 border-red-200';
  }
}
