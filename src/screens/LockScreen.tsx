/**
 * LockScreen – Biometric prompt with PIN numpad fallback.
 */
import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSettingsStore } from '../store/settingsStore';
import { useBiometrics } from '../hooks/useBiometrics';
import { RootStackParamList } from '../navigation/types';
import { Colors, Spacing, Radius, Typography } from '../theme';

type Nav = NativeStackNavigationProp<RootStackParamList, 'Lock'>;

const PIN_DOTS = 4;

export function LockScreen() {
  const navigation = useNavigation<Nav>();
  const biometricEnabled = useSettingsStore((s) => s.biometricEnabled);
  const pinEnabled = useSettingsStore((s) => s.pinEnabled);
  const unlock = useSettingsStore((s) => s.unlock);
  const verifyPin = useSettingsStore((s) => s.verifyPin);
  const { isAvailable, authenticate } = useBiometrics();
  const [pin, setPin] = useState('');
  const [mode, setMode] = useState<'bio' | 'pin'>('bio');
  const [error, setError] = useState('');

  const handleUnlock = () => {
    unlock();
    navigation.replace('Home');
  };

  const tryBiometric = async () => {
    if (!biometricEnabled || !isAvailable) {
      setMode('pin');
      return;
    }
    const success = await authenticate('Unlock SecureAuth');
    if (success) {
      handleUnlock();
    } else {
      if (pinEnabled) setMode('pin');
      else setError('Biometric authentication failed');
    }
  };

  useEffect(() => {
    if (biometricEnabled && isAvailable) {
      tryBiometric();
    } else {
      setMode('pin');
    }
  }, [isAvailable]);

  const handleDigit = async (digit: string) => {
    const newPin = pin + digit;
    setPin(newPin);
    setError('');

    if (newPin.length === PIN_DOTS) {
      const valid = await verifyPin(newPin);
      if (valid) {
        handleUnlock();
      } else {
        setError('Incorrect PIN. Try again.');
        setPin('');
      }
    }
  };

  const handleDelete = () => {
    setPin((p) => p.slice(0, -1));
    setError('');
  };

  const numpad = [
    ['1', '2', '3'],
    ['4', '5', '6'],
    ['7', '8', '9'],
    ['', '0', '⌫'],
  ];

  if (mode === 'bio' && biometricEnabled) {
    return (
      <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
        <StatusBar barStyle="light-content" />
        <Text style={styles.logo}>🔐</Text>
        <Text style={styles.title}>SecureAuth</Text>
        <Text style={styles.subtitle}>Authenticating…</Text>
        {pinEnabled && (
          <TouchableOpacity style={styles.altBtn} onPress={() => setMode('pin')}>
            <Text style={styles.altText}>Use PIN instead</Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity style={styles.retryBtn} onPress={tryBiometric}>
          <Text style={styles.retryText}>Try again</Text>
        </TouchableOpacity>
        {!!error && <Text style={styles.error}>{error}</Text>}
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <StatusBar barStyle="light-content" />
      <Text style={styles.logo}>🔐</Text>
      <Text style={styles.title}>Enter PIN</Text>

      {/* PIN dots */}
      <View style={styles.dotsRow}>
        {Array.from({ length: PIN_DOTS }).map((_, i) => (
          <View
            key={i}
            style={[
              styles.pinDot,
              i < pin.length ? styles.pinDotFilled : styles.pinDotEmpty,
            ]}
          />
        ))}
      </View>
      {!!error && <Text style={styles.error}>{error}</Text>}

      {/* Numpad */}
      <View style={styles.numpad}>
        {numpad.map((row, ri) => (
          <View key={ri} style={styles.numpadRow}>
            {row.map((digit, ci) => (
              <TouchableOpacity
                key={ci}
                style={[styles.numpadKey, !digit && styles.numpadKeyHidden]}
                onPress={() => {
                  if (!digit) return;
                  if (digit === '⌫') handleDelete();
                  else handleDigit(digit);
                }}
                disabled={!digit}
                activeOpacity={0.7}
              >
                <Text style={styles.numpadText}>{digit}</Text>
              </TouchableOpacity>
            ))}
          </View>
        ))}
      </View>

      {biometricEnabled && isAvailable && (
        <TouchableOpacity style={styles.altBtn} onPress={tryBiometric}>
          <Text style={styles.altText}>Use biometrics</Text>
        </TouchableOpacity>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.dark.background,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.lg,
  },
  logo: { fontSize: 56 },
  title: { ...Typography.h2, color: '#FFFFFF' },
  subtitle: { color: 'rgba(255,255,255,0.5)', fontSize: 15 },
  dotsRow: {
    flexDirection: 'row',
    gap: 16,
    marginVertical: Spacing.md,
  },
  pinDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
  },
  pinDotFilled: { backgroundColor: Colors.primary },
  pinDotEmpty: { backgroundColor: 'rgba(255,255,255,0.2)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.3)' },
  error: {
    color: Colors.danger,
    fontSize: 14,
    marginTop: -Spacing.sm,
  },
  numpad: { gap: Spacing.sm },
  numpadRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  numpadKey: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: Colors.dark.card,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.dark.border,
  },
  numpadKeyHidden: { backgroundColor: 'transparent', borderColor: 'transparent' },
  numpadText: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: '500',
  },
  altBtn: { padding: Spacing.md },
  altText: { color: Colors.primary, fontSize: 15, fontWeight: '600' },
  retryBtn: {
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.lg,
    backgroundColor: Colors.dark.card,
    borderRadius: Radius.full,
  },
  retryText: { color: '#FFFFFF', fontSize: 15 },
});
