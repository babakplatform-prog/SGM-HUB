import type {AuthSession, UserRole} from '../types';
import {readStore} from './apiClient';

const SESSION_KEY = 'kwara_sgm_session_v2';

export const DEMO_ACCOUNTS: Record<UserRole, AuthSession> = {
  super_admin: {
    role: 'super_admin',
    displayName: 'Hon. Ibrahim Kehinde MAGAJI',
    title: 'Special Adviser, Support Group Mobilization',
    email: 'admin@kwarasgm.gov.ng',
  },
  coordinator: {
    role: 'coordinator',
    displayName: 'Comr. Abdullahi Sulaiman',
    title: 'Group Leader · Kwara Central Progressive Youth Vanguard',
    email: 'coord@kwarasgm.gov.ng',
    assignedGroupId: 'grp-kw-youth-vanguard',
    assignedGroupName: 'Kwara Central Progressive Youth Vanguard',
    referralCode: 'KWSGM-ILW-GRP01',
    membershipId: 'KW-SGM-ILW-004821',
  },
  member: {
    role: 'member',
    displayName: 'Abdullahi Sulaiman',
    title: 'Registered Member · Alanamu Ward, Ilorin West',
    email: 'abdullahi.sulaiman@kwarasgm.org',
    assignedGroupId: 'grp-kw-youth-vanguard',
    assignedGroupName: 'Kwara Central Progressive Youth Vanguard',
    referralCode: 'KWSGM-ILW-GRP01',
    membershipId: 'KW-SGM-ILW-004821',
  },
};

export function getSession(): AuthSession | null {
  try {
    const raw = window.localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as AuthSession;
  } catch {
    return null;
  }
}

export function setSession(session: AuthSession | null): void {
  try {
    if (!session) {
      window.localStorage.removeItem(SESSION_KEY);
      return;
    }
    window.localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  } catch {
    // Ignore storage error
  }
}

export function loginWithDemoRole(role: UserRole): AuthSession {
  const session = DEMO_ACCOUNTS[role];
  setSession(session);
  return session;
}

export function loginWithCredentials(
  identifier: string,
  passcode: string,
): {ok: true; session: AuthSession} | {ok: false; error: string} {
  const cleanId = identifier.trim().toLowerCase();
  const cleanPass = passcode.trim();

  if (!cleanId) {
    return {ok: false, error: 'Enter your Membership ID, email, or phone number.'};
  }
  if (!cleanPass || cleanPass.length < 4) {
    return {ok: false, error: 'Enter a valid access passcode (minimum 4 characters).'};
  }

  if (cleanId === 'admin@kwarasgm.gov.ng' || cleanId === 'superadmin') {
    const s = DEMO_ACCOUNTS.super_admin;
    setSession(s);
    return {ok: true, session: s};
  }

  if (cleanId === 'coord@kwarasgm.gov.ng' || cleanId === 'coordinator') {
    const s = DEMO_ACCOUNTS.coordinator;
    setSession(s);
    return {ok: true, session: s};
  }

  const store = readStore();
  const matchedMember = store.members.find(
    (m) =>
      m.membershipId.toLowerCase() === cleanId ||
      m.phone.toLowerCase() === cleanId ||
      (m.email && m.email.toLowerCase() === cleanId),
  );

  if (matchedMember) {
    const grp = store.groups.find((g) => g.id === (matchedMember.primaryGroupId || matchedMember.groupId));
    const isLeader =
      matchedMember.roleIntent === 'Group Leader' ||
      matchedMember.position.toLowerCase().includes('leader') ||
      matchedMember.position.toLowerCase().includes('coordinator');

    const session: AuthSession = isLeader && cleanPass.toLowerCase().includes('leader')
      ? {
          role: 'coordinator',
          displayName: matchedMember.fullName,
          title: `${matchedMember.position} · ${matchedMember.groupName}`,
          email: matchedMember.email || matchedMember.phone,
          assignedGroupId: matchedMember.primaryGroupId || matchedMember.groupId,
          assignedGroupName: matchedMember.groupName,
          referralCode: grp?.referralCode,
          membershipId: matchedMember.membershipId,
        }
      : {
          role: 'member',
          displayName: matchedMember.fullName,
          title: `${matchedMember.position} · ${matchedMember.ward}, ${matchedMember.lgaName}`,
          email: matchedMember.email || matchedMember.phone,
          assignedGroupId: matchedMember.primaryGroupId || matchedMember.groupId,
          assignedGroupName: matchedMember.groupName,
          referralCode: grp?.referralCode,
          membershipId: matchedMember.membershipId,
        };
    setSession(session);
    return {ok: true, session};
  }

  return {
    ok: false,
    error:
      'No matching record found. Try KW-SGM-ILW-004821 or use the Demo Role Switcher.',
  };
}
