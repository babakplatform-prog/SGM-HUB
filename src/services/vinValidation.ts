import type {Member, VerificationStatus} from '../types';

export function normalizeVin(raw: string): string {
  return raw.trim().toUpperCase().replace(/\s+/g, '');
}

export function normalizePhone(raw: string): string {
  const digits = raw.replace(/[\s\-()+]/g, '');
  if (digits.startsWith('234') && digits.length === 13) {
    return `0${digits.slice(3)}`;
  }
  return digits;
}

const BANNED_DUMMY_PATTERNS = [
  '1234567890',
  '0123456789',
  '9876543210',
  'TEST',
  'FAKE',
  'DUMMY',
  'SAMPLE',
  'QWERTY',
  'ABCDEF',
  'XXXX',
];

export function validateVinFormat(rawVin: string): {
  valid: boolean;
  normalized: string;
  error?: string;
} {
  const normalized = normalizeVin(rawVin);

  if (!normalized) {
    return {
      valid: false,
      normalized,
      error: "Voter's Card VIN is compulsory for every member registration.",
    };
  }

  if (!/^[A-Z0-9]{10,20}$/.test(normalized)) {
    return {
      valid: false,
      normalized,
      error:
        'VIN must be 10–20 alphanumeric characters (no spaces or special symbols, e.g. 90F5B12840039174821).',
    };
  }

  if (/(.)\1{5,}/.test(normalized)) {
    return {
      valid: false,
      normalized,
      error: 'VIN rejected: repeated placeholder characters are not permitted.',
    };
  }

  const distinctChars = new Set(normalized.split('')).size;
  if (distinctChars < 4) {
    return {
      valid: false,
      normalized,
      error: 'VIN rejected: invalid low-entropy dummy pattern.',
    };
  }

  if (BANNED_DUMMY_PATTERNS.some((pattern) => normalized.includes(pattern))) {
    return {
      valid: false,
      normalized,
      error: 'VIN rejected: sequential or placeholder test patterns are not allowed.',
    };
  }

  return {valid: true, normalized};
}

export interface DuplicateCheckResult {
  ok: boolean;
  error?: string;
  verificationStatus: VerificationStatus;
  flagReason?: string;
}

export function checkVinAndDuplicates(params: {
  normalizedVin: string;
  normalizedPhone: string;
  fullName: string;
  lgaId: string;
  groupId: string;
  roleIntent?: 'Member' | 'Group Leader';
  existingMembers: Member[];
}): DuplicateCheckResult {
  const {
    normalizedVin,
    normalizedPhone,
    fullName,
    lgaId,
    groupId,
    roleIntent,
    existingMembers,
  } = params;

  // 1. Check same-group VIN duplication
  const sameGroupVin = existingMembers.find(
    (m) =>
      (m.primaryGroupId || m.groupId) === groupId &&
      normalizeVin(m.voterVin) === normalizedVin,
  );
  if (sameGroupVin) {
    return {
      ok: false,
      error: 'This VIN is already registered under this group.',
      verificationStatus: 'Flagged Duplicate',
    };
  }

  // 2. Global One-Member / One-VIN across ALL groups (Anti-Multi-Group Rule)
  const globalVinMatch = existingMembers.find(
    (m) => normalizeVin(m.voterVin) === normalizedVin,
  );
  if (globalVinMatch) {
    return {
      ok: false,
      error: `This VIN is already registered under "${globalVinMatch.groupName}" (${globalVinMatch.lgaName}). Multi-group registration is prohibited; contact a Super Admin for an official group transfer.`,
      verificationStatus: 'Flagged Duplicate',
    };
  }

  // 3. Same-group Phone duplication
  const sameGroupPhone = existingMembers.find(
    (m) =>
      (m.primaryGroupId || m.groupId) === groupId &&
      normalizePhone(m.phone) === normalizedPhone,
  );
  if (sameGroupPhone) {
    return {
      ok: false,
      error: 'This phone number is already registered under this group.',
      verificationStatus: 'Flagged Duplicate',
    };
  }

  // 4. Cross-group Phone or Full Name + LGA match -> Flagged Duplicate for Admin Review
  const crossGroupPhone = existingMembers.find(
    (m) => normalizePhone(m.phone) === normalizedPhone,
  );
  if (crossGroupPhone) {
    return {
      ok: true,
      verificationStatus: 'Flagged Duplicate',
      flagReason: `Phone number matches existing member ${crossGroupPhone.membershipId} in ${crossGroupPhone.groupName}.`,
    };
  }

  const cleanName = fullName.trim().toLowerCase();
  const crossNameLga = existingMembers.find(
    (m) => m.lgaId === lgaId && m.fullName.trim().toLowerCase() === cleanName,
  );
  if (crossNameLga) {
    return {
      ok: true,
      verificationStatus: 'Flagged Duplicate',
      flagReason: `Same Full Name & LGA matches ${crossNameLga.membershipId} in ${crossNameLga.groupName}.`,
    };
  }

  return {
    ok: true,
    verificationStatus: roleIntent === 'Group Leader' ? 'Pending Review' : 'Format Validated',
  };
}

// Anti-bot session cooldown (8 seconds between public submissions)
const COOLDOWN_KEY = 'sgm_last_submit_ts';
export const SUBMISSION_COOLDOWN_MS = 8000;

export function getRemainingCooldownSeconds(): number {
  try {
    const raw = window.sessionStorage.getItem(COOLDOWN_KEY);
    if (!raw) return 0;
    const elapsed = Date.now() - Number(raw);
    if (elapsed >= SUBMISSION_COOLDOWN_MS) return 0;
    return Math.ceil((SUBMISSION_COOLDOWN_MS - elapsed) / 1000);
  } catch {
    return 0;
  }
}

export function recordSubmissionTimestamp(): void {
  try {
    window.sessionStorage.setItem(COOLDOWN_KEY, String(Date.now()));
  } catch {
    // Ignore storage error
  }
}
