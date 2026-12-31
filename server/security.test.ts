import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clearFailedLoginAttempts,
  computeAuditEntryHash,
  createMfaChallengeToken,
  decryptSensitiveText,
  encryptSensitiveText,
  consumeTotpCode,
  generateRecoveryCodes,
  generateTotpCode,
  generateTotpSecret,
  getLoginLockoutStatus,
  recordFailedLoginAttempt,
  safeStringEqual,
  verifyMfaChallengeToken,
  useRecoveryCode,
  verifyTotpCode,
} from './security.ts';

test('AES-256-GCM sensitive field encryption roundtrip and plaintext legacy compatibility', () => {
  const secret = 'Whistleblower phone +8801711223344 in Gazipur';
  const encrypted = encryptSensitiveText(secret);
  assert.ok(encrypted.startsWith('enc:v1:'));
  assert.ok(!encrypted.includes('8801711223344'));
  assert.equal(decryptSensitiveText(encrypted), secret);
  // Idempotent on already encrypted text and readable on legacy plaintext
  assert.equal(encryptSensitiveText(encrypted), encrypted);
  assert.equal(decryptSensitiveText('Legacy Plaintext'), 'Legacy Plaintext');
});

test('RFC 6238 TOTP generator and verifier match current step and reject wrong codes', () => {
  const secret = generateTotpSecret();
  assert.ok(secret.length >= 32);
  const now = 1798000000000;
  const validCode = generateTotpCode(secret, 0, now);
  assert.equal(validCode.length, 6);
  assert.equal(verifyTotpCode(secret, validCode, now), true);
  assert.equal(verifyTotpCode(secret, generateTotpCode(secret, -1, now), now), true);
  assert.equal(verifyTotpCode(secret, '000000', now) && validCode !== '000000' ? true : verifyTotpCode(secret, validCode === '123456' ? '654321' : '123456', now), false);
});

test('MFA challenge token binds cleanly to user and email', () => {
  const challenge = createMfaChallengeToken('USR-123', 'lead@aurafoundation.org.bd');
  const verified = verifyMfaChallengeToken(challenge);
  assert.deepEqual(verified, { userId: 'USR-123', email: 'lead@aurafoundation.org.bd' });
  assert.equal(verifyMfaChallengeToken(challenge + 'tamper'), null);
});

test('Progressive login lockout activates after 5 failed attempts and clears on reset', () => {
  const key = 'test@aura.org|127.0.0.1';
  clearFailedLoginAttempts(key);
  assert.equal(getLoginLockoutStatus(key).locked, false);
  for (let i = 0; i < 5; i += 1) {
    recordFailedLoginAttempt(key);
  }
  assert.equal(getLoginLockoutStatus(key).locked, true);
  clearFailedLoginAttempts(key);
  assert.equal(getLoginLockoutStatus(key).locked, false);
});

test('SHA-256 audit hash chaining detects tampered records', () => {
  const e1 = {
    id: 'AUD-1',
    actorEmail: 'admin@aura.org',
    actorRole: 'Super Administrator',
    action: 'LOGIN',
    targetType: 'session',
    targetId: 'USR-1',
    summary: 'Signed in',
    createdAt: '2026-12-17T00:00:00Z',
  };
  const h1 = computeAuditEntryHash('GENESIS', e1);
  const h1Check = computeAuditEntryHash('GENESIS', { ...e1, summary: 'Tampered' });
  assert.notEqual(h1, h1Check);
  assert.equal(safeStringEqual(h1, h1), true);
});

test('an authenticator code works once per account, and a recovery code works once', () => {
  const secret = generateTotpSecret();
  const now = Date.now();
  const code = generateTotpCode(secret, 0, now);
  assert.equal(consumeTotpCode('U1', secret, code, now), true);
  assert.equal(consumeTotpCode('U1', secret, code, now), false);
  assert.equal(consumeTotpCode('U2', secret, code, now), true);

  const codes = generateRecoveryCodes();
  assert.equal(new Set(codes).size, 8);
  assert.match(codes[0], /^\d{4}-\d{4}-\d{4}$/);
  const left = useRecoveryCode(codes, codes[3].replace(/-/g, ' '))!;
  assert.equal(left.length, 7);
  assert.equal(useRecoveryCode(left, codes[3]), null);
  assert.equal(useRecoveryCode(codes, ''), null);
});
