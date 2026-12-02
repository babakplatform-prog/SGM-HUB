import http from 'node:http';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import dotenv from 'dotenv';
import express from 'express';
import type {Request, Response} from 'express';
import {
  attachAuthSession,
  clearSessionCookie,
  createRateLimiter,
  hashPassword,
  isSafeMediaOrNavUrl,
  requireAuth,
  requireRole,
  setSessionCookie,
  signSessionToken,
  verifyPassword,
  type AuthenticatedRequest,
} from './server/auth.ts';
import {SgmDatabase} from './server/db.ts';
import {KWARA_LGAS} from './src/data/kwaraConfig.ts';
import {
  checkVinAndDuplicates,
  normalizePhone,
  normalizeVin,
  validateVinFormat,
} from './src/services/vinValidation.ts';
import type {
  AdItem,
  AdPlacement,
  AppNotification,
  AuthSession,
  Member,
  SupportGroup,
} from './src/types/index.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT) || 3000;
const DB_DIR = path.resolve(__dirname, 'data');

function cleanAcronym(raw: string, fallbackName: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
  if (cleaned.length >= 2) return cleaned.slice(0, 8);
  const initials = fallbackName
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w[0]?.toUpperCase() || '')
    .join('')
    .replace(/[^A-Z0-9]/g, '');
  return (initials || 'SGM').slice(0, 8);
}

function buildUniqueReferralCode(
  lgaCode: string,
  acronym: string,
  existingGroups: SupportGroup[],
): string {
  const base = `KWSGM-${lgaCode}-${acronym}`;
  if (!existingGroups.some((g) => g.referralCode.toUpperCase() === base)) {
    return base;
  }
  let counter = 2;
  while (existingGroups.some((g) => g.referralCode.toUpperCase() === `${base}${counter}`)) {
    counter += 1;
  }
  return `${base}${counter}`;
}

