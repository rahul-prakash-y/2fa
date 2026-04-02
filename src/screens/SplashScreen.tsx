/**
 * SplashScreen – Animated logo reveal while app initializes.
 */
import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useAccountStore } from '../store/accountStore';
import { useSettingsStore } from '../store/settingsStore';
import { auth } from '../services/firebaseConfig';
import { RootStackParamList } from '../navigation/types';
import { Colors } from '../theme';

type Nav = NativeStackNavigationProp<RootStackParamList, 'Splash'>;

export function SplashScreen() {
  const navigation = useNavigation<Nav>();
  const loadAccounts = useAccountStore((s) => s.loadFromStorage);
  const loadSettings = useSettingsStore((s) => s.loadSettings);
  const biometricEnabled = useSettingsStore((s) => s.biometricEnabled);
  const pinEnabled = useSettingsStore((s) => s.pinEnabled);

  const logoScale = useRef(new Animated.Value(0.5)).current;
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const taglineOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Animate logo in
    Animated.parallel([
      Animated.spring(logoScale, {
        toValue: 1,
        tension: 60,
        friction: 8,
        useNativeDriver: true,
      }),
      Animated.timing(logoOpacity, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
    ]).start();

    // Animate tagline after logo
    setTimeout(() => {
      Animated.timing(taglineOpacity, {
        toValue: 1,
        duration: 400,
        useNativeDriver: true,
      }).start();
    }, 400);

    // Load data and navigate
    const init = async () => {
      await Promise.all([loadSettings(), loadAccounts()]);
      await new Promise((r) => setTimeout(r, 1200));

      // Check if user is signed in with Google
      const currentUser = auth.currentUser;
      if (!currentUser) {
        // Not signed in → go to Login screen
        navigation.replace('Login');
        return;
      }

      // User is signed in → check if lock is needed
      const needsLock = biometricEnabled || pinEnabled;
      if (needsLock) {
        navigation.replace('Lock');
      } else {
        navigation.replace('Home');
      }
    };

    init();
  }, []);

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <StatusBar barStyle="light-content" backgroundColor={Colors.dark.background} />
      <Animated.View
        style={[
          styles.logoContainer,
          { transform: [{ scale: logoScale }], opacity: logoOpacity },
        ]}
      >
        <Text style={styles.logo}>🔐</Text>
        <Text style={styles.appName}>SecureAuth</Text>
      </Animated.View>
      <Animated.Text style={[styles.tagline, { opacity: taglineOpacity }]}>
        Your keys. Your codes. Offline.
      </Animated.Text>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.dark.background,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 24,
  },
  logoContainer: {
    alignItems: 'center',
    gap: 16,
  },
  logo: {
    fontSize: 80,
  },
  appName: {
    fontSize: 36,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -1,
  },
  tagline: {
    fontSize: 15,
    color: 'rgba(255,255,255,0.5)',
    letterSpacing: 0.5,
    position: 'absolute',
    bottom: 60,
  },
});
