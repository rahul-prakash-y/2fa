/**
 * EmptyState – shown when no accounts are added yet.
 */
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '../hooks/useTheme';
import { Typography, Spacing } from '../theme';

interface Props {
  onAddPress?: () => void;
}

export function EmptyState() {
  const { colors } = useTheme();
  return (
    <View style={styles.container}>
      <Text style={styles.emoji}>🔐</Text>
      <Text style={[styles.title, { color: colors.text }]}>No accounts yet</Text>
      <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
        Tap the + button below to add your first 2FA account by scanning a QR code or entering a key manually.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.xxl,
  },
  emoji: {
    fontSize: 72,
    marginBottom: Spacing.lg,
  },
  title: {
    ...Typography.h2,
    textAlign: 'center',
    marginBottom: Spacing.sm,
  },
  subtitle: {
    ...Typography.body,
    textAlign: 'center',
    lineHeight: 22,
  },
});
