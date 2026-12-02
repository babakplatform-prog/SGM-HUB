import {KWARA_LGAS} from '../data/kwaraConfig';
import type {
  AppNotification,
  AuthSession,
  LiaisonInquiry,
  Member,
  PublicRegistryStats,
  SupportGroup,
  TransferAuditEntry,
  VerificationStatus,
} from '../types';
import {
  apiGet,
  apiPost,
  hydrateStoreFromServer,
  readStore,
  writeStore,
} from './apiClient';
import {setSession} from './authService';
import {triggerBrowserPushNotification} from './notificationService';
import {validateVinFormat} from './vinValidation';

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

export interface RegisterGroupLeaderPayload {
  fullName: string;
  phone: string;
  email?: string;
  residentialAddress: string;
  voterStatus: Member['voterStatus'];
  voterVin: string;
  photoUrl?: string;
  password: string;
  lgaId: string;
  ward: string;
  createNewGroup: boolean;
  groupId?: string;
  groupName?: string;
  groupAcronym?: string;
  focusArea?: string;
  groupLogoUrl: string;
  brandColor?: string;
  ndpaConsent: boolean;
}

export interface PublicVerificationResult {
  member: {
    id: string;
    membershipId: string;
    fullName: string;
    photoUrl?: string;
    lgaId: string;
    lgaName: string;
    ward: string;
    groupId: string;
    primaryGroupId: string;
    groupName: string;
    position: string;
    status: Member['status'];
    verificationStatus: VerificationStatus;
    registeredAt: string;
    maskedVin: string;
  };
  group: SupportGroup | null;
}

export async function listMembers(): Promise<Member[]> {
  const store = await hydrateStoreFromServer();
  return store.members;
}

export async function getRegistrySnapshot(): Promise<{
  members: Member[];
  groups: SupportGroup[];
  positions: string[];
  transfers: TransferAuditEntry[];
  notifications: AppNotification[];
  stats?: PublicRegistryStats;
}> {
  const store = await hydrateStoreFromServer();
  return {
    members: store.members,
    groups: store.groups,
    positions: store.positions,
    transfers: store.transfers,
    notifications: store.notifications,
    stats: store.stats,
  };
}

export async function listGroups(): Promise<SupportGroup[]> {
  const store = readStore();
  return store.groups;
}

export async function listPositions(): Promise<string[]> {
  const store = readStore();
  return store.positions;
}

export async function listTransfers(): Promise<TransferAuditEntry[]> {
  const store = readStore();
  return store.transfers;
}

export async function fetchWardsByLga(lgaId: string): Promise<string[]> {
  const lga = KWARA_LGAS.find((item) => item.id === lgaId);
  return lga ? [...lga.wards] : [];
}

export async function fetchGroupsByLga(lgaId: string): Promise<SupportGroup[]> {
  const store = readStore();
  return store.groups.filter((g) => g.lgaId === lgaId);
}

export function resolveReferralCode(code: string): SupportGroup | null {
  const clean = code.trim().toUpperCase();
  if (!clean) return null;
  const store = readStore();
  return (
    store.groups.find((g) => g.referralCode.toUpperCase() === clean) ?? null
  );
}

export async function verifyMemberPublic(
  membershipId: string,
): Promise<PublicVerificationResult | null> {
  const clean = membershipId.trim().toUpperCase();
  if (!clean) return null;
  try {
    return await apiGet<PublicVerificationResult>(
      `/api/verify/${encodeURIComponent(clean)}`,
    );
  } catch {
    return null;
  }
}

export async function registerMember(payload: RegisterMemberPayload): Promise<Member> {
  const vinCheck = validateVinFormat(payload.voterVin);
  if (!vinCheck.valid) {
    throw new Error(vinCheck.error || 'Invalid Voter Identification Number (VIN).');
  }

  const res = await apiPost<{
    member: Member;
    notification?: AppNotification;
    session?: AuthSession;
    token?: string;
  }>('/api/members', {
    ...payload,
    voterVin: vinCheck.normalized,
    addedByLeader: Boolean(payload.bypassCooldown),
  });

  if (res.session && res.token) {
    setSession(res.session, res.token);
  }

  const store = readStore();
  store.members = [res.member, ...store.members];
  if (res.notification) {
    store.notifications = [res.notification, ...(store.notifications || [])];
    await triggerBrowserPushNotification({
      title: res.notification.title,
      body: res.notification.body,
      tag: res.notification.id,
    });
  }
  store.nextSeq += 1;
  writeStore(store);
  return res.member;
}

