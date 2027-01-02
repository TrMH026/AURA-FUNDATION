import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import type { AdminRole } from '../src/shared/types.ts';
import { canAccessAdminModule, type AdminModule } from '../src/shared/auraLogic.ts';

import {
  deleteAdminSession,
  getAdminSessionUser,
  getSettingValue,
  saveAdminSession,
  setSettingValue,
} from './db.ts';

let cachedSigningSecret: string | null = null;
function getSessionSigningSecret(): string {
  if (cachedSigningSecret) return cachedSigningSecret;
  if (process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16) {
    cachedSigningSecret = process.env.SESSION_SECRET;
    return cachedSigningSecret;
  }
  try {
    const existing = getSettingValue('session_signing_secret');
    if (existing && existing.length >= 32) {
      cachedSigningSecret = existing;
      return existing;
    }
    const generated = crypto.randomBytes(32).toString('hex');
    setSettingValue('session_signing_secret', generated);
    cachedSigningSecret = generated;
    return generated;
  } catch {
    cachedSigningSecret = crypto.randomBytes(32).toString('hex');
    return cachedSigningSecret;
  }
}

export interface AuthenticatedAdmin {
  id: string;
  email: string;
  fullName: string;
  role: AdminRole;
  mfaVerified: boolean;
  totpEnabled?: boolean;
}

const SESSION_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours
const MFA_CHALLENGE_TTL_MS = 5 * 60 * 1000; // 5 minutes

let cachedFieldKey: Buffer | null = null;
function getFieldEncryptionKey(): Buffer {
  if (cachedFieldKey) return cachedFieldKey;
  const envKey = (process.env.FIELD_ENCRYPTION_KEY || '').trim();
  if (envKey.length >= 16) {
    cachedFieldKey = crypto.createHash('sha256').update(envKey, 'utf8').digest();
    return cachedFieldKey;
  }
  try {
    const existing = getSettingValue('field_encryption_key');
    if (existing && /^[0-9a-f]{64}$/i.test(existing)) {
      cachedFieldKey = Buffer.from(existing, 'hex');
      return cachedFieldKey;
    }
    const generated = crypto.randomBytes(32);
    setSettingValue('field_encryption_key', generated.toString('hex'));
    cachedFieldKey = generated;
    return cachedFieldKey;
  } catch {
    cachedFieldKey = crypto.randomBytes(32);
    return cachedFieldKey;
  }
}

/**
 * Encrypt sensitive PII/safeguarding fields using authenticated AES-256-GCM.
 */
export function encryptSensitiveText(plain: string): string {
  const text = String(plain ?? '');
  if (!text) return '';
  if (text.startsWith('enc:v1:')) return text;
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', getFieldEncryptionKey(), iv);
  const encrypted = Buffer.concat([cipher.update(text, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `enc:v1:${iv.toString('hex')}:${tag.toString('hex')}:${encrypted.toString('hex')}`;
}

export function decryptSensitiveText(stored: string | null | undefined): string {
  const val = String(stored ?? '');
  if (!val || !val.startsWith('enc:v1:')) return val;
  const parts = val.split(':');
  if (parts.length !== 5) return val;
  const [iv, tag, data] = parts.slice(2).map((p) => Buffer.from(p, 'hex'));
  // Records written before FIELD_ENCRYPTION_KEY was set still need the database-stored key.
  for (const getKey of [getFieldEncryptionKey, () => Buffer.from(getSettingValue('field_encryption_key') ?? '', 'hex')]) {
    try {
      const key = getKey();
      const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv, { authTagLength: 16 });
      decipher.setAuthTag(tag);
      return Buffer.concat([decipher.update(data), decipher.final()]).toString('utf8');
    } catch {
      // Wrong key or damaged record: try the next key
    }
  }
  return '[Encrypted record unavailable]';
}

export function safeStringEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(crypto.createHash('sha256').update(a).digest());
  const bufB = Buffer.from(crypto.createHash('sha256').update(b).digest());
  return crypto.timingSafeEqual(bufA, bufB);
}

// ============================================================
// RFC 6238 TOTP 2FA & MFA CHALLENGE TOKENS
// ============================================================
const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

export function base32Encode(buf: Buffer): string {
  let bits = 0;
  let value = 0;
  let output = '';
  for (const byte of buf) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      output += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) {
    output += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  }
  return output;
}

