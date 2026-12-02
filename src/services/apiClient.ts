import {
  DEFAULT_POSITIONS,
  SEED_ADS,
  SEED_ANNOUNCEMENTS,
  SEED_GROUPS,
} from '../data/kwaraConfig';
import type {
  AdItem,
  AppNotification,
  Member,
  OfficialAnnouncement,
  PublicRegistryStats,
  SupportGroup,
  TransferAuditEntry,
} from '../types';

const STORAGE_KEY = 'kwara_sgm_store_v3';
const AUTH_TOKEN_KEY = 'kwara_sgm_bearer_token_v1';

let inMemoryAuthToken: string | null = null;

export function getAuthToken(): string | null {
  if (inMemoryAuthToken) return inMemoryAuthToken;
  try {
    const saved = window.sessionStorage.getItem(AUTH_TOKEN_KEY);
    if (saved) {
      inMemoryAuthToken = saved;
      return saved;
    }
  } catch {
    // Ignore storage error
  }
  return null;
}

export function setAuthToken(token: string | null): void {
  inMemoryAuthToken = token;
  try {
    if (!token) {
      window.sessionStorage.removeItem(AUTH_TOKEN_KEY);
    } else {
      window.sessionStorage.setItem(AUTH_TOKEN_KEY, token);
    }
  } catch {
    // Ignore storage error
  }
}

export interface AppStoreData {
  members: Member[];
  groups: SupportGroup[];
  positions: string[];
  ads: AdItem[];
  announcements: OfficialAnnouncement[];
  transfers: TransferAuditEntry[];
  notifications: AppNotification[];
  stats?: PublicRegistryStats;
  nextSeq: number;
}

function getInitialStore(): AppStoreData {
  return {
    members: [],
    groups: SEED_GROUPS,
    positions: DEFAULT_POSITIONS,
    ads: SEED_ADS,
    announcements: SEED_ANNOUNCEMENTS,
    transfers: [],
    notifications: [],
    stats: {
      totalMembers: 16,
      totalGroups: SEED_GROUPS.length,
      lgaMemberCounts: {},
    },
    nextSeq: 4837,
  };
}

export function readStore(): AppStoreData {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const initial = getInitialStore();
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
      return initial;
    }
    const parsed = JSON.parse(raw) as Partial<AppStoreData>;
    return {
      members: Array.isArray(parsed.members) ? parsed.members : [],
      groups: Array.isArray(parsed.groups) ? parsed.groups : SEED_GROUPS,
      positions: Array.isArray(parsed.positions) ? parsed.positions : DEFAULT_POSITIONS,
      ads: Array.isArray(parsed.ads) ? parsed.ads : SEED_ADS,
      announcements: Array.isArray(parsed.announcements)
        ? parsed.announcements
        : SEED_ANNOUNCEMENTS,
      transfers: Array.isArray(parsed.transfers) ? parsed.transfers : [],
      notifications: Array.isArray(parsed.notifications) ? parsed.notifications : [],
      stats: parsed.stats,
      nextSeq: typeof parsed.nextSeq === 'number' ? parsed.nextSeq : 4837,
    };
  } catch {
    return getInitialStore();
  }
}

export function writeStore(data: AppStoreData): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

function buildHeaders(extra?: Record<string, string>): Record<string, string> {
  const headers: Record<string, string> = {
    Accept: 'application/json',
    ...extra,
  };
  const token = getAuthToken();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

export async function apiGet<T>(url: string): Promise<T> {
  const res = await fetch(url, {
    method: 'GET',
    credentials: 'include',
    headers: buildHeaders(),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(
      typeof body?.error === 'string' ? body.error : `Request failed (${res.status})`,
    );
  }
  return body as T;
}

export async function apiPost<T>(url: string, payload: unknown): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    credentials: 'include',
    headers: buildHeaders({'Content-Type': 'application/json'}),
    body: JSON.stringify(payload),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(
      typeof body?.error === 'string' ? body.error : `Request failed (${res.status})`,
    );
  }
  return body as T;
}

export async function hydrateStoreFromServer(): Promise<AppStoreData> {
  try {
    const serverStore = await apiGet<AppStoreData>('/api/store');
    writeStore(serverStore);
    return serverStore;
  } catch {
    return readStore();
  }
}
