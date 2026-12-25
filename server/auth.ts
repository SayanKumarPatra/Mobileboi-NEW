import crypto from 'node:crypto';
import type { Request, Response, NextFunction } from 'express';
import { loadDb } from './db.ts';

export const SESSION_COOKIE_NAME = 'mobileboi_session';
export const USER_SESSION_COOKIE_NAME = 'mobileboi_user_session';
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

interface SessionEntry {
  adminId: number;
  email: string;
  createdAt: string;
  expiresAt: number;
}

interface UserSessionEntry {
  userId: number;
  email: string;
  name: string;
  role: 'reader' | 'admin';
  expiresAt: number;
}

const activeSessions = new Map<string, SessionEntry>();
const activeUserSessions = new Map<string, UserSessionEntry>();

const EPHEMERAL_SECRET = crypto.randomBytes(32);

function getSigningSecret(): Buffer {
  const configured = process.env.SESSION_SECRET?.trim();
  if (configured && configured.length >= 16) {
    return Buffer.from(configured, 'utf-8');
  }
  return EPHEMERAL_SECRET;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const stored = Buffer.from(keyHex, 'hex');
    if (derived.length !== stored.length) return false;
    return crypto.timingSafeEqual(derived, stored);
  } catch {
    return false;
  }
}

export function getEnvAdminConfig(): { email: string; password: string } | null {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (email && password && password.length >= 6) {
    return { email, password };
  }
  return null;
}

export function needsAdminSetup(): boolean {
  if (getEnvAdminConfig()) {
    return false;
  }
  const db = loadDb();
  return db.admins.length === 0;
}

function signRawToken(rawToken: string): string {
  const sig = crypto
    .createHmac('sha256', getSigningSecret())
    .update(rawToken)
    .digest('hex')
    .slice(0, 24);
  return `${rawToken}.${sig}`;
}

function buildCookieHeader(req: Request, name: string, value: string, maxAgeSec: number): string {
  const isSecure =
    req.secure ||
    req.headers['x-forwarded-proto'] === 'https' ||
    process.env.NODE_ENV === 'production';

  const parts = [
    `${name}=${encodeURIComponent(value)}`,
    'HttpOnly',
    `Max-Age=${maxAgeSec}`,
    'Path=/',
  ];

  if (isSecure) {
    parts.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    parts.push('SameSite=Lax');
  }
  return parts.join('; ');
}

function appendSetCookie(res: Response, cookieValue: string): void {
  const existing = res.getHeader('Set-Cookie');
  if (!existing) {
    res.setHeader('Set-Cookie', cookieValue);
  } else if (Array.isArray(existing)) {
    res.setHeader('Set-Cookie', [...existing, cookieValue]);
  } else {
    res.setHeader('Set-Cookie', [String(existing), cookieValue]);
  }
}

// ---------------- Admin Session ----------------

export function createSession(adminId: number, email: string, createdAt: string): string {
  const fullToken = signRawToken(crypto.randomBytes(32).toString('hex'));
  activeSessions.set(fullToken, {
    adminId,
    email,
    createdAt,
    expiresAt: Date.now() + SESSION_TTL_MS,
  });
  return fullToken;
}

export function setSessionCookie(req: Request, res: Response, token: string): void {
  appendSetCookie(res, buildCookieHeader(req, SESSION_COOKIE_NAME, token, Math.floor(SESSION_TTL_MS / 1000)));
}

export function clearSessionCookie(req: Request, res: Response): void {
  appendSetCookie(res, buildCookieHeader(req, SESSION_COOKIE_NAME, '', 0));
}

export function extractToken(req: Request, cookieName = SESSION_COOKIE_NAME): string | null {
  const cookieToken = req.cookies?.[cookieName];
  if (typeof cookieToken === 'string' && cookieToken.length > 10) {
    return cookieToken;
  }
  const authHeader = req.headers.authorization;
  if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
    const bearer = authHeader.slice(7).trim();
    if (bearer.length > 10) return bearer;
  }
  return null;
}

export function getSessionFromRequest(req: Request): SessionEntry | null {
  const token = extractToken(req, SESSION_COOKIE_NAME);
  if (!token) return null;
  const session = activeSessions.get(token);
  if (!session) return null;
  if (Date.now() > session.expiresAt) {
    activeSessions.delete(token);
    return null;
  }
  return session;
}

export function revokeSession(req: Request): void {
  const token = extractToken(req, SESSION_COOKIE_NAME);
  if (token) activeSessions.delete(token);
}

// ---------------- Reader User Session ----------------

