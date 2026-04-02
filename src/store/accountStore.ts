/**
 * Zustand store for managing 2FA accounts.
 * Persists data via secure storage on every mutation.
 */
import { create } from 'zustand';
import { Account } from '../types';
import { loadAccounts, saveAccounts, clearAccounts } from '../storage/secureStorage';
import {
  accountFromURI,
  accountFromForm,
} from '../services/accountService';
import { CloudSync } from '../services/cloudSync';
import { AccountFormData } from '../types';

interface AccountState {
  accounts: Account[];
  isLoading: boolean;
  error: string | null;

  // Actions
  loadFromStorage: () => Promise<void>;
  addAccountFromURI: (uri: string) => Promise<void>;
  addAccountFromForm: (data: AccountFormData) => Promise<void>;
  removeAccount: (id: string) => Promise<void>;
  renameAccount: (id: string, newIssuer: string) => Promise<void>;
  reorderAccounts: (orderedIds: string[]) => Promise<void>;
  syncFromCloud: () => Promise<void>;
  clearAll: () => Promise<void>;
  clearError: () => void;
}

export const useAccountStore = create<AccountState>((set, get) => ({
  accounts: [],
  isLoading: false,
  error: null,

  loadFromStorage: async () => {
    set({ isLoading: true, error: null });
    try {
      const localAccounts = await loadAccounts();
      
      // If user is signed in, use Firestore as primary source
      const cloudAccounts = await CloudSync.fetchAccounts();
      
      // Merge all sources, deduplicating by id (cloud wins over local)
      const accountMap = new Map<string, Account>();
      
      // Add local accounts first
      for (const acc of localAccounts) {
        accountMap.set(acc.id, acc);
      }
      
      // Cloud accounts overwrite local (cloud is source of truth)
      for (const acc of cloudAccounts) {
        accountMap.set(acc.id, acc);
      }
      
      const merged = Array.from(accountMap.values());
      
      // Push any local-only accounts to cloud
      const cloudIds = new Set(cloudAccounts.map(a => a.id));
      const localOnly = localAccounts.filter(a => !cloudIds.has(a.id));
      if (localOnly.length > 0) {
        await CloudSync.pushAllAccounts(localOnly);
      }

      // Cache merged list locally
      await saveAccounts(merged);
      set({ accounts: merged, isLoading: false });
    } catch {
      // Fallback to local if cloud fails
      try {
        const localAccounts = await loadAccounts();
        set({ accounts: localAccounts, isLoading: false });
      } catch {
        set({ isLoading: false, error: 'Failed to load accounts' });
      }
    }
  },

  addAccountFromURI: async (uri: string) => {
    const existing = get().accounts;
    let newAccount: Account | undefined;
    try {
      newAccount = accountFromURI(uri);
      // Prevent duplicates
      if (existing.some(a => a.secret === newAccount!.secret)) {
        throw new Error('This account has already been added.');
      }
      
      // Optimistic local save
      const updated = [...existing, newAccount];
      await saveAccounts(updated);
      set({ accounts: updated, error: null });

      // Push to cloud — if this fails, we must rollback
      await CloudSync.pushAccount(newAccount);
    } catch (e: any) {
      // Rollback optimistic save if account was generated
      if (newAccount) {
        await saveAccounts(existing);
        set({ accounts: existing, error: e.message ?? 'Failed to add account' });
      } else {
        set({ error: e.message ?? 'Failed to add account' });
      }
      throw e;
    }
  },

  addAccountFromForm: async (data: AccountFormData) => {
    const existing = get().accounts;
    let newAccount: Account | undefined;
    try {
      newAccount = accountFromForm(data);
      // Optimistic local save
      const updated = [...existing, newAccount];
      await saveAccounts(updated);
      set({ accounts: updated, error: null });

      // Push to cloud — if this fails, we must rollback
      await CloudSync.pushAccount(newAccount);
    } catch (e: any) {
      // Rollback optimistic save
      if (newAccount) {
        await saveAccounts(existing);
        set({ accounts: existing, error: e.message ?? 'Failed to add account' });
      } else {
        set({ error: e.message ?? 'Failed to add account' });
      }
      throw e;
    }
  },

  removeAccount: async (id: string) => {
    const updated = get().accounts.filter((a) => a.id !== id);
    await saveAccounts(updated);
    await CloudSync.deleteAccount(id);
    set({ accounts: updated });
  },

  renameAccount: async (id: string, newIssuer: string) => {
    const updated = get().accounts.map((a) =>
      a.id === id ? { ...a, issuer: newIssuer.trim() } : a
    );
    await saveAccounts(updated);
    
    // push update to cloud if it exists
    const modifiedAccount = updated.find(a => a.id === id);
    if (modifiedAccount) await CloudSync.pushAccount(modifiedAccount);

    set({ accounts: updated });
  },

  reorderAccounts: async (orderedIds: string[]) => {
    const map = new Map(get().accounts.map((a) => [a.id, a]));
    const updated = orderedIds.map((id) => map.get(id)!).filter(Boolean);
    await saveAccounts(updated);
    set({ accounts: updated });
  },

  syncFromCloud: async () => {
    set({ isLoading: true });
    try {
      const cloudAccounts = await CloudSync.fetchAccounts();
      if (cloudAccounts.length === 0) {
         set({ isLoading: false });
         return;
      }
      
      // Merge cloud into local, deduplicating by id
      const accountMap = new Map<string, Account>();
      for (const a of get().accounts) {
        accountMap.set(a.id, a);
      }
      
      let updated = false;
      for (const ca of cloudAccounts) {
        if (!accountMap.has(ca.id)) {
          accountMap.set(ca.id, ca);
          updated = true;
        }
      }
      
      if (updated) {
        const merged = Array.from(accountMap.values());
        await saveAccounts(merged);
        set({ accounts: merged, error: null });
      }
      set({ isLoading: false });
    } catch {
      set({ isLoading: false, error: 'Failed to sync with cloud.' });
    }
  },

  clearAll: async () => {
    set({ accounts: [], isLoading: false, error: null });
    await clearAccounts();
  },

  clearError: () => set({ error: null }),
}));
