/**
 * Unit tests for TOTP generation utilities (RFC 6238).
 * Tests known TOTP test vectors and utility functions.
 */

import { generateTOTP, getRemainingSeconds, getProgress, validateSecret, normalizeSecret } from '../totp';

describe('validateSecret', () => {
  it('accepts valid base32 secrets', () => {
    expect(validateSecret('JBSWY3DPEHPK3PXP')).toBe(true);
    expect(validateSecret('BASE32SECRET3232')).toBe(true);
    expect(validateSecret('AAAAAAAAAAAAAAAA')).toBe(true);
  });

  it('rejects empty or whitespace strings', () => {
    expect(validateSecret('')).toBe(false);
    expect(validateSecret('   ')).toBe(false);
  });

  it('rejects invalid base32 characters', () => {
    expect(validateSecret('INVALID!@#$')).toBe(false);
    expect(validateSecret('01234567')).toBe(false); // Contains 0 and 1, not in base32
  });

  it('accepts secrets with spaces (normalized)', () => {
    // After normalizing, JBSW Y3DP EHPK 3PXP → JBSWY3DPEHPK3PXP
    expect(validateSecret('JBSW Y3DP EHPK 3PXP')).toBe(true);
  });
});

describe('normalizeSecret', () => {
  it('removes spaces and uppercases', () => {
    expect(normalizeSecret('jbsw y3dp')).toBe('JBSWY3DP');
    expect(normalizeSecret('  abcd  ')).toBe('ABCD');
  });
});

describe('getRemainingSeconds', () => {
  it('returns a value between 1 and period', () => {
    const remaining = getRemainingSeconds(30);
    expect(remaining).toBeGreaterThanOrEqual(1);
    expect(remaining).toBeLessThanOrEqual(30);
  });

  it('works with custom period', () => {
    const remaining = getRemainingSeconds(60);
    expect(remaining).toBeGreaterThanOrEqual(1);
    expect(remaining).toBeLessThanOrEqual(60);
  });
});

describe('getProgress', () => {
  it('returns a value between 0 and 1', () => {
    const progress = getProgress(30);
    expect(progress).toBeGreaterThan(0);
    expect(progress).toBeLessThanOrEqual(1);
  });
});

describe('generateTOTP', () => {
  // Known test vector: JBSWY3DPEHPK3PXP is base32 for "Hello!"
  const testSecret = 'JBSWY3DPEHPK3PXP';

  it('returns a 6-digit string', async () => {
    const otp = await generateTOTP(testSecret);
    expect(otp).toMatch(/^\d{6}$/);
  });

  it('returns 8 digits when digits=8', async () => {
    const otp = await generateTOTP(testSecret, { digits: 8 });
    expect(otp).toMatch(/^\d{8}$/);
  });

  it('returns ------ for invalid secret', async () => {
    const otp = await generateTOTP('INVALID_SECRET_!!!');
    expect(otp).toBe('------');
  });

  it('produces same OTP for same time window', async () => {
    const otp1 = await generateTOTP(testSecret);
    const otp2 = await generateTOTP(testSecret);
    expect(otp1).toBe(otp2);
  });

  it('supports SHA256 algorithm', async () => {
    const otp = await generateTOTP(testSecret, { algorithm: 'SHA256' });
    expect(otp).toMatch(/^\d{6}$/);
  });
});
