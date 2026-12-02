import {KWARA_LGAS} from '../data/kwaraConfig';
import type {Member, SupportGroup, VerificationStatus} from '../types';
import {
  checkVinAndDuplicates,
  normalizePhone,
  normalizeVin,
  validateVinFormat,
} from './vinValidation';

export interface ParsedCsvRow {
  rowNumber: number;
  fullName: string;
  phone: string;
  voterVin: string;
  ward: string;
  position: string;
  residentialAddress: string;
  email: string;
}

export type CsvRowValidationState = 'valid' | 'flagged' | 'error';

export interface ValidatedCsvRow {
  rowNumber: number;
  raw: ParsedCsvRow;
  normalizedVin: string;
  normalizedPhone: string;
  resolvedWard: string;
  resolvedPosition: string;
  state: CsvRowValidationState;
  verificationStatus?: VerificationStatus;
  flagReason?: string;
  errorMessage?: string;
  notes: string[];
}

export interface CsvValidationSummary {
  totalRows: number;
  validCount: number;
  flaggedCount: number;
  errorCount: number;
  rows: ValidatedCsvRow[];
  headerError?: string;
}

/**
 * RFC-4180 compliant CSV parser supporting quoted commas, escaped double quotes,
 * CRLF/LF/CR newlines, and UTF-8 BOM stripping.
 */
export function parseCsvMatrix(csvText: string): string[][] {
  const cleanText = csvText.replace(/^\uFEFF/, '');
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentCell = '';
  let inQuotes = false;

  for (let i = 0; i < cleanText.length; i += 1) {
    const ch = cleanText[i];
    const next = cleanText[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        currentCell += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        currentCell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      currentRow.push(currentCell.trim());
      currentCell = '';
    } else if (ch === '\r' && next === '\n') {
      currentRow.push(currentCell.trim());
      if (currentRow.some((cell) => cell !== '')) {
        rows.push(currentRow);
      }
      currentRow = [];
      currentCell = '';
      i += 1;
    } else if (ch === '\n' || ch === '\r') {
      currentRow.push(currentCell.trim());
      if (currentRow.some((cell) => cell !== '')) {
        rows.push(currentRow);
      }
      currentRow = [];
      currentCell = '';
    } else {
      currentCell += ch;
    }
  }

  if (currentCell.length > 0 || currentRow.length > 0) {
    currentRow.push(currentCell.trim());
    if (currentRow.some((cell) => cell !== '')) {
      rows.push(currentRow);
    }
  }

  return rows;
}

