/**
 * OTPCard – Main card component showing issuer, account, OTP, and countdown.
 * Supports tap-to-copy with a clipboard warning.
 */
import React, { useRef, useEffect, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Animated,
  Platform,
} from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { Account } from '../types';
import { useTOTP } from '../hooks/useTOTP';
import { useTheme } from '../hooks/useTheme';
import { useSettingsStore } from '../store/settingsStore';
import { CountdownRing } from './CountdownRing';
import { AccountIcon } from './AccountIcon';
import { Spacing, Radius, Typography } from '../theme';

interface Props {
  account: Account;
  index?: number;
  onLongPress?: (account: Account) => void;
}

/** Format OTP with a space in the middle for readability: 123 456 */
function formatOTP(otp: string): string {
  if (otp.length === 6) return `${otp.slice(0, 3)} ${otp.slice(3)}`;
  if (otp.length === 8) return `${otp.slice(0, 4)} ${otp.slice(4)}`;
  return otp;
}

/** Mask account email: show first 2 chars + *** + domain */
function maskAccount(account: string): string {
  const atIdx = account.indexOf('@');
  if (atIdx > 2) {
    return account.slice(0, 2) + '***' + account.slice(atIdx);
  }
  if (account.length > 4) {
    return account.slice(0, 2) + '***' + account.slice(-2);
  }
  return account;
}

export function OTPCard({ account, index = 0, onLongPress }: Props) {
  const { colors, primary } = useTheme();
  const clipboardWarning = useSettingsStore((s) => s.clipboardWarning);
  const { otp, remainingSeconds, progress } = useTOTP(account.secret, {
    algorithm: account.algorithm,
    digits: account.digits,
    period: account.period,
  });

  // Animations
  const flashAnim = useRef(new Animated.Value(1)).current;
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const enterAnim = useRef(new Animated.Value(0)).current;
  const prevOTP = useRef(otp);

  const handlePressIn = () => {
    Animated.spring(scaleAnim, {
      toValue: 0.96,
      useNativeDriver: true,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      friction: 4,
      useNativeDriver: true,
    }).start();
  };

  useEffect(() => {
    // Entrance animation
    Animated.timing(enterAnim, {
      toValue: 1,
      duration: 500,
      delay: Math.min(index * 100, 1000), // Cap delay at 1s for long lists
      useNativeDriver: true,
    }).start();
  }, []);

  useEffect(() => {
    if (prevOTP.current !== otp && prevOTP.current !== '') {
      Animated.sequence([
        Animated.timing(flashAnim, {
          toValue: 0.3,
          duration: 150,
          useNativeDriver: true,
        }),
        Animated.timing(flashAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
      ]).start();
    }
    prevOTP.current = otp;
  }, [otp]);

  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    const doCopy = async () => {
      await Clipboard.setStringAsync(otp);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    };

    if (clipboardWarning) {
      Alert.alert(
        'Copy OTP?',
        'The OTP will be copied to your clipboard. Clear it after use.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Copy', onPress: doCopy },
        ]
      );
    } else {
      await doCopy();
    }
  };

  const isExpiringSoon = remainingSeconds <= 5;

  return (
    <Animated.View style={{ opacity: enterAnim, transform: [{ translateY: enterAnim.interpolate({ inputRange: [0, 1], outputRange: [20, 0] }) }] }}>
      <TouchableOpacity
        onPress={handleCopy}
        onLongPress={() => onLongPress?.(account)}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        activeOpacity={0.8}
      >
        <Animated.View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border, transform: [{ scale: scaleAnim }] }]}>
        <AccountIcon issuer={account.issuer} size={46} />

        <View style={styles.content}>
          <Text style={[styles.issuer, { color: colors.text }]} numberOfLines={1}>
            {account.issuer}
          </Text>
          <Text style={[styles.accountName, { color: colors.textSecondary }]} numberOfLines={1}>
            {maskAccount(account.account)}
          </Text>
          <Animated.Text
            style={[
              styles.otp,
              { color: isExpiringSoon ? '#FF5C5C' : primary, opacity: flashAnim },
            ]}
          >
            {formatOTP(otp)}
          </Animated.Text>
        </View>

        <View style={styles.rightSection}>
          <CountdownRing progress={progress} size={42} />
          <Text style={[styles.timer, { color: isExpiringSoon ? '#FF5C5C' : colors.textSecondary }]}>
            {remainingSeconds}s
          </Text>
          {copied && (
            <Text style={styles.copiedBadge}>✓ Copied</Text>
          )}
        </View>
      </Animated.View>
    </TouchableOpacity>
  </Animated.View>
);
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: Radius.lg,
    borderWidth: 1,
    padding: Spacing.md,
    marginHorizontal: Spacing.md,
    marginVertical: Spacing.xs + 2,
    gap: Spacing.md,
    shadowColor: '#6C63FF',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  content: {
    flex: 1,
    gap: 2,
  },
  issuer: {
    ...Typography.bodyBold,
  },
  accountName: {
    ...Typography.caption,
    marginBottom: 4,
  },
  otp: {
    fontSize: 26,
    fontWeight: '700',
    letterSpacing: 4,
    fontVariant: ['tabular-nums'],
  },
  rightSection: {
    alignItems: 'center',
    gap: 4,
    minWidth: 52,
  },
  timer: {
    ...Typography.caption,
    fontWeight: '600',
  },
  copiedBadge: {
    fontSize: 10,
    color: '#4CAF50',
    fontWeight: '700',
  },
});
