/**
 * Zustand store for app settings.
 * Non-sensitive settings persisted via AsyncStorage.
 */
import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Crypto from 'expo-crypto';
import { AppSettings } from '../types';

const SETTINGS_KEY = 'secureauth_settings_v1';

const defaultSettings: AppSettings = {
  theme: 'system',
  biometricEnabled: false,
  pinEnabled: false,
  pinHash: null,
  autoLockTimeout: 60, // 1 minute
  isOnboarded: false,
  clipboardWarning: true,
};

interface SettingsState extends AppSettings {
  isLocked: boolean;
  loadSettings: () => Promise<void>;
  updateSettings: (partial: Partial<AppSettings>) => Promise<void>;
  setPin: (pin: string) => Promise<void>;
  verifyPin: (pin: string) => Promise<boolean>;
  lock: () => void;
  unlock: () => void;
  completeOnboarding: () => Promise<void>;
}

export const useSettingsStore = create<SettingsState>((set, get) => ({
  ...defaultSettings,
  isLocked: false,

  loadSettings: async () => {
    try {
      const json = await AsyncStorage.getItem(SETTINGS_KEY);
      if (json) {
        const saved = JSON.parse(json) as Partial<AppSettings>;
        set({ ...defaultSettings, ...saved });
      }
    } catch {
      // Use defaults on error
    }
  },

  updateSettings: async (partial: Partial<AppSettings>) => {
    const current = get();
    const updated = { ...current, ...partial };
    set(updated);
    try {
      // Only save non-sensitive fields
      const { isLocked, loadSettings, updateSettings, setPin, verifyPin,
        lock, unlock, completeOnboarding, ...safe } = updated as any;
      await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(safe));
    } catch {
      // Silently fail
    }
  },

  setPin: async (pin: string) => {
    const hash = await Crypto.digestStringAsync(
      Crypto.CryptoDigestAlgorithm.SHA256,
      pin
    );
    await get().updateSettings({ pinEnabled: true, pinHash: hash });
  },

  verifyPin: async (pin: string) => {
    const { pinHash } = get();
    if (!pinHash) return false;
    const hash = await Crypto.digestStringAsync(
      Crypto.CryptoDigestAlgorithm.SHA256,
      pin
    );
    return hash === pinHash;
  },

  lock: () => set({ isLocked: true }),
  unlock: () => set({ isLocked: false }),

  completeOnboarding: async () => {
    await get().updateSettings({ isOnboarded: true });
  },
}));
