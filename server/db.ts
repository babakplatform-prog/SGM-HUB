import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {
  DEFAULT_POSITIONS,
  KWARA_LGAS,
  SEED_ADS,
  SEED_ANNOUNCEMENTS,
  SEED_GROUPS,
  SEED_MEMBERS,
  SEED_TRANSFERS,
} from '../src/data/kwaraConfig.ts';
import type {
  AdItem,
  AdPlacement,
  AppNotification,
  AuthSession,
  Member,
  OfficialAnnouncement,
  SupportGroup,
  TransferAuditEntry,
} from '../src/types/index.ts';
import {hashPassword} from './auth.ts';

export interface CredentialRow {
  id: string;
  role: 'super_admin' | 'coordinator';
  membershipId: string;
  groupId: string;
  email?: string;
  phone: string;
  salt: string;
  hash: string;
  createdAt: string;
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

interface LegacyJsonDb {
  members?: Member[];
  groups?: SupportGroup[];
  positions?: string[];
  ads?: AdItem[];
  announcements?: OfficialAnnouncement[];
  transfers?: TransferAuditEntry[];
  notifications?: AppNotification[];
  credentials?: Array<{
    membershipId: string;
    groupId: string;
    email?: string;
    phone: string;
    salt: string;
    hash: string;
  }>;
  nextSeq?: number;
}

function buildSeedNotifications(): AppNotification[] {
  return [
    {
      id: 'notif-seed-1',
      recipientRole: 'coordinator',
      groupId: 'grp-kw-youth-vanguard',
      membershipId: 'KW-SGM-ILW-004832',
      title: 'Member Awaiting Approval',
      body: 'Kafilat Abiodun Mustapha (Magaji Ngeri Ward) registered under Kwara Central Progressive Youth Vanguard and is awaiting your validation.',
      category: 'approval_request',
      read: false,
      createdAt: new Date().toISOString(),
    },
    {
      id: 'notif-seed-2',
      recipientRole: 'all',
      title: 'SGM Central Registry Active',
      body: 'All 16 LGAs and 193 electoral wards are connected for single-VIN verification and instant digital pass issuance.',
      category: 'system',
      read: false,
      createdAt: new Date().toISOString(),
    },
  ];
}

export class SgmDatabase {
  db: DatabaseSync;

  constructor(dataDir: string) {
    fs.mkdirSync(dataDir, {recursive: true});
    const sqlitePath = path.join(dataDir, 'sgm-hub.db');
    this.db = new DatabaseSync(sqlitePath);
    this.db.exec('PRAGMA journal_mode = WAL;');
    this.db.exec('PRAGMA foreign_keys = ON;');
    this.db.exec('PRAGMA busy_timeout = 5000;');
    this.initSchema();
    this.bootstrapData(path.join(dataDir, 'sgm-database.json'));
  }