export function base32Decode(str: string): Buffer {
  const cleaned = str.toUpperCase().replace(/[^A-Z2-7]/g, '');
  let bits = 0;
  let value = 0;
  const bytes: number[] = [];
  for (const char of cleaned) {
    const idx = BASE32_ALPHABET.indexOf(char);
    if (idx < 0) continue;
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }
  return Buffer.from(bytes);
}

export function generateTotpSecret(): string {
  return base32Encode(crypto.randomBytes(20));
}

export function buildOtpAuthUri(email: string, secret: string, issuer = 'AURA Foundation'): string {
  const label = encodeURIComponent(`${issuer}:${email}`);
  return `otpauth://totp/${label}?secret=${encodeURIComponent(secret)}&issuer=${encodeURIComponent(issuer)}&algorithm=SHA1&digits=6&period=30`;
}

export function generateTotpCode(secret: string, stepOffset = 0, nowMs = Date.now()): string {
  const key = base32Decode(secret);
  const counter = Math.floor(nowMs / 1000 / 30) + stepOffset;
  const msg = Buffer.alloc(8);
  msg.writeBigInt64BE(BigInt(counter), 0);
  const hmac = crypto.createHmac('sha1', key).update(msg).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const code =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);
  return String(code % 1_000_000).padStart(6, '0');
}

export function verifyTotpCode(secret: string, candidateCode: string, nowMs = Date.now()): boolean {
  const clean = String(candidateCode || '').replace(/\s+/g, '');
  if (!/^\d{6}$/.test(clean) || !secret) return false;
  for (const offset of [-1, 0, 1]) {
    const expected = generateTotpCode(secret, offset, nowMs);
    if (safeStringEqual(clean, expected)) {
      return true;
    }
  }
  return false;
}

const usedTotpCodes = new Map<string, number>();

/** Like verifyTotpCode, but each code works once, so one that was seen or phished cannot be used again. */
export function consumeTotpCode(userId: string, secret: string, candidateCode: string, nowMs = Date.now()): boolean {
  if (!verifyTotpCode(secret, candidateCode, nowMs)) return false;
  for (const [key, expiresAt] of usedTotpCodes) if (expiresAt < nowMs) usedTotpCodes.delete(key);
  const key = `${userId}:${candidateCode.replace(/\s+/g, '')}`;
  if (usedTotpCodes.has(key)) return false;
  usedTotpCodes.set(key, nowMs + 120_000);
  return true;
}

/** Eight single-use codes for a lost phone. Digits only, so the numeric keypad can enter them. */
export function generateRecoveryCodes(): string[] {
  return Array.from({ length: 8 }, () =>
    String(crypto.randomInt(1e12)).padStart(12, '0').replace(/(\d{4})(?=\d)/g, '$1-'),
  );
}

/** Returns the codes that are left after using one, or null when the code is not valid. */
export function useRecoveryCode(codes: string[], candidate: string): string[] | null {
  const digits = candidate.replace(/\D/g, '');
  const left = codes.filter((code) => !safeStringEqual(code.replace(/\D/g, ''), digits));
  return left.length < codes.length ? left : null;
}

export function createMfaChallengeToken(userId: string, email: string): string {
  const exp = Date.now() + MFA_CHALLENGE_TTL_MS;
  const nonce = crypto.randomBytes(12).toString('hex');
  const payload = Buffer.from(JSON.stringify({ userId, email, exp, nonce }), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', getSessionSigningSecret()).update(`mfa.${payload}`).digest('hex');
  return `${payload}.${sig}`;
}

export function verifyMfaChallengeToken(token: string): { userId: string; email: string } | null {
  if (!token || !token.includes('.')) return null;
  const [payload, sig] = token.split('.');
  const expectedSig = crypto.createHmac('sha256', getSessionSigningSecret()).update(`mfa.${payload}`).digest('hex');
  const a = Buffer.from(sig || '', 'utf8');
  const b = Buffer.from(expectedSig, 'utf8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      userId: string;
      email: string;
      exp: number;
    };
    if (!parsed.userId || !parsed.exp || parsed.exp < Date.now()) return null;
    return { userId: parsed.userId, email: parsed.email };
  } catch {
    return null;
  }
}

