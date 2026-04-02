/**
 * AddAccountScreen – QR scan + manual entry tabs to add a new 2FA account.
 */
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
  Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { CameraView, useCameraPermissions, BarcodeScanningResult } from 'expo-camera';
import { useAccountStore } from '../store/accountStore';
import { useTheme } from '../hooks/useTheme';
import { validateSecret } from '../utils/totp';
import { RootStackParamList } from '../navigation/types';
import { Colors, Spacing, Radius, Typography } from '../theme';

type Nav = NativeStackNavigationProp<RootStackParamList, 'AddAccount'>;
type TabType = 'qr' | 'manual';

export function AddAccountScreen() {
  const navigation = useNavigation<Nav>();
  const { colors, isDark } = useTheme();
  const addFromURI = useAccountStore((s) => s.addAccountFromURI);
  const addFromForm = useAccountStore((s) => s.addAccountFromForm);

  const [tab, setTab] = useState<TabType>('qr');
  const [scanned, setScanned] = useState(false);
  const [permission, requestPermission] = useCameraPermissions();

  const handleSuccess = () => {
    // Navigate straight to Home and clear the stack so we don't
    // see the scanner again on back press.
    navigation.reset({ index: 0, routes: [{ name: 'Home' }] });
  };

  const handleGoBack = () => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    } else {
      navigation.replace('Home');
    }
  };

  // Entrance animation for the main content area
  const fadeAnim = React.useRef(new Animated.Value(0)).current;
  const slideAnim = React.useRef(new Animated.Value(20)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 400,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 400,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  // Manual entry form
  const [issuer, setIssuer] = useState('');
  const [account, setAccount] = useState('');
  const [secret, setSecret] = useState('');
  const [algorithm, setAlgorithm] = useState<'SHA1' | 'SHA256'>('SHA1');
  const [digits, setDigits] = useState('6');
  const [period, setPeriod] = useState('30');
  const [loading, setLoading] = useState(false);

  const handleBarcodeScanned = async (result: BarcodeScanningResult) => {
    if (scanned) return;
    setScanned(true);

    const uri = result.data;
    if (!uri.startsWith('otpauth://')) {
      Alert.alert(
        'Invalid QR Code',
        'This QR code is not a valid 2FA account. Please scan an authenticator QR code.',
        [{ text: 'Try Again', onPress: () => setScanned(false) }]
      );
      return;
    }

    try {
      await addFromURI(uri);
      handleSuccess();
    } catch (e: any) {
      Alert.alert('Error', e.message ?? 'Failed to add account', [
        { text: 'Try Again', onPress: () => setScanned(false) },
      ]);
    }
  };

  const handleManualAdd = async () => {
    if (!issuer.trim()) { Alert.alert('Error', 'Issuer name is required'); return; }
    if (!account.trim()) { Alert.alert('Error', 'Account name is required'); return; }
    if (!validateSecret(secret)) {
      Alert.alert('Error', 'Invalid secret. Must be a valid Base32 string.');
      return;
    }

    setLoading(true);
    try {
      await addFromForm({
        issuer: issuer.trim(),
        account: account.trim(),
        secret: secret.trim(),
        algorithm,
        digits: parseInt(digits, 10),
        period: parseInt(period, 10),
      });
      handleSuccess();
    } catch (e: any) {
      Alert.alert('Error', e.message ?? 'Failed to add account');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['top', 'bottom']}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />

      {/* Header */}
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <TouchableOpacity onPress={handleGoBack} style={styles.backBtn}>
          <Text style={{ color: Colors.primary, fontSize: 17 }}>‹ Back</Text>
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Add Account</Text>
        <View style={{ width: 70 }} />
      </View>

      <Animated.View style={{ flex: 1, opacity: fadeAnim, transform: [{ translateY: slideAnim }] }}>
        {/* Tabs */}
        <View style={[styles.tabs, { backgroundColor: colors.surface }]}>
          {(['qr', 'manual'] as TabType[]).map((t) => (
          <TouchableOpacity
            key={t}
            style={[styles.tab, tab === t && styles.tabActive]}
            onPress={() => setTab(t)}
          >
            <Text style={[styles.tabText, { color: tab === t ? Colors.primary : colors.textSecondary }]}>
              {t === 'qr' ? '📷 Scan QR' : '⌨️ Manual Entry'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {tab === 'qr' ? (
        <View style={styles.scannerContainer}>
          {!permission ? (
            <Text style={[styles.permText, { color: colors.textSecondary }]}>Requesting camera…</Text>
          ) : !permission.granted ? (
            <View style={styles.permContainer}>
              <Text style={[styles.permText, { color: colors.text }]}>
                Camera permission is required to scan QR codes.
              </Text>
              <TouchableOpacity style={styles.permBtn} onPress={requestPermission}>
                <Text style={styles.permBtnText}>Grant Permission</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <>
              <CameraView
                style={styles.camera}
                facing="back"
                barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
                onBarcodeScanned={scanned ? undefined : handleBarcodeScanned}
              />
              <View style={styles.overlay}>
                <View style={styles.scanFrame} />
                <Text style={styles.scanHint}>
                  {scanned ? 'Scanned' : 'Point at a QR code from any website or app'}
                </Text>
              </View>
              {scanned && (
                <TouchableOpacity
                  style={styles.rescanBtn}
                  onPress={() => setScanned(false)}
                >
                  <Text style={styles.rescanText}>Scan Again</Text>
                </TouchableOpacity>
              )}
            </>
          )}
        </View>
      ) : (
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={{ flex: 1 }}
        >
          <ScrollView contentContainerStyle={styles.form} keyboardShouldPersistTaps="handled">
            <Field label="Issuer (e.g., Google)" value={issuer} onChangeText={setIssuer} placeholder="Google" colors={colors} />
            <Field label="Account (email/username)" value={account} onChangeText={setAccount} placeholder="you@example.com" autoCapitalize="none" keyboardType="email-address" colors={colors} />
            <Field label="Secret Key (Base32)" value={secret} onChangeText={setSecret} placeholder="JBSWY3DPEHPK3PXP" autoCapitalize="characters" colors={colors} />

            {/* Algorithm */}
            <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Algorithm</Text>
            <View style={styles.segmented}>
              {(['SHA1', 'SHA256'] as const).map((alg) => (
                <TouchableOpacity
                  key={alg}
                  style={[
                    styles.segment,
                    { borderColor: colors.border, backgroundColor: algorithm === alg ? Colors.primary : colors.input },
                  ]}
                  onPress={() => setAlgorithm(alg)}
                >
                  <Text style={{ color: algorithm === alg ? '#fff' : colors.text, fontWeight: '600' }}>
                    {alg}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.row}>
              <View style={{ flex: 1 }}>
                <Field label="Digits" value={digits} onChangeText={setDigits} keyboardType="number-pad" maxLength={1} colors={colors} />
              </View>
              <View style={{ flex: 1 }}>
                <Field label="Period (sec)" value={period} onChangeText={setPeriod} keyboardType="number-pad" maxLength={3} colors={colors} />
              </View>
            </View>

            <TouchableOpacity
              style={[styles.addBtn, loading && styles.addBtnDisabled]}
              onPress={handleManualAdd}
              disabled={loading}
            >
              <Text style={styles.addBtnText}>{loading ? 'Adding…' : 'Add Account'}</Text>
            </TouchableOpacity>
          </ScrollView>
        </KeyboardAvoidingView>
      )}
      </Animated.View>
    </SafeAreaView>
  );
}

interface FieldProps {
  label: string;
  value: string;
  onChangeText: (t: string) => void;
  placeholder?: string;
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
  keyboardType?: 'default' | 'email-address' | 'number-pad';
  maxLength?: number;
  colors: any;
}

function Field({ label, value, onChangeText, placeholder, autoCapitalize, keyboardType, maxLength, colors }: FieldProps) {
  return (
    <View style={styles.fieldContainer}>
      <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>{label}</Text>
      <TextInput
        style={[styles.input, { backgroundColor: colors.input, borderColor: colors.border, color: colors.text }]}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.textMuted}
        autoCapitalize={autoCapitalize ?? 'sentences'}
        keyboardType={keyboardType ?? 'default'}
        maxLength={maxLength}
        autoCorrect={false}
      />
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
  tabs: {
    flexDirection: 'row',
    marginHorizontal: Spacing.md,
    marginTop: Spacing.md,
    borderRadius: Radius.lg,
    overflow: 'hidden',
  },
  tab: {
    flex: 1,
    paddingVertical: Spacing.sm,
    alignItems: 'center',
    borderRadius: Radius.lg,
  },
  tabActive: { borderBottomWidth: 2, borderBottomColor: Colors.primary },
  tabText: { fontWeight: '600', fontSize: 14 },
  scannerContainer: { flex: 1, marginTop: Spacing.md },
  camera: { flex: 1 },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 20,
  },
  scanFrame: {
    width: 240,
    height: 240,
    borderWidth: 3,
    borderColor: Colors.primary,
    borderRadius: Radius.lg,
    backgroundColor: 'transparent',
  },
  scanHint: {
    color: '#FFFFFF',
    backgroundColor: 'rgba(0,0,0,0.6)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: Radius.full,
    fontSize: 13,
    textAlign: 'center',
    maxWidth: 260,
  },
  rescanBtn: {
    position: 'absolute',
    bottom: 32,
    alignSelf: 'center',
    backgroundColor: Colors.primary,
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.full,
  },
  rescanText: { color: '#fff', fontWeight: '700' },
  permContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing.xl, gap: Spacing.lg },
  permText: { textAlign: 'center', fontSize: 15, lineHeight: 22 },
  permBtn: {
    backgroundColor: Colors.primary,
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.full,
  },
  permBtnText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  form: { padding: Spacing.md, gap: Spacing.sm },
  fieldContainer: { gap: 6 },
  fieldLabel: { fontSize: 13, fontWeight: '600', marginLeft: 4 },
  input: {
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    height: 48,
    fontSize: 15,
  },
  segmented: { flexDirection: 'row', gap: Spacing.sm, marginBottom: Spacing.sm },
  segment: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: Radius.md,
    borderWidth: 1,
    alignItems: 'center',
  },
  row: { flexDirection: 'row', gap: Spacing.sm },
  addBtn: {
    backgroundColor: Colors.primary,
    paddingVertical: Spacing.md,
    borderRadius: Radius.lg,
    alignItems: 'center',
    marginTop: Spacing.md,
  },
  addBtnDisabled: { opacity: 0.6 },
  addBtnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
});
