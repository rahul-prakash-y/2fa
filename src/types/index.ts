/**
 * Core type definitions for SecureAuth
 */

export type Algorithm = 'SHA1' | 'SHA256' | 'SHA512';

export interface Account {
  id: string;
  issuer: string;
  account: string;
  secret: string; // base32-encoded secret (stored encrypted)
  algorithm: Algorithm;
  digits: number;
  period: number; // seconds (usually 30)
  color?: string; // custom accent color
  createdAt: number; // timestamp
}

export interface AccountFormData {
  issuer: string;
  account: string;
  secret: string;
  algorithm?: Algorithm;
  digits?: number;
  period?: number;
}

export interface BackupData {
  version: number;
  createdAt: number;
  accounts: Account[];
}

export interface OTPState {
  otp: string;
  remainingSeconds: number;
  progress: number; // 0–1, for countdown ring
}

export interface AppSettings {
  theme: 'light' | 'dark' | 'system';
  biometricEnabled: boolean;
  pinEnabled: boolean;
  pinHash: string | null;
  autoLockTimeout: number; // seconds, 0 = disabled
  isOnboarded: boolean;
  clipboardWarning: boolean;
}
