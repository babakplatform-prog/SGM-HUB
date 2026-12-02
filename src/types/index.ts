export type SenatorialZone = 'Kwara Central' | 'Kwara South' | 'Kwara North';

export interface KwaraLga {
  id: string;
  code: string;
  name: string;
  zone: SenatorialZone;
  wards: string[];
}

export interface SupportGroup {
  id: string;
  name: string;
  acronym: string;
  referralCode: string;
  lgaId: string;
  ward: string;
  focusArea: string;
  coordinatorName: string;
  leaderStatus?: 'Approved' | 'Pending Approval';
  logoUrl?: string;
  brandColor?: string;
  createdAt: string;
}

export type MemberStatus = 'Active' | 'Pending' | 'Inactive' | 'Pending Approval';

export type VerificationStatus =
  | 'Pending Review'
  | 'Format Validated'
  | 'Verified'
  | 'Flagged Duplicate';

export interface Member {
  id: string;
  membershipId: string;
  fullName: string;
  phone: string;
  email?: string;
  residentialAddress: string;
  voterStatus: 'Registered (VIN Verified)' | 'Registered (Awaiting Card)' | 'Not Yet Registered';
  voterVin: string;
  photoUrl?: string;
  lgaId: string;
  lgaName: string;
  ward: string;
  groupId: string;
  primaryGroupId: string;
  groupName: string;
  position: string;
  roleIntent?: 'Member' | 'Group Leader';
  referredByCode?: string;
  status: MemberStatus;
  verificationStatus: VerificationStatus;
  flagReason?: string;
  ndpaConsent: boolean;
  registeredAt: string;
  passwordSet?: boolean;
}

export interface AppNotification {
  id: string;
  recipientRole: 'coordinator' | 'member' | 'super_admin' | 'all';
  groupId?: string;
  membershipId?: string;
  title: string;
  body: string;
  category: 'approval_request' | 'approval_granted' | 'broadcast' | 'system';
  read: boolean;
  createdAt: string;
}

export interface TransferAuditEntry {
  id: string;
  memberId: string;
  membershipId: string;
  memberName: string;
  fromGroupId: string;
  fromGroupName: string;
  toGroupId: string;
  toGroupName: string;
  fromWard: string;
  toWard: string;
  performedBy: string;
  reason: string;
  transferredAt: string;
}

export type AdPlacement =
  | 'Top Banner Grid'
  | 'Homepage Carousel'
  | 'Registration Page'
  | 'Member Dashboard';
export type AdType = 'banner' | 'video';

export interface AdItem {
  id: string;
  title: string;
  description: string;
  type: AdType;
  mediaUrl: string;
  videoPosterUrl?: string;
  ctaLabel: string;
  destinationUrl: string;
  placement: AdPlacement;
  startDate: string;
  endDate: string;
  sortOrder: number;
  active: boolean;
}

export interface OfficialAnnouncement {
  id: string;
  title: string;
  summary: string;
  publishedAt: string;
  category: string;
}

export type UserRole = 'super_admin' | 'coordinator' | 'member';

export interface AuthSession {
  role: UserRole;
  displayName: string;
  title: string;
  email: string;
  assignedGroupId?: string;
  assignedGroupName?: string;
  referralCode?: string;
  membershipId?: string;
}

export interface PublicRegistryStats {
  totalMembers: number;
  totalGroups: number;
  lgaMemberCounts: Record<string, number>;
}

export interface LiaisonInquiry {
  id: string;
  name: string;
  phone: string;
  lga: string;
  message: string;
  status: 'New' | 'In Review' | 'Resolved';
  createdAt: string;
}

export type RouteView =
  | 'home'
  | 'onboarding'
  | 'leadership'
  | 'governor-works'
  | 'verify'
  | 'register'
  | 'structure'
  | 'login'
  | 'member'
  | 'coordinator'
  | 'admin'
  | 'about'
  | 'contact'
  | 'privacy';