export async function registerGroupLeader(payload: RegisterGroupLeaderPayload): Promise<{
  member: Member;
  group: SupportGroup;
  session: AuthSession;
}> {
  if (!payload.password || payload.password.length < 6) {
    throw new Error('Group Leader password must be at least 6 characters.');
  }
  const vinCheck = validateVinFormat(payload.voterVin);
  if (!vinCheck.valid) {
    throw new Error(vinCheck.error || 'Invalid Voter Identification Number (VIN).');
  }
  if (!payload.groupLogoUrl?.trim()) {
    throw new Error('Support Group Logo is mandatory so members can recognize your group.');
  }

  const res = await apiPost<{
    member: Member;
    group: SupportGroup;
    session: AuthSession;
    token?: string;
    notification?: AppNotification;
  }>('/api/leaders/register', {
    ...payload,
    voterVin: vinCheck.normalized,
  });

  setSession(res.session, res.token);

  const store = readStore();
  const existsGroup = store.groups.some((g) => g.id === res.group.id);
  store.groups = existsGroup
    ? store.groups.map((g) => (g.id === res.group.id ? res.group : g))
    : [res.group, ...store.groups];
  store.members = [res.member, ...store.members];
  if (res.notification) {
    store.notifications = [res.notification, ...(store.notifications || [])];
    await triggerBrowserPushNotification({
      title: res.notification.title,
      body: res.notification.body,
      tag: res.notification.id,
    });
  }
  store.nextSeq += 1;
  writeStore(store);

  return {member: res.member, group: res.group, session: res.session};
}

export async function approveGroupMember(params: {
  memberId: string;
  decision: 'approve' | 'decline';
  approvedBy: string;
}): Promise<Member> {
  const res = await apiPost<{member: Member; notification?: AppNotification}>(
    '/api/members/approve',
    params,
  );
  const store = readStore();
  store.members = store.members.map((m) => (m.id === res.member.id ? res.member : m));
  store.notifications = (store.notifications || []).map((n) =>
    n.membershipId === res.member.membershipId && n.category === 'approval_request'
      ? {...n, read: true}
      : n,
  );
  if (res.notification) {
    store.notifications = [res.notification, ...store.notifications];
    await triggerBrowserPushNotification({
      title: res.notification.title,
      body: res.notification.body,
      tag: res.notification.id,
    });
  }
  writeStore(store);
  return res.member;
}

export interface BulkImportMemberInput {
  fullName: string;
  phone: string;
  voterVin: string;
  ward: string;
  position: string;
  residentialAddress?: string;
  email?: string;
}

export interface BulkImportResult {
  imported: Member[];
  skipped: Array<{fullName: string; voterVin: string; reason: string}>;
}

export async function bulkRegisterMembers(params: {
  groupId: string;
  referredByCode?: string;
  entries: BulkImportMemberInput[];
}): Promise<BulkImportResult> {
  const res = await apiPost<BulkImportResult>('/api/members/bulk', params);
  await hydrateStoreFromServer();
  return res;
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
  const res = await apiPost<{member: Member}>('/api/members/update', {
    memberId,
    updates,
  });
  const store = readStore();
  store.members = store.members.map((m) => (m.id === memberId ? res.member : m));
  writeStore(store);
  return res.member;
}

export async function transferMemberGroup(input: {
  memberId: string;
  toGroupId: string;
  toWard: string;
  reason: string;
  performedBy: string;
}): Promise<{member: Member; audit: TransferAuditEntry}> {
  const res = await apiPost<{member: Member; audit: TransferAuditEntry}>(
    '/api/members/transfer',
    input,
  );
  await hydrateStoreFromServer();
  return res;
}

export async function createSupportGroup(input: {
  name: string;
  acronym: string;
  lgaId: string;
  ward: string;
  focusArea: string;
  coordinatorName: string;
  logoUrl?: string;
}): Promise<SupportGroup> {
  const res = await apiPost<{group: SupportGroup}>('/api/groups', input);
  const store = readStore();
  store.groups = [res.group, ...store.groups];
  writeStore(store);
  return res.group;
}

export async function addCustomPosition(positionTitle: string): Promise<string[]> {
  const res = await apiPost<{positions: string[]}>('/api/positions', {positionTitle});
  const store = readStore();
  store.positions = res.positions;
  writeStore(store);
  return res.positions;
}

export async function submitLiaisonInquiry(input: {
  name: string;
  phone: string;
  lga: string;
  message: string;
}): Promise<LiaisonInquiry> {
  const res = await apiPost<{inquiry: LiaisonInquiry}>('/api/inquiries', input);
  return res.inquiry;
}

export async function listInquiries(): Promise<LiaisonInquiry[]> {
  const res = await apiGet<{inquiries: LiaisonInquiry[]}>('/api/inquiries');
  return res.inquiries;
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