// ============================================================
// PROGRESSIVE FAILED-LOGIN LOCKOUT
// ============================================================
const failedLogins = new Map<string, { count: number; lockedUntil: number }>();

export function getLoginLockoutStatus(key: string): { locked: boolean; retryMinutes: number } {
  const rec = failedLogins.get(key);
  if (!rec) return { locked: false, retryMinutes: 0 };
  const remaining = rec.lockedUntil - Date.now();
  if (remaining > 0) {
    return { locked: true, retryMinutes: Math.max(1, Math.ceil(remaining / 60_000)) };
  }
  return { locked: false, retryMinutes: 0 };
}

export function recordFailedLoginAttempt(key: string): void {
  const rec = failedLogins.get(key) || { count: 0, lockedUntil: 0 };
  const nextCount = rec.count + 1;
  let lockedUntil = rec.lockedUntil;
  if (nextCount >= 10) {
    lockedUntil = Date.now() + 15 * 60_000;
  } else if (nextCount >= 5) {
    lockedUntil = Date.now() + 5 * 60_000;
  }
  // Attackers choose the keys, so the list must not grow without end. Oldest entries go first.
  if (failedLogins.size >= 10_000) failedLogins.delete(failedLogins.keys().next().value!);
  failedLogins.delete(key);
  failedLogins.set(key, { count: nextCount, lockedUntil });
}

export function clearFailedLoginAttempts(key: string): void {
  failedLogins.delete(key);
}

// ============================================================
// TAMPER-EVIDENT AUDIT HASH CHAINING
// ============================================================
export function computeAuditEntryHash(
  prevHash: string,
  entry: {
    id: string;
    actorEmail: string;
    actorRole: string;
    action: string;
    targetType: string;
    targetId: string;
    summary: string;
    createdAt: string;
  },
): string {
  const canonical = JSON.stringify([
    prevHash || 'GENESIS',
    entry.id,
    entry.actorEmail,
    entry.actorRole,
    entry.action,
    entry.targetType,
    entry.targetId,
    entry.summary,
    entry.createdAt,
  ]);
  return crypto.createHash('sha256').update(canonical, 'utf8').digest('hex');
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `scrypt:${salt}:${derived}`;
}

/** Checked when the email is unknown, so the answer takes as long as for a real account. */
export const UNKNOWN_USER_HASH = hashPassword(crypto.randomBytes(16).toString('hex'));

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 3 || parts[0] !== 'scrypt') {
    return false;
  }
  const [, salt, hexKey] = parts;
  const derived = crypto.scryptSync(password, salt, 64);
  const storedBuf = Buffer.from(hexKey, 'hex');
  if (derived.length !== storedBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(derived, storedBuf);
}

