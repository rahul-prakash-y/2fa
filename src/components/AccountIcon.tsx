/**
 * AccountIcon – Issuer logo avatar with deterministic color fallback.
 */
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { getIssuerColor } from '../theme';
import { Radius } from '../theme';

interface Props {
  issuer: string;
  size?: number;
}

export function AccountIcon({ issuer, size = 44 }: Props) {
  const bgColor = getIssuerColor(issuer);
  const initial = issuer.trim().charAt(0).toUpperCase() || '?';
  const fontSize = size * 0.42;
  const borderRadius = size * 0.3;

  return (
    <View
      style={[
        styles.container,
        { width: size, height: size, borderRadius, backgroundColor: bgColor },
      ]}
    >
      <Text style={[styles.initial, { fontSize }]}>{initial}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 4,
  },
  initial: {
    color: '#FFFFFF',
    fontWeight: '700',
    letterSpacing: 0.5,
  },
});
