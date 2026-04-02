/**
 * HomeScreen – Main screen showing all OTP cards.
 */
import React, { useState, useCallback } from 'react';
import {
  View,
  FlatList,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  StatusBar,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useAccountStore } from '../store/accountStore';
import { useSettingsStore } from '../store/settingsStore';
import { useTheme } from '../hooks/useTheme';
import { OTPCard } from '../components/OTPCard';
import { SearchBar } from '../components/SearchBar';
import { EmptyState } from '../components/EmptyState';
import { OTPSkeleton } from '../components/Skeleton';
import { Account } from '../types';
import { RootStackParamList } from '../navigation/types';
import { Spacing, Colors, Radius, Typography } from '../theme';

type Nav = NativeStackNavigationProp<RootStackParamList, 'Home'>;

export function HomeScreen() {
  const navigation = useNavigation<Nav>();
  const { colors, isDark } = useTheme();
  const accounts = useAccountStore((s) => s.accounts);
  const isLoading = useAccountStore((s) => s.isLoading);
  const removeAccount = useAccountStore((s) => s.removeAccount);
  const loadFromStorage = useAccountStore((s) => s.loadFromStorage);
  const lock = useSettingsStore((s) => s.lock);
  const biometricEnabled = useSettingsStore((s) => s.biometricEnabled);
  const pinEnabled = useSettingsStore((s) => s.pinEnabled);

  const [search, setSearch] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  // Refresh on focus
  useFocusEffect(
    useCallback(() => {
      loadFromStorage();
    }, [])
  );

  const filtered = accounts.filter((a) =>
    a.issuer.toLowerCase().includes(search.toLowerCase()) ||
    a.account.toLowerCase().includes(search.toLowerCase())
  );

  const handleRefresh = async () => {
    setRefreshing(true);
    // Sync from cloud, then reload local
    try {
      await useAccountStore.getState().syncFromCloud();
    } catch {}
    await loadFromStorage();
    setRefreshing(false);
  };

  const handleLongPress = (account: Account) => {
    Alert.alert(
      account.issuer,
      account.account,
      [
        {
          text: 'View Details',
          onPress: () => navigation.navigate('AccountDetail', { accountId: account.id }),
        },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            Alert.alert(
              'Delete Account?',
              `Remove ${account.issuer} from SecureAuth?`,
              [
                { text: 'Cancel', style: 'cancel' },
                {
                  text: 'Delete',
                  style: 'destructive',
                  onPress: () => removeAccount(account.id),
                },
              ]
            );
          },
        },
        { text: 'Cancel', style: 'cancel' },
      ]
    );
  };

  const handleLockPress = () => {
    if (biometricEnabled || pinEnabled) {
      lock();
      navigation.replace('Lock');
    } else {
      Alert.alert('Lock Disabled', 'Enable biometrics or PIN in Settings to lock the app.');
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['top']}>
      <StatusBar
        barStyle={isDark ? 'light-content' : 'dark-content'}
        backgroundColor={colors.background}
      />

      {/* Header */}
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <View>
          <Text style={[styles.headerTitle, { color: colors.text }]}>SecureAuth</Text>
          <Text style={[styles.headerSub, { color: colors.textSecondary }]}>
            {accounts.length} account{accounts.length !== 1 ? 's' : ''}
          </Text>
        </View>
        <View style={styles.headerActions}>
          <TouchableOpacity
            style={[styles.iconBtn, { backgroundColor: colors.surface }]}
            onPress={handleLockPress}
          >
            <Text style={styles.iconBtnText}>🔒</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.iconBtn, { backgroundColor: colors.surface }]}
            onPress={() => navigation.navigate('Settings')}
          >
            <Text style={styles.iconBtnText}>⚙️</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Search */}
      {accounts.length > 0 && (
        <SearchBar value={search} onChangeText={setSearch} />
      )}

      {/* OTP List */}
      {isLoading && accounts.length === 0 ? (
        <View style={{...styles.list, paddingLeft: 20, paddingRight: 20}}>
          <OTPSkeleton />
          <OTPSkeleton />
          <OTPSkeleton />
        </View>
      ) : accounts.length === 0 ? (
        <EmptyState />
      ) : filtered.length === 0 ? (
        <View style={styles.noResults}>
          <Text style={[styles.noResultsText, { color: colors.textMuted }]}>
            No accounts match "{search}"
          </Text>
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => item.id}
          renderItem={({ item, index }) => (
            <OTPCard account={item} index={index} onLongPress={handleLongPress} />
          )}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              tintColor={Colors.primary}
            />
          }
        />
      )}

      {/* FAB */}
      <TouchableOpacity
        style={styles.fab}
        onPress={() => navigation.navigate('AddAccount')}
        activeOpacity={0.85}
      >
        <Text style={styles.fabIcon}>+</Text>
      </TouchableOpacity>
    </SafeAreaView>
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
  headerTitle: { ...Typography.h2 },
  headerSub: { ...Typography.caption, marginTop: 2 },
  headerActions: { flexDirection: 'row', gap: Spacing.sm },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBtnText: { fontSize: 18 },
  list: { paddingTop: Spacing.sm, paddingBottom: 100 },
  noResults: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  noResultsText: { ...Typography.body },
  fab: {
    position: 'absolute',
    bottom: 32,
    right: 24,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.5,
    shadowRadius: 12,
    elevation: 8,
  },
  fabIcon: {
    color: '#FFFFFF',
    fontSize: 30,
    fontWeight: '300',
    lineHeight: 36,
  },
});