export function verifyEnvPasscode(candidate: string): boolean {
  const envPass = process.env.ADMIN_PASSCODE;
  if (!envPass || envPass.trim().length === 0) return false;
  const a = Buffer.from(candidate, 'utf8');
  const b = Buffer.from(envPass, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function validateStrongPassword(password: string): { valid: boolean; reason?: string } {
  if (!password || password.length < 12) {
    return { valid: false, reason: 'Password must be at least 12 characters long.' };
  }
  if (password.length > 200) {
    return { valid: false, reason: 'Password must be at most 200 characters long.' };
  }
  if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
    return {
      valid: false,
      reason: 'Password must include both letters and at least one number.',
    };
  }
  return { valid: true };
}

export function createSessionToken(user: AuthenticatedAdmin): string {
  const nonce = crypto.randomBytes(24).toString('hex');
  const payload = `${user.id}.${Date.now()}.${nonce}`;
  const sig = crypto
    .createHmac('sha256', getSessionSigningSecret())
    .update(payload)
    .digest('hex');
  const token = `${payload}.${sig}`;
  saveAdminSession(token, user.id, Date.now() + SESSION_TTL_MS);
  return token;
}

export function verifySessionToken(token: string): AuthenticatedAdmin | null {
  if (!token) return null;
  const lastDot = token.lastIndexOf('.');
  if (lastDot < 0) return null;
  const payload = token.slice(0, lastDot);
  const sig = token.slice(lastDot + 1);
  const expectedSig = crypto
    .createHmac('sha256', getSessionSigningSecret())
    .update(payload)
    .digest('hex');
  const a = Buffer.from(sig, 'utf8');
  const b = Buffer.from(expectedSig, 'utf8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return null;
  }
  const dbUser = getAdminSessionUser(token);
  if (!dbUser) return null;
  return {
    id: dbUser.id,
    email: dbUser.email,
    fullName: dbUser.fullName,
    role: dbUser.role,
    mfaVerified: dbUser.mfaEnabled,
    totpEnabled: Boolean(dbUser.totpEnabled),
  };
}

export function revokeSessionToken(token: string): void {
  deleteAdminSession(token);
}

export interface AuthedRequest extends Request {
  adminUser?: AuthenticatedAdmin;
  authToken?: string;
}

export function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const header = req.headers.authorization || '';
  const match = header.match(/^Bearer\s+(.+)$/i);
  if (!match) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  const token = match[1].trim();
  const user = verifySessionToken(token);
  if (!user) {
    res.status(401).json({ error: 'Invalid or expired session token.' });
    return;
  }
  // Until two-factor is set up, a session can only reach the account routes needed to set it up.
  if (!user.totpEnabled && !req.path.startsWith('/api/auth/')) {
    res.status(403).json({ error: 'Set up two-factor authentication first.', code: 'MFA_SETUP_REQUIRED' });
    return;
  }
  req.adminUser = user;
  req.authToken = token;
  next();
}

export function requireModulePermission(module: AdminModule) {
  return (req: AuthedRequest, res: Response, next: NextFunction): void => {
    if (!req.adminUser) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    if (!canAccessAdminModule(req.adminUser.role, module)) {
      res.status(403).json({
        error: `Access denied. Role "${req.adminUser.role}" is not authorized for the ${module} module.`,
      });
      return;
    }
    next();
  };
}

/** One home or phone owns a whole IPv6 /64, so its addresses must share one limit. */
function visitorKey(ip: string): string {
  if (!ip.includes(':') || ip.includes('.')) return ip.replace(/^::ffff:/i, '');
  const [head, tail = ''] = ip.split('::').map((part) => part.split(':').filter(Boolean));
  const zeros = Array(Math.max(0, 8 - head.length - tail.length)).fill('0');
  return [...head, ...zeros, ...tail].slice(0, 4).join(':');
}

/**
 * Fixed-window in-memory rate limiter. Counts per visitor and route pattern, not per URL text:
 * /api/auth/login/ and /API/auth/login reach the same route, and so does every guessed receipt code.
 */
export function createRateLimiter(windowMs: number, maxRequests: number) {
  const counts = new Map<string, number>();
  let windowEnds = 0;
  return (req: Request, res: Response, next: NextFunction): void => {
    const now = Date.now();
    if (now >= windowEnds) {
      counts.clear();
      windowEnds = now + windowMs;
    }
    const key = `${visitorKey(req.ip || 'unknown')} ${req.route?.path ?? ''}`;
    const count = (counts.get(key) ?? 0) + 1;
    counts.set(key, count);
    if (count > maxRequests) {
      res.setHeader('Retry-After', String(Math.ceil((windowEnds - now) / 1000)));
      res.status(429).json({
        error: 'Too many requests. Please wait briefly before trying again.',
      });
      return;
    }
    next();
  };
}

// ============================================================
// BOT CHECK (proof of work, no third party, nothing for visitors to solve)
// ============================================================
const BOT_CHECK_BITS = 14; // about 16,000 hashes: roughly a second on a phone
const BOT_CHECK_TTL_MS = 5 * 60_000;
const usedBotChecks = new Map<string, number>();

const signBotCheck = (payload: string) =>
  crypto.createHmac('sha256', getSessionSigningSecret()).update(`bot.${payload}`).digest('hex');

