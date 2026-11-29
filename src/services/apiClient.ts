import {
  DEFAULT_POSITIONS,
  SEED_ADS,
  SEED_ANNOUNCEMENTS,
  SEED_GROUPS,
  SEED_MEMBERS,
  SEED_TRANSFERS,
} from '../data/kwaraConfig';
import type {
  AdItem,
  Member,
  OfficialAnnouncement,
  SupportGroup,
  TransferAuditEntry,
} from '../types';

const STORAGE_KEY = 'kwara_sgm_store_v2';

export interface AppStoreData {
  members: Member[];
  groups: SupportGroup[];
  positions: string[];
  ads: AdItem[];
  announcements: OfficialAnnouncement[];
  transfers: TransferAuditEntry[];
  nextSeq: number;
}

function getInitialStore(): AppStoreData {
  return {
    members: SEED_MEMBERS,
    groups: SEED_GROUPS,
    positions: DEFAULT_POSITIONS,
    ads: SEED_ADS,
    announcements: SEED_ANNOUNCEMENTS,
    transfers: SEED_TRANSFERS,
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
    const existingAds = Array.isArray(parsed.ads) ? parsed.ads : SEED_ADS;
    const hasTopGridAds = existingAds.some((a) => a.placement === 'Top Banner Grid');
    const mergedAds = hasTopGridAds
      ? existingAds
      : [...SEED_ADS.filter((a) => a.placement === 'Top Banner Grid'), ...existingAds];
    return {
      members: Array.isArray(parsed.members) ? parsed.members : SEED_MEMBERS,
      groups: Array.isArray(parsed.groups) ? parsed.groups : SEED_GROUPS,
      positions: Array.isArray(parsed.positions) ? parsed.positions : DEFAULT_POSITIONS,
      ads: mergedAds,
      announcements: Array.isArray(parsed.announcements)
        ? parsed.announcements
        : SEED_ANNOUNCEMENTS,
      transfers: Array.isArray(parsed.transfers) ? parsed.transfers : SEED_TRANSFERS,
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

export function resetStore(): AppStoreData {
  const initial = getInitialStore();
  writeStore(initial);
  return initial;
}

export async function apiSimulateLatency<T>(payload: T, delayMs = 60): Promise<T> {
  return new Promise((resolve) => {
    window.setTimeout(() => resolve(payload), delayMs);
  });
}
