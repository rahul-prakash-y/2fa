/**
 * Account Service – CRUD operations for 2FA accounts.
 * All persistence goes through secureStorage.
 */
import 'react-native-get-random-values'; // polyfill for crypto.getRandomValues
import { Account, AccountFormData } from '../types';
import { parseOTPAuthURI, parsedToAccount } from '../utils/otpauth';
import { validateSecret, normalizeSecret } from '../utils/totp';
import { loadAccounts, saveAccounts } from '../storage/secureStorage';

/** Generate a unique ID without depending on native crypto */
function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;
}

/**
 * Parse an otpauth:// URI and create a new Account.
 * Throws on invalid URI.
 */
export function accountFromURI(uri: string): Account {
  const parsed = parseOTPAuthURI(uri);
  return parsedToAccount(parsed, generateId());
}

/**
 * Create an account from manually entered form data.
 * Throws on invalid secret.
 */
export function accountFromForm(data: AccountFormData): Account {
  const secret = normalizeSecret(data.secret);
  if (!validateSecret(secret)) {
    throw new Error('Invalid secret: must be a valid base32 string');
  }
  if (!data.issuer?.trim()) {
    throw new Error('Issuer name is required');
  }
  if (!data.account?.trim()) {
    throw new Error('Account name is required');
  }

  return {
    id: generateId(),
    issuer: data.issuer.trim(),
    account: data.account.trim(),
    secret,
    algorithm: data.algorithm ?? 'SHA1',
    digits: data.digits ?? 6,
    period: data.period ?? 30,
    createdAt: Date.now(),
  };
}

/** Load all accounts from encrypted storage */
export async function getAccounts(): Promise<Account[]> {
  return loadAccounts();
}

/** Add a new account, persist to storage */
export async function addAccount(
  uriOrForm: string | AccountFormData,
  currentAccounts: Account[]
): Promise<Account[]> {
  const account =
    typeof uriOrForm === 'string'
      ? accountFromURI(uriOrForm)
      : accountFromForm(uriOrForm);

  const updated = [...currentAccounts, account];
  await saveAccounts(updated);
  return updated;
}

/** Delete an account by ID */
export async function deleteAccount(
  id: string,
  currentAccounts: Account[]
): Promise<Account[]> {
  const updated = currentAccounts.filter((a) => a.id !== id);
  await saveAccounts(updated);
  return updated;
}

/** Rename an account's issuer label */
export async function renameAccount(
  id: string,
  newIssuer: string,
  currentAccounts: Account[]
): Promise<Account[]> {
  const updated = currentAccounts.map((a) =>
    a.id === id ? { ...a, issuer: newIssuer.trim() } : a
  );
  await saveAccounts(updated);
  return updated;
}

/** Reorder accounts given a new ordered list of IDs */
export async function reorderAccounts(
  orderedIds: string[],
  currentAccounts: Account[]
): Promise<Account[]> {
  const map = new Map(currentAccounts.map((a) => [a.id, a]));
  const updated = orderedIds.map((id) => map.get(id)!).filter(Boolean);
  await saveAccounts(updated);
  return updated;
}
