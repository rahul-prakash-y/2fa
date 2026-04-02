/**
 * LoginScreen – Google Sign-In gate before accessing the app.
 */
import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  StatusBar,
  Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useGoogleAuth } from '../hooks/useGoogleAuth';
import { RootStackParamList } from '../navigation/types';
import { Colors, Spacing, Radius, Typography } from '../theme';

type Nav = NativeStackNavigationProp<RootStackParamList, 'Login'>;

export function LoginScreen() {
  const navigation = useNavigation<Nav>();
  const { user, signIn, loading } = useGoogleAuth();

  // Navigate to Home as soon as user is signed in.
  // Cloud sync is handled automatically by useGoogleAuth's onAuthStateChanged
  // and HomeScreen's useFocusEffect — no need to block navigation here.
  React.useEffect(() => {
    if (user) {
      navigation.replace('Home');
    }
  }, [user]);

  const handleSignIn = async () => {
    await signIn();
  };

  // Entrance animations
  const fadeBrand = React.useRef(new Animated.Value(0)).current;
  const slideBrand = React.useRef(new Animated.Value(30)).current;
  const fadeButton = React.useRef(new Animated.Value(0)).current;
  const slideButton = React.useRef(new Animated.Value(30)).current;

  React.useEffect(() => {
    Animated.stagger(150, [
      Animated.parallel([
        Animated.timing(fadeBrand, { toValue: 1, duration: 600, useNativeDriver: true }),
        Animated.timing(slideBrand, { toValue: 0, duration: 600, useNativeDriver: true }),
      ]),
      Animated.parallel([
        Animated.timing(fadeButton, { toValue: 1, duration: 600, useNativeDriver: true }),
        Animated.timing(slideButton, { toValue: 0, duration: 600, useNativeDriver: true }),
      ]),
    ]).start();
  }, [fadeBrand, slideBrand, fadeButton, slideButton]);

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <StatusBar barStyle="light-content" backgroundColor={Colors.dark.background} />

      {/* Branding */}
      <Animated.View style={[styles.brandingContainer, { opacity: fadeBrand, transform: [{ translateY: slideBrand }] }]}>
        <Text style={styles.logo}>🔐</Text>
        <Text style={styles.appName}>SecureAuth</Text>
        <Text style={styles.tagline}>
          Your 2FA codes, synced securely{'\n'}across all your devices.
        </Text>
      </Animated.View>

      {/* Sign-In Section */}
      <Animated.View style={[styles.bottomSection, { opacity: fadeButton, transform: [{ translateY: slideButton }] }]}>
        <TouchableOpacity
          style={styles.googleButton}
          onPress={handleSignIn}
          disabled={loading}
          activeOpacity={0.85}
        >
          {loading ? (
            <ActivityIndicator color="#fff" size="small" />
          ) : (
            <>
              <Text style={styles.googleIcon}>G</Text>
              <Text style={styles.googleButtonText}>Sign in with Google</Text>
            </>
          )}
        </TouchableOpacity>

        <Text style={styles.disclaimer}>
          Sign in to securely store and sync{'\n'}your 2FA codes with your Google account.
        </Text>
      </Animated.View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.dark.background,
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 60,
  },
  brandingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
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
    fontSize: 16,
    color: 'rgba(255,255,255,0.5)',
    textAlign: 'center',
    lineHeight: 24,
    marginTop: 8,
  },
  bottomSection: {
    width: '100%',
    alignItems: 'center',
    paddingHorizontal: Spacing.xl,
    gap: Spacing.lg,
  },
  googleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primary,
    paddingVertical: 16,
    paddingHorizontal: 32,
    borderRadius: Radius.full,
    width: '100%',
    gap: 12,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 8,
  },
  googleIcon: {
    fontSize: 20,
    fontWeight: '800',
    color: '#FFFFFF',
    width: 28,
    height: 28,
    textAlign: 'center',
    lineHeight: 28,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 14,
    overflow: 'hidden',
  },
  googleButtonText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  disclaimer: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.3)',
    textAlign: 'center',
    lineHeight: 20,
  },
});
