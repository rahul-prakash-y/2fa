/**
 * Secure Storage wrapper using expo-secure-store.
 * All TOTP secrets are stored encrypted. Never use AsyncStorage for secrets.
 */
import * as SecureStore from 'expo-secure-store';
import { Account } from '../types';

const ACCOUNTS_KEY = 'secureauth_accounts_v1';

/**
 * Save accounts array to encrypted SecureStore.
 * Secrets are included but never logged.
 */
export async function saveAccounts(accounts: Account[]): Promise<void> {
  try {
    // Remove any circular refs / non-serializable fields
    const sanitized = accounts.map(({ ...acc }) => acc);
    const json = JSON.stringify(sanitized);
    await SecureStore.setItemAsync(ACCOUNTS_KEY, json);
  } catch (e) {
    throw new Error('Failed to save accounts securely');
  }
}

/**
 * Load accounts from encrypted SecureStore.
 * Returns empty array if no data found.
 */
export async function loadAccounts(): Promise<Account[]> {
  try {
    const json = await SecureStore.getItemAsync(ACCOUNTS_KEY);
    if (!json) return [];
    const parsed = JSON.parse(json) as Account[];
    // Basic shape validation
    return parsed.filter(
      (a) => a.id && a.secret && a.issuer
    );
  } catch {
    return [];
  }
}

/**
 * Wipe all accounts from storage.
 */
export async function clearAccounts(): Promise<void> {
  try {
    await SecureStore.deleteItemAsync(ACCOUNTS_KEY);
  } catch {
    // Silently ignore if key doesn't exist
  }
}
