/**
 * AccountDetailScreen – Large OTP view with edit and delete options.
 */
import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  TextInput,
  Modal,
  StatusBar,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Clipboard from 'expo-clipboard';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useAccountStore } from '../store/accountStore';
import { useSettingsStore } from '../store/settingsStore';
import { useTheme } from '../hooks/useTheme';
import { useTOTP } from '../hooks/useTOTP';
import { CountdownRing } from '../components/CountdownRing';
import { AccountIcon } from '../components/AccountIcon';
import { RootStackParamList } from '../navigation/types';
import { Colors, Spacing, Radius, Typography } from '../theme';

type Nav = NativeStackNavigationProp<RootStackParamList, 'AccountDetail'>;
type Route = RouteProp<RootStackParamList, 'AccountDetail'>;

function formatOTP(otp: string): string {
  if (otp.length === 6) return `${otp.slice(0, 3)} ${otp.slice(3)}`;
  if (otp.length === 8) return `${otp.slice(0, 4)} ${otp.slice(4)}`;
  return otp;
}

export function AccountDetailScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<Route>();
  const { colors, isDark } = useTheme();
  const accounts = useAccountStore((s) => s.accounts);
  const removeAccount = useAccountStore((s) => s.removeAccount);
  const renameAccount = useAccountStore((s) => s.renameAccount);
  const clipboardWarning = useSettingsStore((s) => s.clipboardWarning);

  const handleGoBack = () => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    } else {
      navigation.navigate('Home');
    }
  };

  const account = accounts.find((a) => a.id === route.params.accountId);

  const [renameVisible, setRenameVisible] = useState(false);
  const [newName, setNewName] = useState(account?.issuer ?? '');
  const [copied, setCopied] = useState(false);

  const { otp, remainingSeconds, progress } = useTOTP(
    account?.secret ?? '',
    account ? { algorithm: account.algorithm, digits: account.digits, period: account.period } : undefined
  );

  if (!account) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['top', 'bottom']}>
        <Text style={{ color: colors.text }}>Account not found.</Text>
      </SafeAreaView>
    );
  }

  const handleCopy = async () => {
    const doCopy = async () => {
      await Clipboard.setStringAsync(otp);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    };
    if (clipboardWarning) {
      Alert.alert('Copy OTP?', 'The OTP will be copied to your clipboard. Clear it after use.', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Copy', onPress: doCopy },
      ]);
    } else {
      await doCopy();
    }
  };

  const handleDelete = () => {
    Alert.alert(
      'Delete Account?',
      `Remove "${account.issuer}" from SecureAuth? This cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            await removeAccount(account.id);
            handleGoBack();
          },
        },
      ]
    );
  };

  const handleRename = async () => {
    if (!newName.trim()) { Alert.alert('Error', 'Name cannot be empty'); return; }
    await renameAccount(account.id, newName.trim());
    setRenameVisible(false);
  };

  const isExpiringSoon = remainingSeconds <= 5;

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['top', 'bottom']}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />

      {/* Header */}
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <TouchableOpacity onPress={handleGoBack} style={styles.backBtn}>
          <Text style={{ color: Colors.primary, fontSize: 17 }}>‹ Back</Text>
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Account</Text>
        <View style={{ width: 70 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {/* Issuer Info */}
        <View style={styles.issuerSection}>
          <AccountIcon issuer={account.issuer} size={72} />
          <Text style={[styles.issuerName, { color: colors.text }]}>{account.issuer}</Text>
          <Text style={[styles.accountName, { color: colors.textSecondary }]}>{account.account}</Text>
        </View>

        {/* OTP Display */}
        <View style={[styles.otpCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.otpLabel, { color: colors.textSecondary }]}>Current Code</Text>
          <TouchableOpacity onPress={handleCopy} activeOpacity={0.75}>
            <Text style={[styles.otpCode, { color: isExpiringSoon ? Colors.danger : Colors.primary }]}>
              {formatOTP(otp)}
            </Text>
          </TouchableOpacity>
          {copied && <Text style={styles.copiedText}>✓ Copied to clipboard</Text>}

          <View style={styles.countdownRow}>
            <CountdownRing progress={progress} size={56} strokeWidth={4} />
            <View>
              <Text style={[styles.countdownLabel, { color: colors.textSecondary }]}>Expires in</Text>
              <Text style={[styles.countdownSec, { color: isExpiringSoon ? Colors.danger : colors.text }]}>
                {remainingSeconds}s
              </Text>
            </View>
          </View>

          <TouchableOpacity style={styles.copyBtn} onPress={handleCopy}>
            <Text style={styles.copyBtnText}>📋  Tap to Copy</Text>
          </TouchableOpacity>
        </View>

        {/* Account Info */}
        <View style={[styles.infoCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <InfoRow label="Algorithm" value={account.algorithm} colors={colors} />
          <InfoRow label="Digits" value={String(account.digits)} colors={colors} />
          <InfoRow label="Period" value={`${account.period}s`} colors={colors} />
          <InfoRow label="Added" value={new Date(account.createdAt).toLocaleDateString()} colors={colors} />
        </View>

        {/* Actions */}
        <View style={styles.actions}>
          <TouchableOpacity
            style={[styles.actionBtn, { backgroundColor: colors.card, borderColor: colors.border }]}
            onPress={() => { setNewName(account.issuer); setRenameVisible(true); }}
          >
            <Text style={styles.actionBtnText}>✏️  Rename</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.actionBtn, styles.deleteBtn]}
            onPress={handleDelete}
          >
            <Text style={[styles.actionBtnText, { color: '#fff' }]}>🗑  Delete</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Rename Modal */}
      <Modal visible={renameVisible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: colors.surface }]}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>Rename Account</Text>
            <TextInput
              style={[styles.modalInput, { backgroundColor: colors.input, borderColor: colors.border, color: colors.text }]}
              value={newName}
              onChangeText={setNewName}
              autoFocus
              placeholder="Issuer name"
              placeholderTextColor={colors.textMuted}
            />
            <View style={styles.modalActions}>
              <TouchableOpacity onPress={() => setRenameVisible(false)} style={styles.modalCancelBtn}>
                <Text style={{ color: colors.textSecondary, fontWeight: '600' }}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={handleRename} style={styles.modalSaveBtn}>
                <Text style={{ color: '#fff', fontWeight: '700' }}>Save</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

function InfoRow({ label, value, colors }: { label: string; value: string; colors: any }) {
  return (
    <View style={styles.infoRow}>
      <Text style={[styles.infoLabel, { color: colors.textSecondary }]}>{label}</Text>
      <Text style={[styles.infoValue, { color: colors.text }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerTitle: { ...Typography.h3 },
  backBtn: { width: 70 },
  content: { padding: Spacing.md, gap: Spacing.md, paddingBottom: 40 },
  issuerSection: { alignItems: 'center', gap: Spacing.sm, paddingVertical: Spacing.lg },
  issuerName: { ...Typography.h2 },
  accountName: { ...Typography.body },
  otpCard: {
    borderRadius: Radius.xl,
    borderWidth: 1,
    padding: Spacing.lg,
    alignItems: 'center',
    gap: Spacing.md,
  },
  otpLabel: { ...Typography.caption, textTransform: 'uppercase', letterSpacing: 1 },
  otpCode: {
    fontSize: 48,
    fontWeight: '800',
    letterSpacing: 8,
    fontVariant: ['tabular-nums'],
  },
  copiedText: { color: Colors.success, fontWeight: '600', fontSize: 13 },
  countdownRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  countdownLabel: { ...Typography.caption },
  countdownSec: { fontSize: 22, fontWeight: '700' },
  copyBtn: {
    backgroundColor: Colors.primary,
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.full,
  },
  copyBtnText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  infoCard: {
    borderRadius: Radius.lg,
    borderWidth: 1,
    overflow: 'hidden',
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: Spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(128,128,128,0.15)',
  },
  infoLabel: { ...Typography.body },
  infoValue: { ...Typography.bodyBold },
  actions: { flexDirection: 'row', gap: Spacing.md },
  actionBtn: {
    flex: 1,
    borderRadius: Radius.lg,
    borderWidth: 1,
    paddingVertical: Spacing.md,
    alignItems: 'center',
  },
  deleteBtn: { backgroundColor: Colors.danger, borderColor: Colors.danger },
  actionBtnText: { fontWeight: '700', fontSize: 15, color: Colors.primary },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalCard: {
    width: '85%',
    borderRadius: Radius.xl,
    padding: Spacing.lg,
    gap: Spacing.md,
  },
  modalTitle: { ...Typography.h3 },
  modalInput: {
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    height: 48,
    fontSize: 15,
  },
  modalActions: { flexDirection: 'row', gap: Spacing.sm, justifyContent: 'flex-end' },
  modalCancelBtn: { padding: Spacing.sm, paddingHorizontal: Spacing.md },
  modalSaveBtn: {
    backgroundColor: Colors.primary,
    borderRadius: Radius.md,
    padding: Spacing.sm,
    paddingHorizontal: Spacing.lg,
  },
});
