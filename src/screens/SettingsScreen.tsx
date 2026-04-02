/**
 * SettingsScreen – App configuration: security, backup, theme.
 */
import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Switch,
  TouchableOpacity,
  Alert,
  ScrollView,
  TextInput,
  Modal,
  StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as DocumentPicker from 'expo-document-picker';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSettingsStore } from '../store/settingsStore';
import { useAccountStore } from '../store/accountStore';
import { useBiometrics } from '../hooks/useBiometrics';
import { useTheme } from '../hooks/useTheme';
import { useGoogleAuth } from '../hooks/useGoogleAuth';
import { exportBackup, importBackup } from '../services/backupService';
import { RootStackParamList } from '../navigation/types';
import { Colors, Spacing, Radius, Typography } from '../theme';

type Nav = NativeStackNavigationProp<RootStackParamList, 'Settings'>;

export function SettingsScreen() {
  const navigation = useNavigation<Nav>();
  const { colors, isDark } = useTheme();

  const handleGoBack = () => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    } else {
      (navigation as any).navigate('Home');
    }
  };
  const {
    theme, biometricEnabled, pinEnabled, autoLockTimeout, clipboardWarning,
    updateSettings, setPin: storeSetPin, biometricEnabled: bioEnabled,
  } = useSettingsStore();
  const accounts = useAccountStore((s) => s.accounts);
  const { isAvailable: bioAvailable } = useBiometrics();
  const { user, signIn, signOut, loading } = useGoogleAuth();

  const handleSignOut = async () => {
    await signOut();
    // Clear both in-memory and local account cache
    await useAccountStore.getState().clearAll();
    // Navigate to Login screen
    navigation.reset({ index: 0, routes: [{ name: 'Login' }] });
  };

  const [pinModalVisible, setPinModalVisible] = useState(false);
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [pinStep, setPinStep] = useState<'set' | 'confirm'>('set');
  const [exportPassphrase, setExportPassphrase] = useState('');
  const [exportModalVisible, setExportModalVisible] = useState(false);
  const [importPassphrase, setImportPassphrase] = useState('');
  const [importModalVisible, setImportModalVisible] = useState(false);

  const addFromForm = useAccountStore((s) => s.addAccountFromForm);

  const handleSetPin = async () => {
    if (pinStep === 'set') {
      if (newPin.length < 4) { Alert.alert('Error', 'PIN must be at least 4 digits'); return; }
      setPinStep('confirm');
    } else {
      if (newPin !== confirmPin) {
        Alert.alert('Error', 'PINs do not match. Try again.');
        setNewPin(''); setConfirmPin(''); setPinStep('set');
        return;
      }
      await storeSetPin(newPin);
      setPinModalVisible(false);
      setNewPin(''); setConfirmPin(''); setPinStep('set');
      Alert.alert('Success', 'PIN has been set.');
    }
  };

  const handleToggleBiometric = async (value: boolean) => {
    if (value && !bioAvailable) {
      Alert.alert('Not Available', 'Biometric authentication is not available on this device.');
      return;
    }
    await updateSettings({ biometricEnabled: value });
  };

  const handleExportBackup = async () => {
    if (!exportPassphrase.trim()) {
      Alert.alert('Error', 'Please enter a passphrase to encrypt your backup.');
      return;
    }
    try {
      await exportBackup(accounts, exportPassphrase);
      setExportModalVisible(false);
      setExportPassphrase('');
    } catch (e: any) {
      Alert.alert('Export Failed', e.message);
    }
  };

  const handleImportBackup = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: 'application/json',
        copyToCacheDirectory: true,
      });
      if (result.canceled || !result.assets?.[0]) return;

      setImportModalVisible(true);
    } catch (e: any) {
      Alert.alert('Error', e.message);
    }
  };

  const handleImportConfirm = async (fileUri: string) => {
    if (!importPassphrase.trim()) {
      Alert.alert('Error', 'Please enter the passphrase to decrypt the backup.');
      return;
    }
    try {
      const imported = await importBackup(fileUri, importPassphrase);
      let added = 0;
      for (const acc of imported) {
        try {
          await addFromForm({
            issuer: acc.issuer,
            account: acc.account,
            secret: acc.secret,
            algorithm: acc.algorithm,
            digits: acc.digits,
            period: acc.period,
          });
          added++;
        } catch {}
      }
      setImportModalVisible(false);
      setImportPassphrase('');
      Alert.alert('Import Complete', `${added} account(s) restored.`);
    } catch (e: any) {
      Alert.alert('Import Failed', e.message);
    }
  };

  const timeoutOptions = [
    { label: 'Immediately', value: 0 },
    { label: '30 seconds', value: 30 },
    { label: '1 minute', value: 60 },
    { label: '5 minutes', value: 300 },
    { label: 'Never', value: -1 },
  ];

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['top', 'bottom']}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />

      {/* Header */}
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <TouchableOpacity onPress={handleGoBack} style={styles.backBtn}>
          <Text style={{ color: Colors.primary, fontSize: 17 }}>‹ Back</Text>
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Settings</Text>
        <View style={{ width: 70 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>

        {/* SECURITY */}
        <SectionHeader title="Security" colors={colors} />
        <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <SettingRow
            label="Biometric Unlock"
            description={bioAvailable ? 'Use fingerprint or face to unlock' : 'Not available on this device'}
            colors={colors}
            right={
              <Switch
                value={biometricEnabled && bioAvailable}
                onValueChange={handleToggleBiometric}
                trackColor={{ true: Colors.primary }}
                disabled={!bioAvailable}
              />
            }
          />
          <SettingSeparator colors={colors} />
          <SettingRow
            label="PIN Lock"
            description={pinEnabled ? 'PIN is set' : 'Set a 4-digit PIN backup'}
            colors={colors}
            right={
              <TouchableOpacity
                style={[styles.badge, { backgroundColor: Colors.primary + '22' }]}
                onPress={() => { setPinModalVisible(true); setPinStep('set'); }}
              >
                <Text style={{ color: Colors.primary, fontWeight: '700', fontSize: 13 }}>
                  {pinEnabled ? 'Change' : 'Set PIN'}
                </Text>
              </TouchableOpacity>
            }
          />
          <SettingSeparator colors={colors} />
          <SettingRow
            label="Auto-Lock Timeout"
            description="Lock app after inactivity"
            colors={colors}
            right={null}
          />
          <View style={styles.timeoutRow}>
            {timeoutOptions.map((opt) => (
              <TouchableOpacity
                key={opt.value}
                style={[
                  styles.timeoutChip,
                  {
                    backgroundColor: autoLockTimeout === opt.value ? Colors.primary : colors.input,
                    borderColor: autoLockTimeout === opt.value ? Colors.primary : colors.border,
                  },
                ]}
                onPress={() => updateSettings({ autoLockTimeout: opt.value })}
              >
                <Text style={{ color: autoLockTimeout === opt.value ? '#fff' : colors.text, fontSize: 12, fontWeight: '600' }}>
                  {opt.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
          <SettingSeparator colors={colors} />
          <SettingRow
            label="Clipboard Warning"
            description="Warn before copying OTP"
            colors={colors}
            right={
              <Switch
                value={clipboardWarning}
                onValueChange={(v) => updateSettings({ clipboardWarning: v })}
                trackColor={{ true: Colors.primary }}
              />
            }
          />
        </View>

        {/* CLOUD SYNC */}
        <SectionHeader title="Cloud Sync" colors={colors} />
        <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <SettingRow
            label="Google Account"
            description={user ? user.email ?? 'Signed In' : 'Sign in to sync accounts across devices'}
            colors={colors}
            right={
              <TouchableOpacity
                style={[styles.badge, { backgroundColor: (user ? Colors.danger : Colors.primary) + '22' }]}
                onPress={user ? handleSignOut : signIn}
                disabled={loading}
              >
                <Text style={{ color: user ? Colors.danger : Colors.primary, fontWeight: '700', fontSize: 13 }}>
                  {loading ? 'Wait...' : user ? 'Sign Out' : 'Sign In'}
                </Text>
              </TouchableOpacity>
            }
          />
          {user && (
            <>
              <SettingSeparator colors={colors} />
              <SettingRow
                label="Auto-Sync"
                description="Securely syncing to Firestore"
                colors={colors}
                right={<Text style={{ fontSize: 13, color: Colors.success, fontWeight: '700' }}>Active</Text>}
              />
            </>
          )}
        </View>

        {/* APPEARANCE */}
        <SectionHeader title="Appearance" colors={colors} />
        <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <SettingRow label="Theme" description="Choose app color scheme" colors={colors} right={null} />
          <View style={styles.themeRow}>
            {(['light', 'dark', 'system'] as const).map((t) => (
              <TouchableOpacity
                key={t}
                style={[
                  styles.themeChip,
                  {
                    backgroundColor: theme === t ? Colors.primary : colors.input,
                    borderColor: theme === t ? Colors.primary : colors.border,
                  },
                ]}
                onPress={() => updateSettings({ theme: t })}
              >
                <Text style={{ color: theme === t ? '#fff' : colors.text, fontWeight: '600', fontSize: 13 }}>
                  {t === 'system' ? '🌗 System' : t === 'dark' ? '🌙 Dark' : '☀️ Light'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* BACKUP */}
        <SectionHeader title="Backup & Restore" colors={colors} />
        <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <SettingRow
            label="Export Backup"
            description={`Export ${accounts.length} account(s) encrypted`}
            colors={colors}
            right={
              <TouchableOpacity
                style={[styles.badge, { backgroundColor: Colors.accent + '22' }]}
                onPress={() => setExportModalVisible(true)}
              >
                <Text style={{ color: Colors.accent, fontWeight: '700', fontSize: 13 }}>Export</Text>
              </TouchableOpacity>
            }
          />
          <SettingSeparator colors={colors} />
          <SettingRow
            label="Import Backup"
            description="Restore from a backup file"
            colors={colors}
            right={
              <TouchableOpacity
                style={[styles.badge, { backgroundColor: Colors.accent + '22' }]}
                onPress={handleImportBackup}
              >
                <Text style={{ color: Colors.accent, fontWeight: '700', fontSize: 13 }}>Import</Text>
              </TouchableOpacity>
            }
          />
        </View>

        {/* ABOUT */}
        <SectionHeader title="About" colors={colors} />
        <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <SettingRow label="Version" description="SecureAuth 1.0.0" colors={colors} right={null} />
          <SettingSeparator colors={colors} />
          <SettingRow label="Standard" description="RFC 6238 TOTP / HMAC-SHA1" colors={colors} right={null} />
          <SettingSeparator colors={colors} />
          <SettingRow label="Storage" description="Encrypted (expo-secure-store)" colors={colors} right={null} />
        </View>
      </ScrollView>

      {/* PIN Modal */}
      <Modal visible={pinModalVisible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: colors.surface }]}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>
              {pinStep === 'set' ? 'Set PIN' : 'Confirm PIN'}
            </Text>
            <TextInput
              style={[styles.modalInput, { backgroundColor: colors.input, borderColor: colors.border, color: colors.text }]}
              value={pinStep === 'set' ? newPin : confirmPin}
              onChangeText={pinStep === 'set' ? setNewPin : setConfirmPin}
              keyboardType="number-pad"
              secureTextEntry
              maxLength={8}
              autoFocus
              placeholder="Enter PIN"
              placeholderTextColor={colors.textMuted}
            />
            <View style={styles.modalActions}>
              <TouchableOpacity onPress={() => { setPinModalVisible(false); setNewPin(''); setConfirmPin(''); setPinStep('set'); }}>
                <Text style={{ color: colors.textSecondary, fontWeight: '600' }}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={handleSetPin} style={styles.modalSaveBtn}>
                <Text style={{ color: '#fff', fontWeight: '700' }}>
                  {pinStep === 'set' ? 'Next' : 'Confirm'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Export Modal */}
      <Modal visible={exportModalVisible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: colors.surface }]}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>Encrypt Backup</Text>
            <Text style={[styles.modalDesc, { color: colors.textSecondary }]}>
              Create a passphrase to protect your backup file.
            </Text>
            <TextInput
              style={[styles.modalInput, { backgroundColor: colors.input, borderColor: colors.border, color: colors.text }]}
              value={exportPassphrase}
              onChangeText={setExportPassphrase}
              secureTextEntry
              placeholder="Passphrase"
              placeholderTextColor={colors.textMuted}
              autoFocus
            />
            <View style={styles.modalActions}>
              <TouchableOpacity onPress={() => { setExportModalVisible(false); setExportPassphrase(''); }}>
                <Text style={{ color: colors.textSecondary, fontWeight: '600' }}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={handleExportBackup} style={styles.modalSaveBtn}>
                <Text style={{ color: '#fff', fontWeight: '700' }}>Export</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

function SectionHeader({ title, colors }: { title: string; colors: any }) {
  return (
    <Text style={[styles.sectionHeader, { color: colors.textSecondary }]}>{title.toUpperCase()}</Text>
  );
}

function SettingRow({ label, description, right, colors }: any) {
  return (
    <View style={styles.settingRow}>
      <View style={{ flex: 1 }}>
        <Text style={[styles.settingLabel, { color: colors.text }]}>{label}</Text>
        {description && <Text style={[styles.settingDesc, { color: colors.textSecondary }]}>{description}</Text>}
      </View>
      {right}
    </View>
  );
}

function SettingSeparator({ colors }: { colors: any }) {
  return <View style={[styles.separator, { backgroundColor: colors.border }]} />;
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
  content: { padding: Spacing.md, gap: Spacing.sm, paddingBottom: 40 },
  sectionHeader: { fontSize: 12, fontWeight: '700', letterSpacing: 1, marginTop: Spacing.md, marginLeft: 4, marginBottom: 4 },
  section: { borderRadius: Radius.lg, borderWidth: 1, overflow: 'hidden' },
  settingRow: { flexDirection: 'row', alignItems: 'center', padding: Spacing.md, gap: Spacing.md },
  settingLabel: { ...Typography.bodyBold },
  settingDesc: { ...Typography.caption, marginTop: 2 },
  separator: { height: StyleSheet.hairlineWidth },
  badge: { paddingHorizontal: Spacing.sm, paddingVertical: 6, borderRadius: Radius.md },
  timeoutRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, paddingHorizontal: Spacing.md, paddingBottom: Spacing.sm },
  timeoutChip: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: Radius.full, borderWidth: 1 },
  themeRow: { flexDirection: 'row', gap: Spacing.sm, paddingHorizontal: Spacing.md, paddingBottom: Spacing.md },
  themeChip: { flex: 1, paddingVertical: 8, borderRadius: Radius.md, borderWidth: 1, alignItems: 'center' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center' },
  modalCard: { width: '85%', borderRadius: Radius.xl, padding: Spacing.lg, gap: Spacing.md },
  modalTitle: { ...Typography.h3 },
  modalDesc: { ...Typography.body, lineHeight: 20 },
  modalInput: { borderWidth: 1, borderRadius: Radius.md, paddingHorizontal: Spacing.md, height: 48, fontSize: 15 },
  modalActions: { flexDirection: 'row', gap: Spacing.sm, justifyContent: 'flex-end', alignItems: 'center' },
  modalSaveBtn: { backgroundColor: Colors.primary, borderRadius: Radius.md, paddingVertical: Spacing.sm, paddingHorizontal: Spacing.lg },
});