async function startServer(): Promise<void> {
  const db = new SgmDatabase(DB_DIR);
  const authSecret = db.getOrCreateAuthSecret();

  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({limit: '6mb'}));

  // Security headers (preserve iframe embed compatibility)
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.use('/api', attachAuthSession(authSecret));

  const authRateLimiter = createRateLimiter({windowMs: 60_000, max: 20});
  const submitRateLimiter = createRateLimiter({windowMs: 60_000, max: 15});

  // Health Check
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      service: 'SGM-Hub Central Registry API',
      database: 'sqlite',
      timestamp: new Date().toISOString(),
    });
  });

  // Auth status & current verified session
  app.get('/api/auth/status', (_req: Request, res: Response) => {
    res.json({
      adminConfigured: db.hasAdminCredential(),
      database: 'sqlite',
    });
  });

  app.get('/api/auth/me', (req: AuthenticatedRequest, res: Response) => {
    res.json({session: req.authSession ?? null});
  });

  // First-run Super Admin configuration (disabled permanently once configured)
  app.post(
    '/api/auth/admin-setup',
    authRateLimiter,
    (req: AuthenticatedRequest, res: Response) => {
      if (db.hasAdminCredential()) {
        res.status(409).json({
          error: 'Super Admin credential is already configured. Sign in with your passcode.',
        });
        return;
      }
      const passcode = String(req.body?.passcode || '').trim();
      if (passcode.length < 8) {
        res.status(400).json({
          error: 'Initial Super Admin passcode must be at least 8 characters long.',
        });
        return;
      }
      db.setAdminPasscode(passcode);

      const session: AuthSession = {
        role: 'super_admin',
        displayName: 'Hon. Ibrahim Kehinde MAGAJI',
        title: 'Special Adviser, Support Group Mobilization',
        email: 'admin@kwarasgm.gov.ng',
      };
      const token = signSessionToken(session, authSecret);
      setSessionCookie(req, res, token);
      res.status(201).json({session, token});
    },
  );

  // Login with real scrypt verification (Admin & Leaders) or VIN/Phone member lookup
  app.post('/api/auth/login', authRateLimiter, (req: Request, res: Response) => {
    const identifier = String(req.body?.identifier || '').trim().toLowerCase();
    const passcode = String(req.body?.passcode || '').trim();

    if (!identifier || passcode.length < 4) {
      res.status(400).json({error: 'Enter valid login credentials and passcode.'});
      return;
    }

    // Super Admin login
    if (identifier === 'admin@kwarasgm.gov.ng' || identifier === 'superadmin') {
      const adminCred = db.findAdminCredential();
      if (!adminCred) {
        res.status(403).json({
          error:
            'Super Admin passcode has not been configured yet. Use First-Time Admin Setup below.',
        });
        return;
      }
      if (!verifyPassword(passcode, adminCred.salt, adminCred.hash)) {
        res.status(401).json({error: 'Invalid Super Admin passcode.'});
        return;
      }
      const session: AuthSession = {
        role: 'super_admin',
        displayName: 'Hon. Ibrahim Kehinde MAGAJI',
        title: 'Special Adviser, Support Group Mobilization',
        email: 'admin@kwarasgm.gov.ng',
      };
      const token = signSessionToken(session, authSecret);
      setSessionCookie(req, res, token);
      res.json({session, token});
      return;
    }

    // Legacy coordinator alias resolves to primary seeded group leader mem-1 / KW-SGM-ILW-004821
    const lookupIdentifier =
      identifier === 'coord@kwarasgm.gov.ng' || identifier === 'coordinator'
        ? 'kw-sgm-ilw-004821'
        : identifier;

    const matchedCred = db.findCoordinatorCredential(lookupIdentifier);
    const matchedMember = db.findMemberByIdentifier(lookupIdentifier);

    if (!matchedMember) {
      res.status(401).json({error: 'No matching account found in central registry.'});
      return;
    }

    // If Group Leader has a hashed password credential, verify with scrypt
    if (matchedCred) {
      if (!verifyPassword(passcode, matchedCred.salt, matchedCred.hash)) {
        res.status(401).json({error: 'Incorrect password for this Group Leader account.'});
        return;
      }
      const grp = db.getGroupById(matchedCred.groupId);
      const session: AuthSession = {
        role: 'coordinator',
        displayName: matchedMember.fullName,
        title: `${matchedMember.position} · ${matchedMember.groupName}`,
        email: matchedMember.email || matchedMember.phone,
        assignedGroupId: matchedCred.groupId,
        assignedGroupName: grp?.name || matchedMember.groupName,
        referralCode: grp?.referralCode,
        membershipId: matchedMember.membershipId,
      };
      const token = signSessionToken(session, authSecret);
      setSessionCookie(req, res, token);
      res.json({session, token});
      return;
    }

    // Members / un-hashed seeded accounts must verify via their registered Voter VIN or Phone
    const cleanPassNorm = normalizeVin(passcode);
    const cleanPhonePass = normalizePhone(passcode);
    const matchesVin = cleanPassNorm === normalizeVin(matchedMember.voterVin);
    const matchesPhone = cleanPhonePass.length >= 8 && cleanPhonePass === normalizePhone(matchedMember.phone);

    if (!matchesVin && !matchesPhone) {
      res.status(401).json({
        error: 'Credentials did not match. Members verify with their Voter VIN or registered phone number.',
      });
      return;
    }

    const grp = db.getGroupById(matchedMember.primaryGroupId || matchedMember.groupId);
    const isSeededLeader =
      matchedMember.roleIntent === 'Group Leader' ||
      matchedMember.position.toLowerCase().includes('leader') ||
      matchedMember.position.toLowerCase().includes('coordinator');

    // Only grant coordinator role on non-password legacy seed if full Voter VIN matches
    const grantedRole: AuthSession['role'] =
      isSeededLeader && matchesVin ? 'coordinator' : 'member';

    const session: AuthSession = {
      role: grantedRole,
      displayName: matchedMember.fullName,
      title:
        grantedRole === 'coordinator'
          ? `${matchedMember.position} · ${matchedMember.groupName}`
          : `${matchedMember.position} · ${matchedMember.ward}, ${matchedMember.lgaName}`,
      email: matchedMember.email || matchedMember.phone,
      assignedGroupId: matchedMember.primaryGroupId || matchedMember.groupId,
      assignedGroupName: matchedMember.groupName,
      referralCode: grp?.referralCode,
      membershipId: matchedMember.membershipId,
    };

    const token = signSessionToken(session, authSecret);
    setSessionCookie(req, res, token);
    res.json({session, token});
  });

  app.post('/api/auth/logout', (_req: Request, res: Response) => {
    clearSessionCookie(res);
    res.json({ok: true});
  });

  // Public safe overview (no member PII)
  app.get('/api/public/bootstrap', (_req: Request, res: Response) => {
    res.json(db.getPublicOverview());
  });

  // Public QR Digital ID verification lookup (VIN masked, zero phone/address leak)
  app.get('/api/verify/:membershipId', (req: Request, res: Response) => {
    const result = db.getPublicVerification(String(req.params.membershipId || ''));
    if (!result) {
      res.status(404).json({error: 'Membership ID not found in Kwara State SGM registry.'});
      return;
    }
    res.json(result);
  });

  // Role-scoped store endpoint
  app.get('/api/store', (req: AuthenticatedRequest, res: Response) => {
    res.json(db.getScopedStore(req.authSession));
  });

  // Authenticated queryable members endpoint (?lgaId=&groupId=&status=&vin=&q=)
  app.get('/api/members', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const session = req.authSession!;
    const all = db.listAllMembers();
    const lgaId = typeof req.query.lgaId === 'string' ? req.query.lgaId : '';
    const groupId = typeof req.query.groupId === 'string' ? req.query.groupId : '';
    const status = typeof req.query.status === 'string' ? req.query.status : '';
    const vin = typeof req.query.vin === 'string' ? req.query.vin.trim().toUpperCase() : '';
    const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';

    const results = all.filter((m) => {
      if (session.role === 'member' && m.membershipId !== session.membershipId) return false;
      if (
        session.role === 'coordinator' &&
        (m.primaryGroupId || m.groupId) !== session.assignedGroupId
      ) {
        return false;
      }
      if (lgaId && m.lgaId !== lgaId) return false;
      if (groupId && (m.primaryGroupId || m.groupId) !== groupId) return false;
      if (status && m.status !== status) return false;
      if (vin && m.voterVin.toUpperCase() !== vin) return false;
      if (
        q &&
        !m.fullName.toLowerCase().includes(q) &&
        !m.membershipId.toLowerCase().includes(q) &&
        !m.voterVin.toLowerCase().includes(q) &&
        !m.phone.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
    res.json({count: results.length, members: results});
  });

  // POST register member (triggers Group Leader approval notification)
  app.post('/api/members', submitRateLimiter, (req: AuthenticatedRequest, res: Response) => {
    const payload = req.body ?? {};
    const fullName = String(payload.fullName || '').trim();
    if (fullName.length < 2 || fullName.length > 120) {
      res.status(400).json({error: 'Full name must be between 2 and 120 characters.'});
      return;
    }

    const vinCheck = validateVinFormat(String(payload.voterVin || ''));
    if (!vinCheck.valid) {
      res.status(400).json({error: vinCheck.error || 'Invalid Voter Identification Number (VIN).'});
      return;
    }

    const normalizedPhone = normalizePhone(String(payload.phone || ''));
    if (normalizedPhone.length < 8 || normalizedPhone.length > 20) {
      res.status(400).json({error: 'Enter a valid phone number.'});
      return;
    }

    if (payload.photoUrl && !isSafeMediaOrNavUrl(String(payload.photoUrl), {allowDataImage: true})) {
      res.status(400).json({error: 'Invalid passport photo format or oversized image.'});
      return;
    }

    const existingMembers = db.listAllMembers();
    const dupCheck = checkVinAndDuplicates({
      normalizedVin: vinCheck.normalized,
      normalizedPhone,
      fullName,
      lgaId: String(payload.lgaId || ''),
      groupId: String(payload.groupId || ''),
      roleIntent: 'Member',
      existingMembers,
    });

    if (!dupCheck.ok) {
      res.status(409).json({error: dupCheck.error || 'Duplicate registration blocked.'});
      return;
    }

    const lga = KWARA_LGAS.find((l) => l.id === payload.lgaId);
    const group = db.getGroupById(String(payload.groupId || ''));
    if (!group) {
      res.status(400).json({error: 'Please select a valid accredited support group.'});
      return;
    }

    const lgaCode = lga ? lga.code : 'KWR';
    const grpAcronym = cleanAcronym(group.acronym, group.name);
    const seqStr = String(db.getNextSeq()).padStart(6, '0');
    const membershipId = `KW-SGM-${lgaCode}-${grpAcronym}-${seqStr}`;
    const today = new Date().toISOString().slice(0, 10);

    // Only authenticated coordinators (for own group) or super_admin may bypass approval queue
    const caller = req.authSession;
    const isAuthorizedLeaderEntry =
      Boolean(payload.addedByLeader || payload.bypassCooldown) &&
      Boolean(caller) &&
      (caller?.role === 'super_admin' ||
        (caller?.role === 'coordinator' && caller.assignedGroupId === group.id));

    const initialStatus: Member['status'] = isAuthorizedLeaderEntry
      ? dupCheck.verificationStatus === 'Flagged Duplicate'
        ? 'Pending'
        : 'Active'
      : 'Pending Approval';

    const newMember: Member = {
      id: `mem-${Date.now()}`,
      membershipId,
      fullName,
      phone: normalizedPhone,
      email: payload.email ? String(payload.email).trim().slice(0, 120) : undefined,
      residentialAddress: String(payload.residentialAddress || '').trim().slice(0, 240),
      voterStatus: payload.voterStatus || 'Registered (VIN Verified)',
      voterVin: vinCheck.normalized,
      photoUrl: payload.photoUrl ? String(payload.photoUrl) : undefined,
      lgaId: String(payload.lgaId),
      lgaName: lga ? lga.name : String(payload.lgaId),
      ward: String(payload.ward || group.ward || 'Central').slice(0, 80),
      groupId: group.id,
      primaryGroupId: group.id,
      groupName: group.name,
      position: String(payload.position || 'Member').trim().slice(0, 60) || 'Member',
      roleIntent: 'Member',
      referredByCode: payload.referredByCode
        ? String(payload.referredByCode).trim().toUpperCase().slice(0, 32)
        : undefined,
      status: initialStatus,
      verificationStatus: isAuthorizedLeaderEntry ? dupCheck.verificationStatus : 'Pending Review',
      flagReason: dupCheck.flagReason,
      ndpaConsent: Boolean(payload.ndpaConsent),
      registeredAt: today,
    };

    let notification: AppNotification | undefined;
    if (!isAuthorizedLeaderEntry) {
      notification = {
        id: `notif-${Date.now()}`,
        recipientRole: 'coordinator',
        groupId: group.id,
        membershipId: newMember.membershipId,
        title: `New Member Registered: ${newMember.fullName}`,
        body: `${newMember.fullName} (${newMember.ward} Ward, VIN ${newMember.voterVin}) applied to join ${group.name}. Approve to validate membership.`,
        category: 'approval_request',
        read: false,
        createdAt: new Date().toISOString(),
      };
    }

    db.insertMember(newMember, notification);

    // Issue a scoped member session token on self-registration so user immediately holds their Digital ID
    let session: AuthSession | undefined;
    let token: string | undefined;
    if (!caller) {
      session = {
        role: 'member',
        displayName: newMember.fullName,
        title: `${newMember.position} · ${newMember.ward}, ${newMember.lgaName}`,
        email: newMember.email || newMember.phone,
        assignedGroupId: newMember.groupId,
        assignedGroupName: newMember.groupName,
        referralCode: group.referralCode,
        membershipId: newMember.membershipId,
      };
      token = signSessionToken(session, authSecret);
      setSessionCookie(req, res, token);
    }

    res.status(201).json({member: newMember, notification, session, token});
  });

  // POST Group Leader Complete Registration (Password + Group + Mandatory Logo + Signed Session)
  app.post('/api/leaders/register', submitRateLimiter, (req: Request, res: Response) => {
    const payload = req.body ?? {};
    const password = String(payload.password || '');
    if (password.length < 6) {
      res.status(400).json({error: 'Group Leader password must be at least 6 characters.'});
      return;
    }

    const vinCheck = validateVinFormat(String(payload.voterVin || ''));
    if (!vinCheck.valid) {
      res.status(400).json({error: vinCheck.error || 'Invalid Voter Identification Number (VIN).'});
      return;
    }

    const normalizedPhone = normalizePhone(String(payload.phone || ''));
    const fullName = String(payload.fullName || '').trim();
    if (fullName.length < 3 || fullName.length > 120 || normalizedPhone.length < 8) {
      res.status(400).json({error: 'Valid leader full name and phone number are required.'});
      return;
    }

    if (payload.photoUrl && !isSafeMediaOrNavUrl(String(payload.photoUrl), {allowDataImage: true})) {
      res.status(400).json({error: 'Invalid passport photo format.'});
      return;
    }

    const lgaId = String(payload.lgaId || 'ilorin-west');
    const lga = KWARA_LGAS.find((l) => l.id === lgaId) ?? KWARA_LGAS[0];
    const ward = String(payload.ward || lga.wards[0] || 'Central').slice(0, 80);
    const createNewGroup = payload.createNewGroup !== false;

    const existingGroups = db.listAllGroups();
    let targetGroup: SupportGroup | undefined;

    if (createNewGroup) {
      const groupName = String(payload.groupName || '').trim().slice(0, 120);
      const acronym = cleanAcronym(String(payload.groupAcronym || ''), groupName);
      const logoUrl = String(payload.groupLogoUrl || '').trim();
      if (groupName.length < 3) {
        res.status(400).json({error: 'Enter your Support Group full name (minimum 3 characters).'});
        return;
      }
      if (!logoUrl || !isSafeMediaOrNavUrl(logoUrl, {allowDataImage: true})) {
        res.status(400).json({error: 'A valid Support Group Logo image is mandatory for Group Leaders.'});
        return;
      }

      const referralCode = buildUniqueReferralCode(lga.code, acronym, existingGroups);
      targetGroup = {
        id: `grp-${Date.now()}`,
        name: groupName,
        acronym,
        referralCode,
        lgaId: lga.id,
        ward,
        focusArea:
          String(payload.focusArea || '').trim().slice(0, 160) ||
          'Grassroots Mobilization & Civic Outreach',
        coordinatorName: fullName,
        leaderStatus: 'Approved',
        logoUrl,
        brandColor: String(payload.brandColor || '#F97316'),
        createdAt: new Date().toISOString().slice(0, 10),
      };
    } else {
      const existing = db.getGroupById(String(payload.groupId || ''));
      if (!existing) {
        res.status(404).json({error: 'Selected support group not found.'});
        return;
      }
      const uploadedLogo = String(payload.groupLogoUrl || '').trim();
      if (!existing.logoUrl && !uploadedLogo) {
        res.status(400).json({
          error: 'Uploading a Support Group Logo is mandatory so members can recognize your group.',
        });
        return;
      }
      if (uploadedLogo && !isSafeMediaOrNavUrl(uploadedLogo, {allowDataImage: true})) {
        res.status(400).json({error: 'Invalid Support Group Logo image.'});
        return;
      }
      targetGroup = {
        ...existing,
        logoUrl: uploadedLogo || existing.logoUrl,
        coordinatorName: fullName,
        leaderStatus: 'Approved',
      };
    }

    const dupCheck = checkVinAndDuplicates({
      normalizedVin: vinCheck.normalized,
      normalizedPhone,
      fullName,
      lgaId: lga.id,
      groupId: targetGroup.id,
      roleIntent: 'Group Leader',
      existingMembers: db.listAllMembers(),
    });

    if (!dupCheck.ok) {
      res.status(409).json({error: dupCheck.error || 'Duplicate VIN or phone detected.'});
      return;
    }

    const acronymCode = cleanAcronym(targetGroup.acronym, targetGroup.name);
    const seqStr = String(db.getNextSeq()).padStart(6, '0');
    const membershipId = `KW-SGM-${lga.code}-${acronymCode}-${seqStr}`;
    const today = new Date().toISOString().slice(0, 10);

    const newLeaderMember: Member = {
      id: `mem-${Date.now()}`,
      membershipId,
      fullName,
      phone: normalizedPhone,
      email: payload.email ? String(payload.email).trim().slice(0, 120) : undefined,
      residentialAddress: String(payload.residentialAddress || `${ward}, ${lga.name}`)
        .trim()
        .slice(0, 240),
      voterStatus: payload.voterStatus || 'Registered (VIN Verified)',
      voterVin: vinCheck.normalized,
      photoUrl: payload.photoUrl ? String(payload.photoUrl) : undefined,
      lgaId: lga.id,
      lgaName: lga.name,
      ward,
      groupId: targetGroup.id,
      primaryGroupId: targetGroup.id,
      groupName: targetGroup.name,
      position: 'Group Leader',
      roleIntent: 'Group Leader',
      status: 'Active',
      verificationStatus: 'Verified',
      ndpaConsent: true,
      registeredAt: today,
      passwordSet: true,
    };

    const {salt, hash} = hashPassword(password);
    const welcomeNotif: AppNotification = {
      id: `notif-${Date.now()}`,
      recipientRole: 'coordinator',
      groupId: targetGroup.id,
      membershipId,
      title: `${targetGroup.acronym} Leader Dashboard Activated`,
      body: `Welcome ${fullName}! Share referral code ${targetGroup.referralCode} to onboard and approve members in ${lga.name}.`,
      category: 'system',
      read: false,
      createdAt: new Date().toISOString(),
    };

    db.insertLeaderRegistration({
      group: targetGroup,
      createNewGroup,
      member: newLeaderMember,
      credential: {
        id: `coord-${membershipId}`,
        role: 'coordinator',
        membershipId,
        groupId: targetGroup.id,
        email: newLeaderMember.email?.toLowerCase(),
        phone: normalizedPhone,
        salt,
        hash,
        createdAt: new Date().toISOString(),
      },
      notification: welcomeNotif,
    });

    const session: AuthSession = {
      role: 'coordinator',
      displayName: newLeaderMember.fullName,
      title: `Group Leader · ${targetGroup.name}`,
      email: newLeaderMember.email || newLeaderMember.phone,
      assignedGroupId: targetGroup.id,
      assignedGroupName: targetGroup.name,
      referralCode: targetGroup.referralCode,
      membershipId: newLeaderMember.membershipId,
    };

    const token = signSessionToken(session, authSecret);
    setSessionCookie(req, res, token);

    res.status(201).json({
      member: newLeaderMember,
      group: targetGroup,
      session,
      token,
      notification: welcomeNotif,
    });
  });

  // POST Approve / Decline Member Registration by Group Leader or Super Admin
  app.post(
    '/api/members/approve',
    requireRole('coordinator', 'super_admin'),
    (req: AuthenticatedRequest, res: Response) => {
      const session = req.authSession!;
      const memberId = String(req.body?.memberId || '');
      const decision = req.body?.decision === 'decline' ? 'decline' : 'approve';
      const approvedBy = session.displayName || String(req.body?.approvedBy || 'Group Leader');

      const target = db.getMemberById(memberId);
      if (!target) {
        res.status(404).json({error: 'Member record not found.'});
        return;
      }

      if (
        session.role === 'coordinator' &&
        (target.primaryGroupId || target.groupId) !== session.assignedGroupId
      ) {
        res.status(403).json({error: 'You can only validate members inside your assigned group.'});
        return;
      }

      const result = db.approveMember(memberId, decision, approvedBy);
      if (!result) {
        res.status(404).json({error: 'Member record not found.'});
        return;
      }
      res.json(result);
    },
  );

  // POST Update Member (Coordinator scoped to own group; Super Admin full access)
  app.post(
    '/api/members/update',
    requireRole('coordinator', 'super_admin'),
    (req: AuthenticatedRequest, res: Response) => {
      const session = req.authSession!;
      const memberId = String(req.body?.memberId || '');
      const rawUpdates = (req.body?.updates ?? {}) as Partial<Member>;

      const target = db.getMemberById(memberId);
      if (!target) {
        res.status(404).json({error: 'Member not found.'});
        return;
      }

      if (
        session.role === 'coordinator' &&
        (target.primaryGroupId || target.groupId) !== session.assignedGroupId
      ) {
        res.status(403).json({error: 'Cannot edit members outside your support group.'});
        return;
      }

      const safeUpdates: Partial<Member> = {
        fullName: rawUpdates.fullName,
        phone: rawUpdates.phone ? normalizePhone(rawUpdates.phone) : undefined,
        email: rawUpdates.email,
        ward: rawUpdates.ward,
        position: rawUpdates.position,
        residentialAddress: rawUpdates.residentialAddress,
        status: rawUpdates.status,
        verificationStatus:
          session.role === 'super_admin' ? rawUpdates.verificationStatus : undefined,
        flagReason: session.role === 'super_admin' ? rawUpdates.flagReason : undefined,
      };

      const updated = db.updateMember(memberId, safeUpdates);
      res.json({member: updated});
    },
  );

  // POST Bulk CSV Register Members (Coordinator scoped to own group; Super Admin allowed)
  app.post(
    '/api/members/bulk',
    requireRole('coordinator', 'super_admin'),
    (req: AuthenticatedRequest, res: Response) => {
      const session = req.authSession!;
      const groupId = String(req.body?.groupId || '');
      const referredByCode = req.body?.referredByCode
        ? String(req.body.referredByCode)
        : undefined;
      const entries = Array.isArray(req.body?.entries) ? req.body.entries : [];

      if (session.role === 'coordinator' && groupId !== session.assignedGroupId) {
        res.status(403).json({error: 'Cannot bulk import members into another group.'});
        return;
      }

      const group = db.getGroupById(groupId);
      if (!group) {
        res.status(404).json({error: 'Assigned support group not found.'});
        return;
      }

      const lga = KWARA_LGAS.find((l) => l.id === group.lgaId);
      const lgaCode = lga ? lga.code : 'KWR';
      const grpAcronym = cleanAcronym(group.acronym, group.name);
      const today = new Date().toISOString().slice(0, 10);
      const timestamp = Date.now();
      let seqCursor = db.getNextSeq();
      const existingMembers = db.listAllMembers();

      const imported: Member[] = [];
      const skipped: Array<{fullName: string; voterVin: string; reason: string}> = [];

      for (let i = 0; i < entries.length; i += 1) {
        const entry = entries[i];
        const vinCheck = validateVinFormat(String(entry.voterVin || ''));
        if (!vinCheck.valid) {
          skipped.push({
            fullName: String(entry.fullName || ''),
            voterVin: String(entry.voterVin || ''),
            reason: vinCheck.error || 'Invalid VIN format.',
          });
          continue;
        }

        const normalizedPhone = normalizePhone(String(entry.phone || ''));
        const dupCheck = checkVinAndDuplicates({
          normalizedVin: vinCheck.normalized,
          normalizedPhone,
          fullName: String(entry.fullName || ''),
          lgaId: group.lgaId,
          groupId: group.id,
          roleIntent:
            String(entry.position || '').trim().toLowerCase() === 'group leader'
              ? 'Group Leader'
              : 'Member',
          existingMembers: [...imported, ...existingMembers],
        });

        if (!dupCheck.ok) {
          skipped.push({
            fullName: String(entry.fullName || ''),
            voterVin: vinCheck.normalized,
            reason: dupCheck.error || 'Duplicate VIN or phone detected.',
          });
          continue;
        }

        const seqStr = String(seqCursor).padStart(6, '0');
        seqCursor += 1;
        const membershipId = `KW-SGM-${lgaCode}-${grpAcronym}-${seqStr}`;
        const cleanPosition = String(entry.position || 'Member').trim() || 'Member';
        const isLeader = cleanPosition.toLowerCase() === 'group leader';

        const newMember: Member = {
          id: `mem-${timestamp}-${i}`,
          membershipId,
          fullName: String(entry.fullName || '').trim().slice(0, 120),
          phone: normalizedPhone,
          email: entry.email ? String(entry.email).trim().slice(0, 120) : undefined,
          residentialAddress:
            String(entry.residentialAddress || '').trim().slice(0, 240) ||
            `${entry.ward || group.ward}, ${lga ? lga.name : group.lgaId}`,
          voterStatus: 'Registered (VIN Verified)',
          voterVin: vinCheck.normalized,
          lgaId: group.lgaId,
          lgaName: lga ? lga.name : group.lgaId,
          ward: String(entry.ward || group.ward).slice(0, 80),
          groupId: group.id,
          primaryGroupId: group.id,
          groupName: group.name,
          position: cleanPosition,
          roleIntent: isLeader ? 'Group Leader' : 'Member',
          referredByCode: referredByCode?.trim().toUpperCase() || group.referralCode,
          status: isLeader
            ? 'Pending Approval'
            : dupCheck.verificationStatus === 'Flagged Duplicate'
            ? 'Pending'
            : 'Active',
          verificationStatus: dupCheck.verificationStatus,
          flagReason: dupCheck.flagReason,
          ndpaConsent: true,
          registeredAt: today,
        };

        imported.push(newMember);
      }

      db.bulkInsertMembers(imported);
      res.json({imported, skipped});
    },
  );

  // POST Transfer Member Group (Super Admin only)
  app.post(
    '/api/members/transfer',
    requireRole('super_admin'),
    (req: AuthenticatedRequest, res: Response) => {
      const session = req.authSession!;
      const result = db.transferMember({
        memberId: String(req.body?.memberId || ''),
        toGroupId: String(req.body?.toGroupId || ''),
        toWard: String(req.body?.toWard || ''),
        reason: String(req.body?.reason || 'Administrative transfer').trim().slice(0, 240),
        performedBy: session.displayName || String(req.body?.performedBy || 'Super Admin'),
      });
      if (!result) {
        res.status(404).json({error: 'Selected member or destination group not found.'});
        return;
      }
      res.json(result);
    },
  );

  // GET & POST Groups
  app.get('/api/groups', (req: Request, res: Response) => {
    const lgaId = typeof req.query.lgaId === 'string' ? req.query.lgaId : '';
    const all = db.listAllGroups();
    const groups = lgaId ? all.filter((g) => g.lgaId === lgaId) : all;
    res.json({count: groups.length, groups});
  });

  app.post('/api/groups', requireRole('super_admin'), (req: Request, res: Response) => {
    const payload = req.body ?? {};
    const name = String(payload.name || '').trim().slice(0, 120);
    if (name.length < 3) {
      res.status(400).json({error: 'Support group name must be at least 3 characters.'});
      return;
    }
    const logoUrl = payload.logoUrl ? String(payload.logoUrl).trim() : undefined;
    if (logoUrl && !isSafeMediaOrNavUrl(logoUrl, {allowDataImage: true})) {
      res.status(400).json({error: 'Invalid group logo URL or format.'});
      return;
    }

    const lgaId = String(payload.lgaId || 'ilorin-west');
    const lga = KWARA_LGAS.find((l) => l.id === lgaId);
    const lgaCode = lga ? lga.code : 'KWR';
    const acronym = cleanAcronym(String(payload.acronym || ''), name);
    const referralCode = buildUniqueReferralCode(lgaCode, acronym, db.listAllGroups());

    const newGroup: SupportGroup = {
      id: `grp-${Date.now()}`,
      name,
      acronym,
      referralCode,
      lgaId,
      ward: String(payload.ward || lga?.wards[0] || 'Central').slice(0, 80),
      focusArea:
        String(payload.focusArea || 'Grassroots Community Mobilisation')
          .trim()
          .slice(0, 160),
      coordinatorName: String(payload.coordinatorName || '').trim().slice(0, 120),
      leaderStatus: 'Approved',
      logoUrl,
      brandColor: payload.brandColor ? String(payload.brandColor) : undefined,
      createdAt: new Date().toISOString().slice(0, 10),
    };

    db.createGroup(newGroup);
    res.status(201).json({group: newGroup});
  });

  // POST Custom Position (Coordinator or Super Admin)
  app.post(
    '/api/positions',
    requireRole('coordinator', 'super_admin'),
    (req: Request, res: Response) => {
      const clean = String(req.body?.positionTitle || '').trim().slice(0, 60);
      const positions = db.addPositionIfNew(clean);
      res.json({positions});
    },
  );

  // GET & POST Notifications (role-scoped)
  app.get('/api/notifications', (req: AuthenticatedRequest, res: Response) => {
    const session = req.authSession;
    const all = db.listNotifications();
    const filtered = all.filter((n) => {
      if (n.recipientRole === 'all') return true;
      if (!session) return false;
      if (session.role === 'super_admin') return true;
      if (session.role === 'coordinator') {
        return (
          (n.recipientRole === 'coordinator' &&
            (!n.groupId || n.groupId === session.assignedGroupId)) ||
          (session.membershipId && n.membershipId === session.membershipId)
        );
      }
      return (
        n.recipientRole === 'member' &&
        Boolean(session.membershipId) &&
        n.membershipId === session.membershipId
      );
    });
    res.json({notifications: filtered});
  });

  app.post('/api/notifications', requireRole('super_admin'), (req: Request, res: Response) => {
    const payload = req.body ?? {};
    const title = String(payload.title || 'SGM-Hub Notice').trim().slice(0, 140);
    const body = String(payload.body || '').trim().slice(0, 600);
    if (!body) {
      res.status(400).json({error: 'Notification message body is required.'});
      return;
    }
    const notif = db.createNotification({
      id: `notif-${Date.now()}`,
      recipientRole: payload.recipientRole || 'all',
      groupId: payload.groupId || undefined,
      membershipId: payload.membershipId || undefined,
      title,
      body,
      category: payload.category || 'broadcast',
      read: false,
      createdAt: new Date().toISOString(),
    });
    res.status(201).json({notification: notif});
  });

  app.post('/api/notifications/read', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const session = req.authSession!;
    const id = typeof req.body?.id === 'string' ? req.body.id : undefined;
    const requestedGroupId = typeof req.body?.groupId === 'string' ? req.body.groupId : undefined;
    const notifications = db.markNotificationsRead({
      id,
      groupId: session.role === 'coordinator' ? session.assignedGroupId : requestedGroupId,
      membershipId: session.role === 'member' ? session.membershipId : undefined,
      isAdmin: session.role === 'super_admin',
    });
    res.json({notifications});
  });

  // GET & POST Ads / Promotion Card CMS + Swapper (writes restricted to Super Admin)
  app.get('/api/ads', (_req: Request, res: Response) => {
    res.json({ads: db.listAllAds()});
  });

  app.post('/api/ads', requireRole('super_admin'), (req: Request, res: Response) => {
    const ad = req.body ?? {};
    const title = String(ad.title || '').trim().slice(0, 140);
    const mediaUrl = String(ad.mediaUrl || '').trim();
    const destinationUrl = String(ad.destinationUrl || '#register').trim();
    if (!title || !mediaUrl) {
      res.status(400).json({error: 'Ad title and media URL are required.'});
      return;
    }
    if (!isSafeMediaOrNavUrl(mediaUrl, {allowDataImage: true})) {
      res.status(400).json({error: 'Invalid Ad media URL or unsupported image format.'});
      return;
    }
    if (
      ad.videoPosterUrl &&
      !isSafeMediaOrNavUrl(String(ad.videoPosterUrl), {allowDataImage: true})
    ) {
      res.status(400).json({error: 'Invalid video poster URL.'});
      return;
    }
    if (!isSafeMediaOrNavUrl(destinationUrl, {allowHashRoute: true})) {
      res.status(400).json({error: 'Invalid Ad destination URL.'});
      return;
    }

    const existing = ad.id ? db.getAdById(String(ad.id)) : null;
    const record: AdItem = {
      id: existing ? existing.id : `ad-${Date.now()}`,
      title,
      description: String(ad.description || '').trim().slice(0, 300),
      type: ad.type === 'video' ? 'video' : 'banner',
      mediaUrl,
      videoPosterUrl: ad.videoPosterUrl ? String(ad.videoPosterUrl).trim() : undefined,
      ctaLabel: String(ad.ctaLabel || 'Learn More').trim().slice(0, 40),
      destinationUrl,
      placement: (ad.placement as AdPlacement) || 'Top Banner Grid',
      startDate: String(ad.startDate || '2026-01-01'),
      endDate: String(ad.endDate || '2027-12-31'),
      sortOrder: Number(ad.sortOrder) || db.listAllAds().length + 1,
      active: ad.active !== false,
    };
    const saved = db.saveAd(record);
    res.status(existing ? 200 : 201).json({ad: saved});
  });

  app.post('/api/ads/swap', requireRole('super_admin'), (req: Request, res: Response) => {
    const adIdA = String(req.body?.adIdA || '');
    const adIdB = String(req.body?.adIdB || '');
    const swapPlacement = Boolean(req.body?.swapPlacement);
    const ads = db.swapAds(adIdA, adIdB, swapPlacement);
    if (!ads) {
      res.status(404).json({error: 'Both promotion cards must exist to swap.'});
      return;
    }
    res.json({ads});
  });

  app.post('/api/ads/toggle', requireRole('super_admin'), (req: Request, res: Response) => {
    const adId = String(req.body?.adId || '');
    res.json({ads: db.toggleAd(adId)});
  });

  app.post('/api/ads/delete', requireRole('super_admin'), (req: Request, res: Response) => {
    const adId = String(req.body?.adId || '');
    res.json({ads: db.deleteAd(adId)});
  });

  // Public Liaison Contact Form Submission + Admin Review
  app.post('/api/inquiries', submitRateLimiter, (req: Request, res: Response) => {
    const name = String(req.body?.name || '').trim().slice(0, 120);
    const phone = normalizePhone(String(req.body?.phone || ''));
    const lga = String(req.body?.lga || 'Ilorin West').trim().slice(0, 80);
    const message = String(req.body?.message || '').trim().slice(0, 1000);

    if (name.length < 2 || phone.length < 8 || message.length < 10) {
      res.status(400).json({
        error: 'Please enter your name, valid phone number, and message (min 10 characters).',
      });
      return;
    }

    const inquiry = db.insertInquiry({
      id: `inq-${Date.now()}`,
      name,
      phone,
      lga,
      message,
      status: 'New',
      createdAt: new Date().toISOString(),
    });
    res.status(201).json({inquiry});
  });

  app.get('/api/inquiries', requireRole('super_admin'), (_req: Request, res: Response) => {
    res.json({inquiries: db.listInquiries()});
  });

  const httpServer = http.createServer(app);

  // Mount Vite middleware in development or serve dist/ in production
  if (process.env.NODE_ENV !== 'production') {
    const {createServer} = await import('vite');
    const vite = await createServer({
      server: {
        middlewareMode: true,
        allowedHosts: true,
        hmr: false,
        watch: null,
        ws: {
          server: httpServer,
        },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`SGM-Hub Central SQLite & App server running on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
