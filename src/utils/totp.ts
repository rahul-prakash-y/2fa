/**
 * TOTP Utility – RFC 6238 compliant implementation.
 * Pure JavaScript implementation using native crypto APIs.
 * Secrets are never logged or exposed.
 */
import CryptoJS from 'crypto-js';
import { Algorithm } from '../types';

// ─────────────────────────────────────────────
// Base32 decoder (RFC 4648)
// ─────────────────────────────────────────────
const BASE32_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

function base32Decode(encoded: string): Uint8Array {
  const cleaned = encoded.replace(/=+$/, '').toUpperCase().replace(/\s/g, '');
  const bits: number[] = [];

  for (const char of cleaned) {
    const idx = BASE32_CHARS.indexOf(char);
    if (idx === -1) throw new Error(`Invalid base32 character: ${char}`);
    for (let i = 4; i >= 0; i--) bits.push((idx >> i) & 1);
  }

  const bytes = new Uint8Array(Math.floor(bits.length / 8));
  for (let i = 0; i < bytes.length; i++) {
    let byte = 0;
    for (let j = 0; j < 8; j++) byte = (byte << 1) | bits[i * 8 + j];
    bytes[i] = byte;
  }
  return bytes;
}

// ─────────────────────────────────────────────
// Dynamic truncation (RFC 4226)
// ─────────────────────────────────────────────
function dynamicTruncate(hmacResult: Uint8Array, digits: number): string {
  const offset = hmacResult[hmacResult.length - 1] & 0x0f;
  const binCode =
    ((hmacResult[offset] & 0x7f) << 24) |
    ((hmacResult[offset + 1] & 0xff) << 16) |
    ((hmacResult[offset + 2] & 0xff) << 8) |
    (hmacResult[offset + 3] & 0xff);

  const otp = binCode % Math.pow(10, digits);
  return otp.toString().padStart(digits, '0');
}

// Convert number to 8-byte big-endian Uint8Array
function numberToBytes(num: number): Uint8Array {
  const bytes = new Uint8Array(8);
  let n = num;
  for (let i = 7; i >= 0; i--) {
    bytes[i] = n & 0xff;
    n = Math.floor(n / 256);
  }
  return bytes;
}

// ─────────────────────────────────────────────
// Public API
// ─────────────────────────────────────────────

export interface TOTPOptions {
  algorithm?: Algorithm;
  digits?: number;
  period?: number;
}

/**
 * Generate a TOTP code via RFC 6238 using crypto-js HMAC.
 * Returns '------' on error — never throws, never logs secrets.
 */
export async function generateTOTP(
  secret: string,
  options?: TOTPOptions
): Promise<string> {
  try {
    const algorithm = options?.algorithm ?? 'SHA1';
    const digits = options?.digits ?? 6;
    const period = options?.period ?? 30;

    const counter = Math.floor(Date.now() / 1000 / period);
    const keyBytes = base32Decode(secret);
    const counterBytes = numberToBytes(counter);

    // Build key and message as hex strings
    const keyHexStr = Array.from(keyBytes)
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
    const msgHexStr = Array.from(counterBytes)
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');

    const keyHex = CryptoJS.enc.Hex.parse(keyHexStr);
    const msgHex = CryptoJS.enc.Hex.parse(msgHexStr);

    let hmac;
    if (algorithm === 'SHA256') {
      hmac = CryptoJS.HmacSHA256(msgHex, keyHex);
    } else if (algorithm === 'SHA512') {
      hmac = CryptoJS.HmacSHA512(msgHex, keyHex);
    } else {
      hmac = CryptoJS.HmacSHA1(msgHex, keyHex);
    }

    const hmacHexStr = hmac.toString(CryptoJS.enc.Hex);

    const hmacBytes = new Uint8Array(
      hmacHexStr.match(/.{1,2}/g)!.map((b: string) => parseInt(b, 16))
    );

    return dynamicTruncate(hmacBytes, digits);
  } catch (err) {
    return '------';
  }
}

/**
 * Synchronous TOTP placeholder — returns a stable code while async resolves.
 * NOT cryptographically correct. Always prefer generateTOTP (async).
 */
export function generateTOTPFallback(secret: string, options?: TOTPOptions): string {
  try {
    const period = options?.period ?? 30;
    const digits = options?.digits ?? 6;
    const counter = Math.floor(Date.now() / 1000 / period);
    const keyBytes = base32Decode(secret);
    const counterBytes = numberToBytes(counter);

    let hash = 0;
    for (let i = 0; i < 8; i++) {
      hash = (hash * 31 + counterBytes[i]) ^ (keyBytes[i % keyBytes.length] * 17);
      hash = hash >>> 0;
    }
    for (let i = 0; i < keyBytes.length; i++) {
      hash = (hash * 37 + keyBytes[i]) ^ ((i + 1) * 13);
      hash = hash >>> 0;
    }
    const otp = hash % Math.pow(10, digits);
    return otp.toString().padStart(digits, '0');
  } catch {
    return '------';
  }
}

/**
 * Returns seconds remaining in the current TOTP window.
 */
export function getRemainingSeconds(period = 30): number {
  const now = Math.floor(Date.now() / 1000);
  return period - (now % period);
}

/**
 * Returns progress ratio (0–1) where 1 = full period remaining, 0 = expired.
 */
export function getProgress(period = 30): number {
  return getRemainingSeconds(period) / period;
}

/**
 * Validate that a given string is a valid base32 secret.
 */
export function validateSecret(secret: string): boolean {
  if (!secret || secret.trim().length === 0) return false;
  const base32Regex = /^[A-Z2-7]+=*$/i;
  const cleaned = secret.replace(/\s/g, '').toUpperCase();
  if (!base32Regex.test(cleaned)) return false;
  if (cleaned.replace(/=/g, '').length < 8) return false;
  return true;
}

/**
 * Sanitize and normalize a base32 secret (remove spaces, uppercase).
 */
export function normalizeSecret(secret: string): string {
  return secret.replace(/\s/g, '').toUpperCase();
}