export function createUserSession(
  userId: number,
  email: string,
  name: string,
  role: 'reader' | 'admin'
): string {
  const fullToken = signRawToken(crypto.randomBytes(32).toString('hex'));
  activeUserSessions.set(fullToken, {
    userId,
    email,
    name,
    role,
    expiresAt: Date.now() + SESSION_TTL_MS,
  });
  return fullToken;
}

export function setUserSessionCookie(req: Request, res: Response, token: string): void {
  appendSetCookie(
    res,
    buildCookieHeader(req, USER_SESSION_COOKIE_NAME, token, Math.floor(SESSION_TTL_MS / 1000))
  );
}

export function clearUserSessionCookie(req: Request, res: Response): void {
  appendSetCookie(res, buildCookieHeader(req, USER_SESSION_COOKIE_NAME, '', 0));
}

export function getUserSessionFromRequest(req: Request): UserSessionEntry | null {
  const token = extractToken(req, USER_SESSION_COOKIE_NAME);
  if (!token) return null;
  const session = activeUserSessions.get(token);
  if (!session) return null;
  if (Date.now() > session.expiresAt) {
    activeUserSessions.delete(token);
    return null;
  }
  return session;
}

export function revokeUserSession(req: Request): void {
  const token = extractToken(req, USER_SESSION_COOKIE_NAME);
  if (token) activeUserSessions.delete(token);
}

// ---------------- CSRF & Rate Limiting ----------------

export function verifyCsrf(req: Request): boolean {
  if (req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS') {
    return true;
  }
  if (req.headers.authorization?.startsWith('Bearer ')) {
    return true;
  }
  if (req.headers['x-requested-with'] === 'MobileBoi') {
    return true;
  }
  const origin = req.headers.origin;
  const host = (req.headers['x-forwarded-host'] as string) || req.headers.host;
  if (origin && host) {
    try {
      const originHost = new URL(origin).host;
      if (originHost === host) return true;
    } catch {
      return false;
    }
  }
  return false;
}

export interface AuthenticatedRequest extends Request {
  admin?: {
    id: number;
    email: string;
    createdAt: string;
  };
  readerUser?: UserSessionEntry;
}

export function requireAdmin(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  if (!verifyCsrf(req)) {
    res.status(403).json({ error: 'নিরাপত্তা যাচাই ব্যর্থ হয়েছে। আবার চেষ্টা করুন।' });
    return;
  }
  const session = getSessionFromRequest(req);
  if (session) {
    req.admin = {
      id: session.adminId,
      email: session.email,
      createdAt: session.createdAt,
    };
    next();
    return;
  }
  // Allow reader accounts promoted to admin role to access admin routes too
  const userSession = getUserSessionFromRequest(req);
  if (userSession && userSession.role === 'admin') {
    const db = loadDb();
    const record = db.users.find((u) => u.id === userSession.userId);
    if (record && record.status === 'active' && record.role === 'admin') {
      req.admin = {
        id: record.id,
        email: record.email,
        createdAt: record.created_at,
      };
      next();
      return;
    }
  }
  res.status(401).json({ error: 'অনুগ্রহ করে প্রথমে অ্যাডমিন হিসেবে লগইন করুন।' });
}

export function requireReaderUser(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  if (!verifyCsrf(req)) {
    res.status(403).json({ error: 'নিরাপত্তা যাচাই ব্যর্থ হয়েছে।' });
    return;
  }
  const session = getUserSessionFromRequest(req);
  if (!session) {
    res.status(401).json({ error: 'অনুগ্রহ করে লগইন করুন।' });
    return;
  }
  req.readerUser = session;
  next();
}

const loginAttempts = new Map<string, { count: number; resetAt: number }>();
const MAX_ATTEMPTS = 8;
const WINDOW_MS = 15 * 60 * 1000;

export function checkLoginRateLimit(ip: string): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const entry = loginAttempts.get(ip);
  if (!entry || now > entry.resetAt) {
    return { allowed: true, retryAfterSec: 0 };
  }
  if (entry.count >= MAX_ATTEMPTS) {
    return { allowed: false, retryAfterSec: Math.ceil((entry.resetAt - now) / 1000) };
  }
  return { allowed: true, retryAfterSec: 0 };
}

export function recordFailedLogin(ip: string): void {
  const now = Date.now();
  const entry = loginAttempts.get(ip);
  if (!entry || now > entry.resetAt) {
    loginAttempts.set(ip, { count: 1, resetAt: now + WINDOW_MS });
  } else {
    entry.count += 1;
  }
}

export function clearFailedLogins(ip: string): void {
  loginAttempts.delete(ip);
}

export function safeEqualStrings(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf-8');
  const bufB = Buffer.from(b, 'utf-8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}
