/**
 * OTPAuth URI Parser
 * Parses QR-code URIs in the format:
 *   otpauth://totp/ISSUER:ACCOUNT?secret=SECRET&issuer=ISSUER&algorithm=SHA1&digits=6&period=30
 */
import { Account } from '../types';
import { normalizeSecret, validateSecret } from './totp';

export class OTPAuthError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'OTPAuthError';
  }
}

export interface ParsedOTPAuth {
  issuer: string;
  account: string;
  secret: string;
  algorithm: 'SHA1' | 'SHA256' | 'SHA512';
  digits: number;
  period: number;
}

/**
 * Parse an otpauth:// URI and return structured data.
 * Throws OTPAuthError on invalid input.
 */
export function parseOTPAuthURI(uri: string): ParsedOTPAuth {
  if (!uri || !uri.startsWith('otpauth://')) {
    throw new OTPAuthError('Invalid QR code: not an otpauth:// URI');
  }

  // Only support TOTP (not HOTP)
  if (!uri.startsWith('otpauth://totp/')) {
    throw new OTPAuthError('Only TOTP (time-based) accounts are supported');
  }

  let url: URL;
  try {
    url = new URL(uri);
  } catch {
    throw new OTPAuthError('Malformed otpauth URI');
  }

  // Path is: /ISSUER:ACCOUNT or /ACCOUNT
  const pathPart = decodeURIComponent(url.pathname.replace(/^\//, ''));
  const colonIndex = pathPart.indexOf(':');

  let issuerFromPath = '';
  let accountFromPath = '';

  if (colonIndex !== -1) {
    issuerFromPath = pathPart.substring(0, colonIndex).trim();
    accountFromPath = pathPart.substring(colonIndex + 1).trim();
  } else {
    accountFromPath = pathPart.trim();
  }

  // Query params
  const params = url.searchParams;
  const secretRaw = params.get('secret');
  const issuerFromParam = params.get('issuer') ?? '';
  const algorithmRaw = params.get('algorithm')?.toUpperCase() ?? 'SHA1';
  const digitsRaw = params.get('digits');
  const periodRaw = params.get('period');

  // Secret is required
  if (!secretRaw) {
    throw new OTPAuthError('Missing secret in QR code');
  }

  const secret = normalizeSecret(secretRaw);
  if (!validateSecret(secret)) {
    throw new OTPAuthError('Invalid secret: must be a valid base32 string');
  }

  // Issuer: prefer query param, fall back to path
  const issuer = (issuerFromParam || issuerFromPath || accountFromPath || 'Unknown').trim();
  const account = (accountFromPath || issuer).trim();

  // Algorithm
  const validAlgorithms = ['SHA1', 'SHA256', 'SHA512'] as const;
  const algorithm = validAlgorithms.includes(algorithmRaw as any)
    ? (algorithmRaw as 'SHA1' | 'SHA256' | 'SHA512')
    : 'SHA1';

  const digits = digitsRaw ? parseInt(digitsRaw, 10) : 6;
  const period = periodRaw ? parseInt(periodRaw, 10) : 30;

  if (isNaN(digits) || digits < 6 || digits > 8) {
    throw new OTPAuthError(`Invalid digits value: ${digitsRaw}`);
  }
  if (isNaN(period) || period < 10 || period > 300) {
    throw new OTPAuthError(`Invalid period value: ${periodRaw}`);
  }

  return { issuer, account, secret, algorithm, digits, period };
}

/**
 * Convert parsed OTPAuth data to an Account object (without ID — call site assigns).
 */
export function parsedToAccount(parsed: ParsedOTPAuth, id: string): Account {
  return {
    id,
    issuer: parsed.issuer,
    account: parsed.account,
    secret: parsed.secret,
    algorithm: parsed.algorithm,
    digits: parsed.digits,
    period: parsed.period,
    createdAt: Date.now(),
  };
}