  private initSchema(): void {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS meta (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS groups (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        acronym TEXT NOT NULL,
        referralCode TEXT NOT NULL UNIQUE,
        lgaId TEXT NOT NULL,
        ward TEXT NOT NULL,
        focusArea TEXT NOT NULL,
        coordinatorName TEXT NOT NULL,
        leaderStatus TEXT NOT NULL DEFAULT 'Approved',
        logoUrl TEXT,
        brandColor TEXT,
        createdAt TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS members (
        id TEXT PRIMARY KEY,
        membershipId TEXT NOT NULL UNIQUE,
        fullName TEXT NOT NULL,
        phone TEXT NOT NULL,
        email TEXT,
        residentialAddress TEXT NOT NULL,
        voterStatus TEXT NOT NULL,
        voterVin TEXT NOT NULL UNIQUE,
        photoUrl TEXT,
        lgaId TEXT NOT NULL,
        lgaName TEXT NOT NULL,
        ward TEXT NOT NULL,
        groupId TEXT NOT NULL,
        primaryGroupId TEXT NOT NULL,
        groupName TEXT NOT NULL,
        position TEXT NOT NULL,
        roleIntent TEXT DEFAULT 'Member',
        referredByCode TEXT,
        status TEXT NOT NULL,
        verificationStatus TEXT NOT NULL,
        flagReason TEXT,
        ndpaConsent INTEGER NOT NULL DEFAULT 1,
        registeredAt TEXT NOT NULL,
        passwordSet INTEGER NOT NULL DEFAULT 0
      );

      CREATE INDEX IF NOT EXISTS idx_members_group ON members(primaryGroupId);
      CREATE INDEX IF NOT EXISTS idx_members_lga ON members(lgaId);
      CREATE INDEX IF NOT EXISTS idx_members_phone ON members(phone);

      CREATE TABLE IF NOT EXISTS positions (
        title TEXT PRIMARY KEY
      );

      CREATE TABLE IF NOT EXISTS ads (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        description TEXT NOT NULL,
        type TEXT NOT NULL,
        mediaUrl TEXT NOT NULL,
        videoPosterUrl TEXT,
        ctaLabel TEXT NOT NULL,
        destinationUrl TEXT NOT NULL,
        placement TEXT NOT NULL,
        startDate TEXT NOT NULL,
        endDate TEXT NOT NULL,
        sortOrder INTEGER NOT NULL DEFAULT 1,
        active INTEGER NOT NULL DEFAULT 1
      );

      CREATE TABLE IF NOT EXISTS announcements (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        summary TEXT NOT NULL,
        publishedAt TEXT NOT NULL,
        category TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS transfers (
        id TEXT PRIMARY KEY,
        memberId TEXT NOT NULL,
        membershipId TEXT NOT NULL,
        memberName TEXT NOT NULL,
        fromGroupId TEXT NOT NULL,
        fromGroupName TEXT NOT NULL,
        toGroupId TEXT NOT NULL,
        toGroupName TEXT NOT NULL,
        fromWard TEXT NOT NULL,
        toWard TEXT NOT NULL,
        performedBy TEXT NOT NULL,
        reason TEXT NOT NULL,
        transferredAt TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS notifications (
        id TEXT PRIMARY KEY,
        recipientRole TEXT NOT NULL,
        groupId TEXT,
        membershipId TEXT,
        title TEXT NOT NULL,
        body TEXT NOT NULL,
        category TEXT NOT NULL,
        read INTEGER NOT NULL DEFAULT 0,
        createdAt TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS credentials (
        id TEXT PRIMARY KEY,
        role TEXT NOT NULL,
        membershipId TEXT NOT NULL,
        groupId TEXT NOT NULL,
        email TEXT,
        phone TEXT NOT NULL,
        salt TEXT NOT NULL,
        hash TEXT NOT NULL,
        createdAt TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS inquiries (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        phone TEXT NOT NULL,
        lga TEXT NOT NULL,
        message TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'New',
        createdAt TEXT NOT NULL
      );
    `);
  }

  private getMeta(key: string): string | null {
    const row = this.db
      .prepare('SELECT value FROM meta WHERE key = ?')
      .get(key) as {value: string} | undefined;
    return row ? row.value : null;
  }

  private setMeta(key: string, value: string): void {
    this.db
      .prepare(
        'INSERT INTO meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
      )
      .run(key, value);
  }

  getOrCreateAuthSecret(): string {
    const envSecret = process.env.AUTH_SECRET?.trim();
    if (envSecret && envSecret.length >= 16) {
      return envSecret;
    }
    const existing = this.getMeta('authSecret');
    if (existing && existing.length >= 32) {
      return existing;
    }
    const generated = crypto.randomBytes(32).toString('hex');
    this.setMeta('authSecret', generated);
    return generated;
  }

  getNextSeq(): number {
    const raw = this.getMeta('nextSeq');
    const parsed = raw ? Number(raw) : 4837;
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 4837;
  }

  incrementNextSeq(): number {
    const current = this.getNextSeq();
    this.setMeta('nextSeq', String(current + 1));
    return current;
  }

  private bootstrapData(legacyJsonPath: string): void {
    const seeded = this.getMeta('seeded');
    if (!seeded) {
      let legacy: LegacyJsonDb | null = null;
      if (fs.existsSync(legacyJsonPath)) {
        try {
          legacy = JSON.parse(fs.readFileSync(legacyJsonPath, 'utf8')) as LegacyJsonDb;
        } catch {
          legacy = null;
        }
      }

      const groups = Array.isArray(legacy?.groups) && legacy.groups.length > 0 ? legacy.groups : SEED_GROUPS;
      const members = Array.isArray(legacy?.members) && legacy.members.length > 0 ? legacy.members : SEED_MEMBERS;
      const positions =
        Array.isArray(legacy?.positions) && legacy.positions.length > 0
          ? legacy.positions
          : DEFAULT_POSITIONS;
      const ads = Array.isArray(legacy?.ads) && legacy.ads.length > 0 ? legacy.ads : SEED_ADS;
      const announcements =
        Array.isArray(legacy?.announcements) && legacy.announcements.length > 0
          ? legacy.announcements
          : SEED_ANNOUNCEMENTS;
      const transfers =
        Array.isArray(legacy?.transfers) ? legacy.transfers : SEED_TRANSFERS;
      const notifications =
        Array.isArray(legacy?.notifications) && legacy.notifications.length > 0
          ? legacy.notifications
          : buildSeedNotifications();
      const nextSeq = typeof legacy?.nextSeq === 'number' ? legacy.nextSeq : 4837;

      this.db.exec('BEGIN IMMEDIATE');
      try {
        for (const g of groups) this.insertGroupRow(g);
        for (const m of members) this.insertMemberRow(m);
        for (const p of positions) {
          this.db.prepare('INSERT OR IGNORE INTO positions (title) VALUES (?)').run(p);
        }
        for (const a of ads) this.upsertAdRow(a);
        for (const ann of announcements) {
          this.db
            .prepare(
              'INSERT OR IGNORE INTO announcements (id, title, summary, publishedAt, category) VALUES (?, ?, ?, ?, ?)',
            )
            .run(ann.id, ann.title, ann.summary, ann.publishedAt, ann.category);
        }
        for (const tr of transfers) this.insertTransferRow(tr);
        for (const n of notifications) this.insertNotificationRow(n);
        if (Array.isArray(legacy?.credentials)) {
          for (const c of legacy.credentials) {
            this.upsertCredential({
              id: `coord-${c.membershipId}`,
              role: 'coordinator',
              membershipId: c.membershipId,
              groupId: c.groupId,
              email: c.email,
              phone: c.phone,
              salt: c.salt,
              hash: c.hash,
              createdAt: new Date().toISOString(),
            });
          }
        }
        this.setMeta('nextSeq', String(nextSeq));
        this.setMeta('seeded', '1');
        this.db.exec('COMMIT');
      } catch (err) {
        this.db.exec('ROLLBACK');
        throw err;
      }
    }

    // Optional env-configured ADMIN_PASSCODE sync
    const envAdminPass = process.env.ADMIN_PASSCODE?.trim();
    if (envAdminPass && envAdminPass.length >= 6) {
      const {salt, hash} = hashPassword(envAdminPass);
      this.upsertCredential({
        id: 'admin-primary',
        role: 'super_admin',
        membershipId: 'SA-ADMIN-001',
        groupId: 'state-secretariat',
        email: 'admin@kwarasgm.gov.ng',
        phone: '08030004500',
        salt,
        hash,
        createdAt: new Date().toISOString(),
      });
    }
  }

  hasAdminCredential(): boolean {
    const row = this.db
      .prepare("SELECT id FROM credentials WHERE id = 'admin-primary' OR role = 'super_admin' LIMIT 1")
      .get();
    return Boolean(row);
  }

  setAdminPasscode(passcode: string): void {
    const {salt, hash} = hashPassword(passcode);
    this.upsertCredential({
      id: 'admin-primary',
      role: 'super_admin',
      membershipId: 'SA-ADMIN-001',
      groupId: 'state-secretariat',
      email: 'admin@kwarasgm.gov.ng',
      phone: '08030004500',
      salt,
      hash,
      createdAt: new Date().toISOString(),
    });
  }

  upsertCredential(cred: CredentialRow): void {
    this.db
      .prepare(
        `INSERT INTO credentials (id, role, membershipId, groupId, email, phone, salt, hash, createdAt)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           role = excluded.role,
           membershipId = excluded.membershipId,
           groupId = excluded.groupId,
           email = excluded.email,
           phone = excluded.phone,
           salt = excluded.salt,
           hash = excluded.hash`,
      )
      .run(
        cred.id,
        cred.role,
        cred.membershipId,
        cred.groupId,
        cred.email ?? null,
        cred.phone,
        cred.salt,
        cred.hash,
        cred.createdAt,
      );
  }

  findAdminCredential(): CredentialRow | null {
    const row = this.db
      .prepare("SELECT * FROM credentials WHERE id = 'admin-primary' OR role = 'super_admin' LIMIT 1")
      .get() as CredentialRow | undefined;
    return row ?? null;
  }

  findCoordinatorCredential(identifierLower: string): CredentialRow | null {
    const row = this.db
      .prepare(
        `SELECT * FROM credentials
         WHERE role = 'coordinator'
           AND (lower(membershipId) = ? OR lower(phone) = ? OR lower(coalesce(email, '')) = ?)
         LIMIT 1`,
      )
      .get(identifierLower, identifierLower, identifierLower) as CredentialRow | undefined;
    return row ?? null;
  }

  private insertGroupRow(g: SupportGroup): void {
    this.db
      .prepare(
        `INSERT OR REPLACE INTO groups
         (id, name, acronym, referralCode, lgaId, ward, focusArea, coordinatorName, leaderStatus, logoUrl, brandColor, createdAt)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        g.id,
        g.name,
        g.acronym,
        g.referralCode,
        g.lgaId,
        g.ward,
        g.focusArea,
        g.coordinatorName,
        g.leaderStatus ?? 'Approved',
        g.logoUrl ?? null,
        g.brandColor ?? null,
        g.createdAt,
      );
  }

  private insertMemberRow(m: Member): void {
    this.db
      .prepare(
        `INSERT OR REPLACE INTO members
         (id, membershipId, fullName, phone, email, residentialAddress, voterStatus, voterVin, photoUrl,
          lgaId, lgaName, ward, groupId, primaryGroupId, groupName, position, roleIntent, referredByCode,
          status, verificationStatus, flagReason, ndpaConsent, registeredAt, passwordSet)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        m.id,
        m.membershipId,
        m.fullName,
        m.phone,
        m.email ?? null,
        m.residentialAddress,
        m.voterStatus,
        m.voterVin,
        m.photoUrl ?? null,
        m.lgaId,
        m.lgaName,
        m.ward,
        m.groupId,
        m.primaryGroupId || m.groupId,
        m.groupName,
        m.position,
        m.roleIntent ?? 'Member',
        m.referredByCode ?? null,
        m.status,
        m.verificationStatus,
        m.flagReason ?? null,
        m.ndpaConsent ? 1 : 0,
        m.registeredAt,
        m.passwordSet ? 1 : 0,
      );
  }

  private upsertAdRow(a: AdItem): void {
    this.db
      .prepare(
        `INSERT INTO ads
         (id, title, description, type, mediaUrl, videoPosterUrl, ctaLabel, destinationUrl, placement, startDate, endDate, sortOrder, active)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           title = excluded.title,
           description = excluded.description,
           type = excluded.type,
           mediaUrl = excluded.mediaUrl,
           videoPosterUrl = excluded.videoPosterUrl,
           ctaLabel = excluded.ctaLabel,
           destinationUrl = excluded.destinationUrl,
           placement = excluded.placement,
           startDate = excluded.startDate,
           endDate = excluded.endDate,
           sortOrder = excluded.sortOrder,
           active = excluded.active`,
      )
      .run(
        a.id,
        a.title,
        a.description,
        a.type,
        a.mediaUrl,
        a.videoPosterUrl ?? null,
        a.ctaLabel,
        a.destinationUrl,
        a.placement,
        a.startDate,
        a.endDate,
        a.sortOrder,
        a.active ? 1 : 0,
      );
  }

  private insertTransferRow(tr: TransferAuditEntry): void {
    this.db
      .prepare(
        `INSERT OR REPLACE INTO transfers
         (id, memberId, membershipId, memberName, fromGroupId, fromGroupName, toGroupId, toGroupName, fromWard, toWard, performedBy, reason, transferredAt)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        tr.id,
        tr.memberId,
        tr.membershipId,
        tr.memberName,
        tr.fromGroupId,
        tr.fromGroupName,
        tr.toGroupId,
        tr.toGroupName,
        tr.fromWard,
        tr.toWard,
        tr.performedBy,
        tr.reason,
        tr.transferredAt,
      );
  }

  private insertNotificationRow(n: AppNotification): void {
    this.db
      .prepare(
        `INSERT OR REPLACE INTO notifications
         (id, recipientRole, groupId, membershipId, title, body, category, read, createdAt)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        n.id,
        n.recipientRole,
        n.groupId ?? null,
        n.membershipId ?? null,
        n.title,
        n.body,
        n.category,
        n.read ? 1 : 0,
        n.createdAt,
      );
  }

  private mapMemberRow(row: Record<string, unknown>): Member {
    return {
      id: String(row.id),
      membershipId: String(row.membershipId),
      fullName: String(row.fullName),
      phone: String(row.phone),
      email: row.email ? String(row.email) : undefined,
      residentialAddress: String(row.residentialAddress),
      voterStatus: row.voterStatus as Member['voterStatus'],
      voterVin: String(row.voterVin),
      photoUrl: row.photoUrl ? String(row.photoUrl) : undefined,
      lgaId: String(row.lgaId),
      lgaName: String(row.lgaName),
      ward: String(row.ward),
      groupId: String(row.groupId),
      primaryGroupId: String(row.primaryGroupId),
      groupName: String(row.groupName),
      position: String(row.position),
      roleIntent: (row.roleIntent as Member['roleIntent']) || 'Member',
      referredByCode: row.referredByCode ? String(row.referredByCode) : undefined,
      status: row.status as Member['status'],
      verificationStatus: row.verificationStatus as Member['verificationStatus'],
      flagReason: row.flagReason ? String(row.flagReason) : undefined,
      ndpaConsent: Boolean(row.ndpaConsent),
      registeredAt: String(row.registeredAt),
      passwordSet: Boolean(row.passwordSet),
    };
  }

  private mapGroupRow(row: Record<string, unknown>): SupportGroup {
    return {
      id: String(row.id),
      name: String(row.name),
      acronym: String(row.acronym),
      referralCode: String(row.referralCode),
      lgaId: String(row.lgaId),
      ward: String(row.ward),
      focusArea: String(row.focusArea),
      coordinatorName: String(row.coordinatorName),
      leaderStatus: (row.leaderStatus as SupportGroup['leaderStatus']) || 'Approved',
      logoUrl: row.logoUrl ? String(row.logoUrl) : undefined,
      brandColor: row.brandColor ? String(row.brandColor) : undefined,
      createdAt: String(row.createdAt),
    };
  }

  private mapAdRow(row: Record<string, unknown>): AdItem {
    return {
      id: String(row.id),
      title: String(row.title),
      description: String(row.description),
      type: row.type === 'video' ? 'video' : 'banner',
      mediaUrl: String(row.mediaUrl),
      videoPosterUrl: row.videoPosterUrl ? String(row.videoPosterUrl) : undefined,
      ctaLabel: String(row.ctaLabel),
      destinationUrl: String(row.destinationUrl),
      placement: row.placement as AdPlacement,
      startDate: String(row.startDate),
      endDate: String(row.endDate),
      sortOrder: Number(row.sortOrder),
      active: Boolean(row.active),
    };
  }

  private mapNotificationRow(row: Record<string, unknown>): AppNotification {
    return {
      id: String(row.id),
      recipientRole: row.recipientRole as AppNotification['recipientRole'],
      groupId: row.groupId ? String(row.groupId) : undefined,
      membershipId: row.membershipId ? String(row.membershipId) : undefined,
      title: String(row.title),
      body: String(row.body),
      category: row.category as AppNotification['category'],
      read: Boolean(row.read),
      createdAt: String(row.createdAt),
    };
  }

  listAllGroups(): SupportGroup[] {
    const rows = this.db
      .prepare('SELECT * FROM groups ORDER BY rowid DESC')
      .all() as Array<Record<string, unknown>>;
    return rows.map((r) => this.mapGroupRow(r));
  }

  getGroupById(id: string): SupportGroup | null {
    const row = this.db
      .prepare('SELECT * FROM groups WHERE id = ?')
      .get(id) as Record<string, unknown> | undefined;
    return row ? this.mapGroupRow(row) : null;
  }

  listAllMembers(): Member[] {
    const rows = this.db
      .prepare('SELECT * FROM members ORDER BY rowid DESC')
      .all() as Array<Record<string, unknown>>;
    return rows.map((r) => this.mapMemberRow(r));
  }

  getMemberById(id: string): Member | null {
    const row = this.db
      .prepare('SELECT * FROM members WHERE id = ?')
      .get(id) as Record<string, unknown> | undefined;
    return row ? this.mapMemberRow(row) : null;
  }

  findMemberByIdentifier(identifierLower: string): Member | null {
    const row = this.db
      .prepare(
        `SELECT * FROM members
         WHERE lower(membershipId) = ? OR lower(phone) = ? OR lower(coalesce(email, '')) = ?
         LIMIT 1`,
      )
      .get(identifierLower, identifierLower, identifierLower) as
      | Record<string, unknown>
      | undefined;
    return row ? this.mapMemberRow(row) : null;
  }

  listAllPositions(): string[] {
    const rows = this.db
      .prepare('SELECT title FROM positions ORDER BY rowid ASC')
      .all() as Array<{title: string}>;
    return rows.map((r) => r.title);
  }

  listAllAds(): AdItem[] {
    const rows = this.db
      .prepare('SELECT * FROM ads ORDER BY sortOrder ASC, rowid ASC')
      .all() as Array<Record<string, unknown>>;
    return rows.map((r) => this.mapAdRow(r));
  }

  listAnnouncements(): OfficialAnnouncement[] {
    const rows = this.db
      .prepare('SELECT id, title, summary, publishedAt, category FROM announcements ORDER BY publishedAt DESC')
      .all() as Array<Record<string, unknown>>;
    return rows.map((r) => ({
      id: String(r.id),
      title: String(r.title),
      summary: String(r.summary),
      publishedAt: String(r.publishedAt),
      category: String(r.category),
    }));
  }

  listTransfers(): TransferAuditEntry[] {
    const rows = this.db
      .prepare('SELECT * FROM transfers ORDER BY rowid DESC')
      .all() as Array<Record<string, unknown>>;
    return rows.map((r) => ({
      id: String(r.id),
      memberId: String(r.memberId),
      membershipId: String(r.membershipId),
      memberName: String(r.memberName),
      fromGroupId: String(r.fromGroupId),
      fromGroupName: String(r.fromGroupName),
      toGroupId: String(r.toGroupId),
      toGroupName: String(r.toGroupName),
      fromWard: String(r.fromWard),
      toWard: String(r.toWard),
      performedBy: String(r.performedBy),
      reason: String(r.reason),
      transferredAt: String(r.transferredAt),
    }));
  }

  listNotifications(): AppNotification[] {
    const rows = this.db
      .prepare('SELECT * FROM notifications ORDER BY createdAt DESC, rowid DESC')
      .all() as Array<Record<string, unknown>>;
    return rows.map((r) => this.mapNotificationRow(r));
  }

  getPublicOverview() {
    const groups = this.listAllGroups();
    const positions = this.listAllPositions();
    const ads = this.listAllAds();
    const announcements = this.listAnnouncements();
    const totalMembersRow = this.db
      .prepare('SELECT COUNT(*) AS count FROM members')
      .get() as {count: number};
    const lgaRows = this.db
      .prepare('SELECT lgaId, COUNT(*) AS count FROM members GROUP BY lgaId')
      .all() as Array<{lgaId: string; count: number}>;
    const lgaMemberCounts: Record<string, number> = {};
    for (const r of lgaRows) {
      lgaMemberCounts[r.lgaId] = r.count;
    }

    const publicNotifications = this.listNotifications().filter(
      (n) => n.recipientRole === 'all',
    );

    return {
      groups,
      positions,
      ads,
      announcements,
      notifications: publicNotifications,
      stats: {
        totalMembers: totalMembersRow.count,
        totalGroups: groups.length,
        lgaMemberCounts,
      },
      nextSeq: this.getNextSeq(),
    };
  }

  getScopedStore(session: AuthSession | undefined) {
    const groups = this.listAllGroups();
    const positions = this.listAllPositions();
    const ads = this.listAllAds();
    const announcements = this.listAnnouncements();
    const allNotifications = this.listNotifications();
    const totalMembersRow = this.db
      .prepare('SELECT COUNT(*) AS count FROM members')
      .get() as {count: number};
    const lgaRows = this.db
      .prepare('SELECT lgaId, COUNT(*) AS count FROM members GROUP BY lgaId')
      .all() as Array<{lgaId: string; count: number}>;
    const lgaMemberCounts: Record<string, number> = {};
    for (const r of lgaRows) {
      lgaMemberCounts[r.lgaId] = r.count;
    }

    if (!session) {
      return {
        members: [] as Member[],
        groups,
        positions,
        ads,
        announcements,
        transfers: [] as TransferAuditEntry[],
        notifications: allNotifications.filter((n) => n.recipientRole === 'all'),
        stats: {
          totalMembers: totalMembersRow.count,
          totalGroups: groups.length,
          lgaMemberCounts,
        },
        nextSeq: this.getNextSeq(),
      };
    }

    if (session.role === 'super_admin') {
      return {
        members: this.listAllMembers(),
        groups,
        positions,
        ads,
        announcements,
        transfers: this.listTransfers(),
        notifications: allNotifications,
        stats: {
          totalMembers: totalMembersRow.count,
          totalGroups: groups.length,
          lgaMemberCounts,
        },
        nextSeq: this.getNextSeq(),
      };
    }

    if (session.role === 'coordinator') {
      const groupId = session.assignedGroupId || '';
      const groupMembers = this.db
        .prepare('SELECT * FROM members WHERE primaryGroupId = ? OR groupId = ? ORDER BY rowid DESC')
        .all(groupId, groupId)
        .map((r) => this.mapMemberRow(r as Record<string, unknown>));

      const scopedNotifs = allNotifications.filter(
        (n) =>
          n.recipientRole === 'all' ||
          (n.recipientRole === 'coordinator' && (!n.groupId || n.groupId === groupId)) ||
          (session.membershipId && n.membershipId === session.membershipId),
      );

      return {
        members: groupMembers,
        groups,
        positions,
        ads,
        announcements,
        transfers: [] as TransferAuditEntry[],
        notifications: scopedNotifs,
        stats: {
          totalMembers: totalMembersRow.count,
          totalGroups: groups.length,
          lgaMemberCounts,
        },
        nextSeq: this.getNextSeq(),
      };
    }

    // Member role: strictly own profile + public groups/ads/announcements + own notices
    const ownRows = session.membershipId
      ? (this.db
          .prepare('SELECT * FROM members WHERE membershipId = ? LIMIT 1')
          .all(session.membershipId) as Array<Record<string, unknown>>)
      : [];
    const scopedNotifs = allNotifications.filter(
      (n) =>
        n.recipientRole === 'all' ||
        (n.recipientRole === 'member' &&
          session.membershipId &&
          n.membershipId === session.membershipId),
    );

    return {
      members: ownRows.map((r) => this.mapMemberRow(r)),
      groups,
      positions,
      ads,
      announcements,
      transfers: [] as TransferAuditEntry[],
      notifications: scopedNotifs,
      stats: {
        totalMembers: totalMembersRow.count,
        totalGroups: groups.length,
        lgaMemberCounts,
      },
      nextSeq: this.getNextSeq(),
    };
  }

  getPublicVerification(membershipIdRaw: string) {
    const clean = membershipIdRaw.trim().toUpperCase();
    if (!clean) return null;
    const row = this.db
      .prepare('SELECT * FROM members WHERE upper(membershipId) = ? LIMIT 1')
      .get(clean) as Record<string, unknown> | undefined;
    if (!row) return null;

    const member = this.mapMemberRow(row);
    const group = this.getGroupById(member.primaryGroupId || member.groupId);
    const cleanVin = member.voterVin.trim().toUpperCase();
    const maskedVin =
      cleanVin.length <= 8
        ? cleanVin
        : `${cleanVin.slice(0, 5)}${'•'.repeat(Math.max(4, cleanVin.length - 9))}${cleanVin.slice(-4)}`;

    return {
      member: {
        id: member.id,
        membershipId: member.membershipId,
        fullName: member.fullName,
        photoUrl: member.photoUrl,
        lgaId: member.lgaId,
        lgaName: member.lgaName,
        ward: member.ward,
        groupId: member.groupId,
        primaryGroupId: member.primaryGroupId,
        groupName: member.groupName,
        position: member.position,
        status: member.status,
        verificationStatus: member.verificationStatus,
        registeredAt: member.registeredAt,
        maskedVin,
      },
      group,
    };
  }

  addPositionIfNew(title: string): string[] {
    const clean = title.trim();
    if (clean) {
      const existing = this.db
        .prepare('SELECT title FROM positions WHERE lower(title) = lower(?) LIMIT 1')
        .get(clean);
      if (!existing) {
        this.db.prepare('INSERT INTO positions (title) VALUES (?)').run(clean);
      }
    }
    return this.listAllPositions();
  }

  insertMember(member: Member, notification?: AppNotification): void {
    this.db.exec('BEGIN IMMEDIATE');
    try {
      this.insertMemberRow(member);
      if (member.position) {
        this.addPositionIfNew(member.position);
      }
      this.incrementNextSeq();
      if (notification) {
        this.insertNotificationRow(notification);
      }
      this.db.exec('COMMIT');
    } catch (err) {
      this.db.exec('ROLLBACK');
      throw err;
    }
  }

  insertLeaderRegistration(params: {
    group: SupportGroup;
    createNewGroup: boolean;
    member: Member;
    credential: CredentialRow;
    notification: AppNotification;
  }): void {
    this.db.exec('BEGIN IMMEDIATE');
    try {
      this.insertGroupRow(params.group);
      this.insertMemberRow(params.member);
      this.addPositionIfNew(params.member.position);
      this.upsertCredential(params.credential);
      this.incrementNextSeq();
      this.insertNotificationRow(params.notification);
      this.db.exec('COMMIT');
    } catch (err) {
      this.db.exec('ROLLBACK');
      throw err;
    }
  }

  approveMember(
    memberId: string,
    decision: 'approve' | 'decline',
    approvedBy: string,
  ): {member: Member; notification: AppNotification} | null {
    const target = this.getMemberById(memberId);
    if (!target) return null;

    const updatedMember: Member = {
      ...target,
      status: decision === 'approve' ? 'Active' : 'Inactive',
      verificationStatus: decision === 'approve' ? 'Verified' : target.verificationStatus,
      flagReason: decision === 'approve' ? undefined : target.flagReason,
    };

    const memberNotif: AppNotification = {
      id: `notif-${Date.now()}`,
      recipientRole: 'member',
      groupId: target.groupId,
      membershipId: target.membershipId,
      title:
        decision === 'approve'
          ? 'Membership Validated & Approved'
          : 'Membership Application Declined',
      body:
        decision === 'approve'
          ? `Your membership (${target.membershipId}) in ${target.groupName} has been validated by ${approvedBy}. Your QR Digital ID is now Active.`
          : `Your registration under ${target.groupName} was marked Inactive by ${approvedBy}. Contact your ward coordinator for details.`,
      category: 'approval_granted',
      read: false,
      createdAt: new Date().toISOString(),
    };

    this.db.exec('BEGIN IMMEDIATE');
    try {
      this.insertMemberRow(updatedMember);
      this.db
        .prepare(
          "UPDATE notifications SET read = 1 WHERE membershipId = ? AND category = 'approval_request'",
        )
        .run(target.membershipId);
      this.insertNotificationRow(memberNotif);
      this.db.exec('COMMIT');
      return {member: updatedMember, notification: memberNotif};
    } catch (err) {
      this.db.exec('ROLLBACK');
      throw err;
    }
  }

  updateMember(memberId: string, updates: Partial<Member>): Member | null {
    const current = this.getMemberById(memberId);
    if (!current) return null;
    const nextMember: Member = {
      ...current,
      fullName:
        typeof updates.fullName === 'string' && updates.fullName.trim()
          ? updates.fullName.trim()
          : current.fullName,
      phone:
        typeof updates.phone === 'string' && updates.phone.trim()
          ? updates.phone.trim()
          : current.phone,
      email: updates.email !== undefined ? updates.email?.trim() || undefined : current.email,
      ward:
        typeof updates.ward === 'string' && updates.ward.trim()
          ? updates.ward.trim()
          : current.ward,
      position:
        typeof updates.position === 'string' && updates.position.trim()
          ? updates.position.trim()
          : current.position,
      residentialAddress:
        typeof updates.residentialAddress === 'string' && updates.residentialAddress.trim()
          ? updates.residentialAddress.trim()
          : current.residentialAddress,
      status: updates.status || current.status,
      verificationStatus: updates.verificationStatus || current.verificationStatus,
      flagReason:
        updates.verificationStatus === 'Verified'
          ? undefined
          : updates.flagReason !== undefined
          ? updates.flagReason
          : current.flagReason,
    };

    this.db.exec('BEGIN IMMEDIATE');
    try {
      this.insertMemberRow(nextMember);
      this.addPositionIfNew(nextMember.position);
      this.db.exec('COMMIT');
      return nextMember;
    } catch (err) {
      this.db.exec('ROLLBACK');
      throw err;
    }
  }

  bulkInsertMembers(imported: Member[]): void {
    if (imported.length === 0) return;
    this.db.exec('BEGIN IMMEDIATE');
    try {
      for (const m of imported) {
        this.insertMemberRow(m);
        this.addPositionIfNew(m.position);
        this.incrementNextSeq();
      }
      this.db.exec('COMMIT');
    } catch (err) {
      this.db.exec('ROLLBACK');
      throw err;
    }
  }

  transferMember(params: {
    memberId: string;
    toGroupId: string;
    toWard: string;
    reason: string;
    performedBy: string;
  }): {member: Member; audit: TransferAuditEntry} | null {
    const targetMember = this.getMemberById(params.memberId);
    const destGroup = this.getGroupById(params.toGroupId);
    if (!targetMember || !destGroup) return null;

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
      toWard: params.toWard || destGroup.ward,
      performedBy: params.performedBy,
      reason: params.reason,
      transferredAt: new Date().toISOString().slice(0, 10),
    };

    const updatedMember: Member = {
      ...targetMember,
      groupId: destGroup.id,
      primaryGroupId: destGroup.id,
      groupName: destGroup.name,
      lgaId: destGroup.lgaId,
      lgaName: destLga ? destLga.name : destGroup.lgaId,
      ward: params.toWard || destGroup.ward,
    };

    this.db.exec('BEGIN IMMEDIATE');
    try {
      this.insertMemberRow(updatedMember);
      this.insertTransferRow(audit);
      this.db.exec('COMMIT');
      return {member: updatedMember, audit};
    } catch (err) {
      this.db.exec('ROLLBACK');
      throw err;
    }
  }

  createGroup(group: SupportGroup): SupportGroup {
    this.insertGroupRow(group);
    return group;
  }

  createNotification(notif: AppNotification): AppNotification {
    this.insertNotificationRow(notif);
    return notif;
  }

  markNotificationsRead(opts: {
    id?: string;
    groupId?: string;
    membershipId?: string;
    isAdmin?: boolean;
  }): AppNotification[] {
    if (opts.id) {
      this.db.prepare('UPDATE notifications SET read = 1 WHERE id = ?').run(opts.id);
    } else if (opts.groupId) {
      this.db.prepare('UPDATE notifications SET read = 1 WHERE groupId = ?').run(opts.groupId);
    } else if (opts.membershipId) {
      this.db
        .prepare('UPDATE notifications SET read = 1 WHERE membershipId = ?')
        .run(opts.membershipId);
    } else if (opts.isAdmin) {
      this.db.prepare('UPDATE notifications SET read = 1').run();
    }
    return this.listNotifications();
  }

  saveAd(ad: AdItem): AdItem {
    this.upsertAdRow(ad);
    return ad;
  }

  getAdById(id: string): AdItem | null {
    const row = this.db
      .prepare('SELECT * FROM ads WHERE id = ?')
      .get(id) as Record<string, unknown> | undefined;
    return row ? this.mapAdRow(row) : null;
  }

  swapAds(adIdA: string, adIdB: string, swapPlacement: boolean): AdItem[] | null {
    const a = this.getAdById(adIdA);
    const b = this.getAdById(adIdB);
    if (!a || !b) return null;

    this.db.exec('BEGIN IMMEDIATE');
    try {
      this.upsertAdRow({
        ...a,
        sortOrder: b.sortOrder,
        placement: swapPlacement ? b.placement : a.placement,
      });
      this.upsertAdRow({
        ...b,
        sortOrder: a.sortOrder,
        placement: swapPlacement ? a.placement : b.placement,
      });
      this.db.exec('COMMIT');
      return this.listAllAds();
    } catch (err) {
      this.db.exec('ROLLBACK');
      throw err;
    }
  }

  toggleAd(adId: string): AdItem[] {
    this.db.prepare('UPDATE ads SET active = CASE WHEN active = 1 THEN 0 ELSE 1 END WHERE id = ?').run(adId);
    return this.listAllAds();
  }

  deleteAd(adId: string): AdItem[] {
    this.db.prepare('DELETE FROM ads WHERE id = ?').run(adId);
    return this.listAllAds();
  }

  insertInquiry(inquiry: LiaisonInquiry): LiaisonInquiry {
    this.db
      .prepare(
        'INSERT INTO inquiries (id, name, phone, lga, message, status, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?)',
      )
      .run(
        inquiry.id,
        inquiry.name,
        inquiry.phone,
        inquiry.lga,
        inquiry.message,
        inquiry.status,
        inquiry.createdAt,
      );
    return inquiry;
  }

  listInquiries(): LiaisonInquiry[] {
    const rows = this.db
      .prepare('SELECT id, name, phone, lga, message, status, createdAt FROM inquiries ORDER BY createdAt DESC')
      .all() as Array<Record<string, unknown>>;
    return rows.map((r) => ({
      id: String(r.id),
      name: String(r.name),
      phone: String(r.phone),
      lga: String(r.lga),
      message: String(r.message),
      status: (r.status as LiaisonInquiry['status']) || 'New',
      createdAt: String(r.createdAt),
    }));
  }
}