function normalizeHeaderKey(header: string): string {
  return header
    .toLowerCase()
    .replace(/['"`*]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

const HEADER_ALIASES: Record<keyof Omit<ParsedCsvRow, 'rowNumber'>, string[]> = {
  fullName: ['full name', 'fullname', 'name', 'member name', 'surname and other names'],
  phone: ['phone', 'phone number', 'mobile', 'tel', 'telephone', 'gsm'],
  voterVin: [
    'vin',
    'voter vin',
    'voters card vin',
    'voter card vin',
    'voter identification number',
    'pvc vin',
    'pvc',
  ],
  ward: ['ward', 'electoral ward', 'ward name'],
  position: ['position', 'role', 'group position', 'office'],
  residentialAddress: ['residential address', 'address', 'street', 'home address', 'location'],
  email: ['email', 'email address', 'e mail'],
};

function resolveColumnIndices(
  headers: string[],
): Record<keyof Omit<ParsedCsvRow, 'rowNumber'>, number> {
  const normalized = headers.map(normalizeHeaderKey);
  const findIdx = (aliases: string[]): number => {
    for (const alias of aliases) {
      const exact = normalized.indexOf(alias);
      if (exact !== -1) return exact;
    }
    for (const alias of aliases) {
      const partial = normalized.findIndex((h) => h.includes(alias));
      if (partial !== -1) return partial;
    }
    return -1;
  };

  return {
    fullName: findIdx(HEADER_ALIASES.fullName),
    phone: findIdx(HEADER_ALIASES.phone),
    voterVin: findIdx(HEADER_ALIASES.voterVin),
    ward: findIdx(HEADER_ALIASES.ward),
    position: findIdx(HEADER_ALIASES.position),
    residentialAddress: findIdx(HEADER_ALIASES.residentialAddress),
    email: findIdx(HEADER_ALIASES.email),
  };
}

export function validateCsvImport(params: {
  csvText: string;
  group: SupportGroup;
  existingMembers: Member[];
  allowedPositions: string[];
}): CsvValidationSummary {
  const {csvText, group, existingMembers, allowedPositions} = params;
  const matrix = parseCsvMatrix(csvText);

  if (matrix.length < 2) {
    return {
      totalRows: 0,
      validCount: 0,
      flaggedCount: 0,
      errorCount: 0,
      rows: [],
      headerError:
        matrix.length === 0
          ? 'The uploaded CSV file is empty.'
          : 'CSV file must include a header row and at least one member row.',
    };
  }

  const headers = matrix[0];
  const colIdx = resolveColumnIndices(headers);

  if (colIdx.fullName === -1 || colIdx.phone === -1 || colIdx.voterVin === -1) {
    const missing: string[] = [];
    if (colIdx.fullName === -1) missing.push('Full Name');
    if (colIdx.phone === -1) missing.push('Phone Number');
    if (colIdx.voterVin === -1) missing.push('Voter VIN');
    return {
      totalRows: 0,
      validCount: 0,
      flaggedCount: 0,
      errorCount: 0,
      rows: [],
      headerError: `Missing required CSV column(s): ${missing.join(', ')}. Download the sample CSV template for the expected headers.`,
    };
  }

  const lga = KWARA_LGAS.find((l) => l.id === group.lgaId) ?? KWARA_LGAS[0];
  const seenFileVins = new Map<string, number>();
  const seenFilePhones = new Map<string, number>();

  // Maintain simulated roster for intra-batch duplicate detection (same-group & cross-check)
  const workingMembers: Member[] = [...existingMembers];
  const validatedRows: ValidatedCsvRow[] = [];

  for (let i = 1; i < matrix.length; i += 1) {
    const row = matrix[i];
    const rowNumber = i + 1;
    const readCol = (idx: number) => (idx >= 0 && idx < row.length ? row[idx].trim() : '');

    const parsed: ParsedCsvRow = {
      rowNumber,
      fullName: readCol(colIdx.fullName),
      phone: readCol(colIdx.phone),
      voterVin: readCol(colIdx.voterVin),
      ward: readCol(colIdx.ward),
      position: readCol(colIdx.position),
      residentialAddress: readCol(colIdx.residentialAddress),
      email: readCol(colIdx.email),
    };

    const notes: string[] = [];
    const normalizedVin = normalizeVin(parsed.voterVin);
    const normalizedPhone = normalizePhone(parsed.phone);

    // Resolve Ward within the Group's LGA
    let resolvedWard = group.ward || lga.wards[0] || 'Central';
    if (parsed.ward) {
      const matchedWard = lga.wards.find(
        (w) => w.toLowerCase() === parsed.ward.toLowerCase(),
      );
      if (matchedWard) {
        resolvedWard = matchedWard;
      } else {
        notes.push(
          `Ward "${parsed.ward}" not found in ${lga.name}; defaulted to "${resolvedWard}".`,
        );
      }
    } else {
      notes.push(`Ward defaulted to "${resolvedWard}".`);
    }

    // Resolve Position
    let resolvedPosition = 'Member';
    if (parsed.position) {
      const matchedPos = allowedPositions.find(
        (p) => p.toLowerCase() === parsed.position.toLowerCase(),
      );
      resolvedPosition = matchedPos || parsed.position;
    }

    // 1. Validate required name & phone format
    if (parsed.fullName.trim().length < 3) {
      validatedRows.push({
        rowNumber,
        raw: parsed,
        normalizedVin,
        normalizedPhone,
        resolvedWard,
        resolvedPosition,
        state: 'error',
        errorMessage: 'Full Name is required (minimum 3 characters).',
        notes,
      });
      continue;
    }

    if (!/^\d{8,15}$/.test(normalizedPhone)) {
      validatedRows.push({
        rowNumber,
        raw: parsed,
        normalizedVin,
        normalizedPhone,
        resolvedWard,
        resolvedPosition,
        state: 'error',
        errorMessage: 'Phone number must contain 8–15 valid digits (e.g. 08031234567).',
        notes,
      });
      continue;
    }

    // 2. Validate compulsory VIN formatting
    const vinCheck = validateVinFormat(parsed.voterVin);
    if (!vinCheck.valid) {
      validatedRows.push({
        rowNumber,
        raw: parsed,
        normalizedVin: vinCheck.normalized,
        normalizedPhone,
        resolvedWard,
        resolvedPosition,
        state: 'error',
        errorMessage: vinCheck.error || 'Invalid Voter VIN format.',
        notes,
      });
      continue;
    }

    // 3. Check intra-CSV VIN duplicate
    const firstVinRow = seenFileVins.get(vinCheck.normalized);
    if (firstVinRow !== undefined) {
      validatedRows.push({
        rowNumber,
        raw: parsed,
        normalizedVin: vinCheck.normalized,
        normalizedPhone,
        resolvedWard,
        resolvedPosition,
        state: 'error',
        errorMessage: `Duplicate VIN within uploaded CSV file (already listed on row ${firstVinRow}).`,
        notes,
      });
      continue;
    }

    // 4. Check intra-CSV phone duplicate within this group
    const firstPhoneRow = seenFilePhones.get(normalizedPhone);
    if (firstPhoneRow !== undefined) {
      validatedRows.push({
        rowNumber,
        raw: parsed,
        normalizedVin: vinCheck.normalized,
        normalizedPhone,
        resolvedWard,
        resolvedPosition,
        state: 'error',
        errorMessage: `Duplicate phone number within uploaded CSV file (already listed on row ${firstPhoneRow}).`,
        notes,
      });
      continue;
    }

    // 5. Check against existing database (and earlier valid rows in this file)
    const dupCheck = checkVinAndDuplicates({
      normalizedVin: vinCheck.normalized,
      normalizedPhone,
      fullName: parsed.fullName,
      lgaId: lga.id,
      groupId: group.id,
      roleIntent:
        resolvedPosition.toLowerCase() === 'group leader' ? 'Group Leader' : 'Member',
      existingMembers: workingMembers,
    });

    if (!dupCheck.ok) {
      validatedRows.push({
        rowNumber,
        raw: parsed,
        normalizedVin: vinCheck.normalized,
        normalizedPhone,
        resolvedWard,
        resolvedPosition,
        state: 'error',
        errorMessage: dupCheck.error || 'Duplicate record blocked.',
        notes,
      });
      continue;
    }

    // Record seen VIN and Phone in file & add synthetic entry for remaining rows
    seenFileVins.set(vinCheck.normalized, rowNumber);
    seenFilePhones.set(normalizedPhone, rowNumber);
    workingMembers.push({
      id: `csv-preview-${rowNumber}`,
      membershipId: `PENDING-ROW-${rowNumber}`,
      fullName: parsed.fullName.trim(),
      phone: normalizedPhone,
      email: parsed.email || undefined,
      residentialAddress: parsed.residentialAddress || `${resolvedWard}, ${lga.name}`,
      voterStatus: 'Registered (VIN Verified)',
      voterVin: vinCheck.normalized,
      lgaId: lga.id,
      lgaName: lga.name,
      ward: resolvedWard,
      groupId: group.id,
      primaryGroupId: group.id,
      groupName: group.name,
      position: resolvedPosition,
      roleIntent:
        resolvedPosition.toLowerCase() === 'group leader' ? 'Group Leader' : 'Member',
      status: dupCheck.verificationStatus === 'Flagged Duplicate' ? 'Pending' : 'Active',
      verificationStatus: dupCheck.verificationStatus,
      flagReason: dupCheck.flagReason,
      ndpaConsent: true,
      registeredAt: new Date().toISOString().slice(0, 10),
    });

    const isFlagged = dupCheck.verificationStatus === 'Flagged Duplicate';
    validatedRows.push({
      rowNumber,
      raw: parsed,
      normalizedVin: vinCheck.normalized,
      normalizedPhone,
      resolvedWard,
      resolvedPosition,
      state: isFlagged ? 'flagged' : 'valid',
      verificationStatus: dupCheck.verificationStatus,
      flagReason: dupCheck.flagReason,
      notes,
    });
  }

  return {
    totalRows: validatedRows.length,
    validCount: validatedRows.filter((r) => r.state === 'valid').length,
    flaggedCount: validatedRows.filter((r) => r.state === 'flagged').length,
    errorCount: validatedRows.filter((r) => r.state === 'error').length,
    rows: validatedRows,
  };
}

export function downloadCsvSampleTemplate(group: SupportGroup): void {
  const lga = KWARA_LGAS.find((l) => l.id === group.lgaId) ?? KWARA_LGAS[0];
  const primaryWard = group.ward || lga.wards[0] || 'Central';
  const secondaryWard = lga.wards[1] || primaryWard;

  const headers = [
    'Full Name',
    'Phone Number',
    'Voter VIN',
    'Ward',
    'Position',
    'Residential Address',
    'Email',
  ];

  const sampleRows = [
    [
      'Amina Abdulrahman Balogun',
      '08031112233',
      '90F5B84729103847101',
      primaryWard,
      'Member',
      `12 Market Road, ${primaryWard}`,
      'amina.balogun@example.com',
    ],
    [
      'Tunde Saka Ibrahim',
      '08059994455',
      '90F5B94830129384722',
      secondaryWard,
      'Mobilisation Officer',
      `4 Unity Lane, ${secondaryWard}`,
      '',
    ],
  ];

  const escape = (v: string) => `"${v.replace(/"/g, '""')}"`;
  const content = [
    headers.join(','),
    ...sampleRows.map((r) => r.map(escape).join(',')),
  ].join('\n');

  const blob = new Blob([content], {type: 'text/csv;charset=utf-8;'});
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${group.acronym.toLowerCase()}-member-import-template.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function downloadCsvErrorReport(
  rows: ValidatedCsvRow[],
  groupAcronym: string,
): void {
  const errorRows = rows.filter((r) => r.state === 'error');
  if (errorRows.length === 0) return;

  const headers = [
    'CSV Row #',
    'Full Name',
    'Phone Number',
    'Voter VIN',
    'Ward',
    'Position',
    'Validation Error',
  ];

  const escape = (v: string | number | undefined) =>
    `"${String(v ?? '').replace(/"/g, '""')}"`;

  const csvRows = errorRows.map((r) =>
    [
      r.rowNumber,
      r.raw.fullName,
      r.raw.phone,
      r.raw.voterVin,
      r.raw.ward,
      r.raw.position,
      r.errorMessage || 'Validation error',
    ]
      .map(escape)
      .join(','),
  );

  const content = [headers.join(','), ...csvRows].join('\n');
  const blob = new Blob([content], {type: 'text/csv;charset=utf-8;'});
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${groupAcronym.toLowerCase()}-import-errors.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
