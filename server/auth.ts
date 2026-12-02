import crypto from 'node:crypto';
import type {NextFunction, Request, Response} from 'express';
import type {AuthSession, UserRole} from '../src/types/index.ts';

export const SESSION_COOKIE_NAME = 'sgm_session';
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

export interface SignedTokenPayload {
  session: AuthSession;
  iat: number;
  exp: number;
}

export interface AuthenticatedRequest extends Request {
  authSession?: AuthSession;
}

export function hashPassword(
  password: string,
  existingSalt?: string,
): {salt: string; hash: string} {
  const salt = existingSalt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return {salt, hash: derived};
}

export function verifyPassword(
  password: string,
  salt: string,
  expectedHash: string,
): boolean {
  try {
    const actual = crypto.scryptSync(password, salt, 64);
    const expected = Buffer.from(expectedHash, 'hex');
    if (actual.length !== expected.length) return false;
    return crypto.timingSafeEqual(actual, expected);
  } catch {
    return false;
  }
}

export function signSessionToken(session: AuthSession, secret: string): string {
  const nowSec = Math.floor(Date.now() / 1000);
  const payload: SignedTokenPayload = {
    session,
    iat: nowSec,
    exp: nowSec + SESSION_TTL_SECONDS,
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', secret)
    .update(encodedPayload)
    .digest('base64url');
  return `${encodedPayload}.${sig}`;
}

export function verifySessionToken(
  token: string,
  secret: string,
): AuthSession | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 2) return null;
    const [encodedPayload, providedSig] = parts;
    if (!encodedPayload || !providedSig) return null;

    const expectedSig = crypto
      .createHmac('sha256', secret)
      .update(encodedPayload)
      .digest('base64url');

    const a = Buffer.from(providedSig, 'utf8');
    const b = Buffer.from(expectedSig, 'utf8');
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return null;
    }

    const parsed = JSON.parse(
      Buffer.from(encodedPayload, 'base64url').toString('utf8'),
    ) as SignedTokenPayload;
    const nowSec = Math.floor(Date.now() / 1000);
    if (!parsed?.session?.role || typeof parsed.exp !== 'number' || parsed.exp < nowSec) {
      return null;
    }
    return parsed.session;
  } catch {
    return null;
  }
}

export function parseCookieHeader(header: string | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!header) return out;
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    if (k) {
      try {
        out[k] = decodeURIComponent(v);
      } catch {
        out[k] = v;
      }
    }
  }
  return out;
}

export function extractRequestToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    if (token) return token;
  }
  const cookies = parseCookieHeader(req.headers.cookie);
  if (cookies[SESSION_COOKIE_NAME]) {
    return cookies[SESSION_COOKIE_NAME];
  }
  return null;
}

export function setSessionCookie(req: Request, res: Response, token: string): void {
  const forwardedProto = String(req.headers['x-forwarded-proto'] || '');
  const isSecure = req.secure || forwardedProto.includes('https');
  const attrs = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    `Max-Age=${SESSION_TTL_SECONDS}`,
    'SameSite=Lax',
  ];
  if (isSecure) attrs.push('Secure');
  res.setHeader('Set-Cookie', attrs.join('; '));
}

export function clearSessionCookie(res: Response): void {
  res.setHeader(
    'Set-Cookie',
    `${SESSION_COOKIE_NAME}=; Path=/; HttpOnly; Max-Age=0; SameSite=Lax`,
  );
}

export function attachAuthSession(secret: string) {
  return (req: AuthenticatedRequest, _res: Response, next: NextFunction): void => {
    const token = extractRequestToken(req);
    if (token) {
      const session = verifySessionToken(token, secret);
      if (session) {
        req.authSession = session;
      }
    }
    next();
  };
}

export function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): void {
  if (!req.authSession) {
    res.status(401).json({error: 'Authentication required. Please sign in.'});
    return;
  }
  next();
}

export function requireRole(...roles: UserRole[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.authSession) {
      res.status(401).json({error: 'Authentication required. Please sign in.'});
      return;
    }
    if (!roles.includes(req.authSession.role)) {
      res.status(403).json({error: 'Insufficient permissions for this action.'});
      return;
    }
    next();
  };
}

export function createRateLimiter(opts: {windowMs: number; max: number}) {
  const hits = new Map<string, {count: number; resetAt: number}>();
  return (req: Request, res: Response, next: NextFunction): void => {
    const ip =
      String(req.headers['x-forwarded-for'] || '').split(',')[0]?.trim() ||
      req.ip ||
      'unknown';
    const key = `${req.path}:${ip}`;
    const now = Date.now();
    const record = hits.get(key);
    if (!record || record.resetAt < now) {
      hits.set(key, {count: 1, resetAt: now + opts.windowMs});
      next();
      return;
    }
    record.count += 1;
    if (record.count > opts.max) {
      res.status(429).json({
        error: 'Too many requests from this connection. Please wait a moment and try again.',
      });
      return;
    }
    next();
  };
}

export function isSafeMediaOrNavUrl(
  url: string,
  opts?: {allowHashRoute?: boolean; allowDataImage?: boolean},
): boolean {
  const clean = url.trim();
  if (!clean) return false;
  if (opts?.allowHashRoute && /^#[a-z0-9\-/?=&%]+$/i.test(clean)) {
    return true;
  }
  if (clean.startsWith('/') && !clean.startsWith('//')) {
    return true;
  }
  if (/^https?:\/\//i.test(clean)) {
    return true;
  }
  if (
    opts?.allowDataImage &&
    /^data:image\/(png|jpeg|jpg|webp|gif);base64,[a-z0-9+/=]+$/i.test(clean) &&
    clean.length <= 2_600_000
  ) {
    return true;
  }
  return false;
}
