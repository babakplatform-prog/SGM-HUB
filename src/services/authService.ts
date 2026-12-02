import type {AuthSession} from '../types';
import {apiGet, apiPost, setAuthToken} from './apiClient';

const SESSION_KEY = 'kwara_sgm_session_v3';

export function getSession(): AuthSession | null {
  try {
    const raw = window.localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as AuthSession;
  } catch {
    return null;
  }
}

export function setSession(session: AuthSession | null, token?: string): void {
  if (token !== undefined) {
    setAuthToken(token || null);
  } else if (!session) {
    setAuthToken(null);
  }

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

export async function fetchAuthStatus(): Promise<{
  adminConfigured: boolean;
  database: string;
}> {
  return apiGet<{adminConfigured: boolean; database: string}>('/api/auth/status');
}

export async function verifyServerSession(): Promise<AuthSession | null> {
  try {
    const res = await apiGet<{session: AuthSession | null}>('/api/auth/me');
    if (res.session) {
      setSession(res.session);
      return res.session;
    }
    setSession(null);
    return null;
  } catch {
    // Preserve cached session only when offline
    return getSession();
  }
}

export async function setupInitialAdminAsync(
  passcode: string,
): Promise<{ok: true; session: AuthSession} | {ok: false; error: string}> {
  try {
    const res = await apiPost<{session: AuthSession; token?: string}>(
      '/api/auth/admin-setup',
      {passcode},
    );
    setSession(res.session, res.token);
    return {ok: true, session: res.session};
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Unable to configure Super Admin passcode.',
    };
  }
}

export async function loginWithCredentialsAsync(
  identifier: string,
  passcode: string,
): Promise<{ok: true; session: AuthSession} | {ok: false; error: string}> {
  const cleanId = identifier.trim();
  const cleanPass = passcode.trim();

  if (!cleanId) {
    return {ok: false, error: 'Enter your Membership ID, phone number, or official email.'};
  }
  if (cleanPass.length < 4) {
    return {ok: false, error: 'Enter your valid password, passcode, phone, or Voter VIN.'};
  }

  try {
    const res = await apiPost<{session: AuthSession; token?: string}>('/api/auth/login', {
      identifier: cleanId,
      passcode: cleanPass,
    });
    setSession(res.session, res.token);
    return {ok: true, session: res.session};
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Authentication failed. Check your credentials.',
    };
  }
}

export async function logoutAsync(): Promise<void> {
  try {
    await apiPost('/api/auth/logout', {});
  } catch {
    // Always clear client session even if offline
  }
  setSession(null, '');
}