export function createBotCheck(): { token: string; bits: number } {
  const payload = `${Date.now() + BOT_CHECK_TTL_MS}.${crypto.randomBytes(12).toString('hex')}`;
  return { token: `${payload}.${signBotCheck(payload)}`, bits: BOT_CHECK_BITS };
}

export function consumeBotCheck(proof: string, nowMs = Date.now()): boolean {
  const match = /^((\d{13})\.[0-9a-f]{24})\.([0-9a-f]{64}):\d{1,10}$/.exec(proof);
  if (!match || Number(match[2]) < nowMs || !safeStringEqual(match[3], signBotCheck(match[1]))) return false;
  if (crypto.createHash('sha256').update(proof).digest().readUInt32BE(0) >= 2 ** (32 - BOT_CHECK_BITS)) return false;
  for (const [key, expiresAt] of usedBotChecks) {
    if (expiresAt >= nowMs) break; // oldest first
    usedBotChecks.delete(key);
  }
  if (usedBotChecks.has(match[1])) return false;
  usedBotChecks.set(match[1], nowMs + BOT_CHECK_TTL_MS);
  return true;
}

export function requireBotCheck(req: Request, res: Response, next: NextFunction): void {
  if (consumeBotCheck(req.get('X-Bot-Check') ?? '')) {
    next();
    return;
  }
  res.status(403).json({ error: 'The automatic bot check did not pass. Reload the page and try again.' });
}

// Companies that copy sites to train AI models. Search engines and AI search stay welcome: they bring visitors.
export const AI_TRAINING_BOTS = [
  'GPTBot', 'ClaudeBot', 'CCBot', 'Bytespider', 'Meta-ExternalAgent', 'Amazonbot', 'Diffbot', 'omgili', 'ImagesiftBot',
];
const AI_TRAINING_PATTERN = new RegExp(AI_TRAINING_BOTS.join('|'), 'i');
// Files that never exist here but that scanners ask every site for.
const SCANNER_PATTERN = /\/\.(?!well-known\/)|^\/(wp-|phpmyadmin|cgi-bin)|\.(php|aspx?|jsp|cgi|env|sql|bak|old|ini|log|ya?ml|tar|gz|zip|db)$/i;

export function blockUnwantedBots(req: Request, res: Response, next: NextFunction): void {
  if (SCANNER_PATTERN.test(req.path)) {
    res.status(404).type('text/plain').send('Not found.');
    return;
  }
  if (req.path !== '/robots.txt' && AI_TRAINING_PATTERN.test(req.get('User-Agent') ?? '')) {
    res.status(403).type('text/plain').send('Automated copying for AI training is not allowed.');
    return;
  }
  next();
}

export function generateSafeId(prefix: string): string {
  return `${prefix}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
}

export function sanitizeText(value: unknown, maxLen = 2000): string {
  if (typeof value !== 'string') return '';
  return value.replace(/\0/g, '').trim().slice(0, maxLen);
}

/**
 * Verify file magic bytes for safe image and PDF uploads.
 */
export function detectUploadMagicType(
  buf: Buffer,
  ext: string,
): { valid: boolean; ext?: string; mimeType?: string } {
  if (buf.length < 4) return { valid: false };
  const lower = ext.toLowerCase();
  if (lower === 'pdf') {
    const head = buf.subarray(0, Math.min(buf.length, 1024)).toString('latin1');
    return head.includes('%PDF-')
      ? { valid: true, ext: 'pdf', mimeType: 'application/pdf' }
      : { valid: false };
  }

  // For images, inspect actual magic bytes so mismatched browser-saved extensions (e.g. JPEG named .png) still work safely
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) {
    return { valid: true, ext: 'png', mimeType: 'image/png' };
  }
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return { valid: true, ext: 'jpg', mimeType: 'image/jpeg' };
  }
  if (buf.subarray(0, 4).toString('ascii') === 'GIF8') {
    return { valid: true, ext: 'gif', mimeType: 'image/gif' };
  }
  if (
    buf.length >= 12 &&
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return { valid: true, ext: 'webp', mimeType: 'image/webp' };
  }
  if (buf[0] === 0x42 && buf[1] === 0x4d) {
    return { valid: true, ext: 'bmp', mimeType: 'image/bmp' };
  }
  return { valid: false };
}
