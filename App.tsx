/**
 * SecureAuth – Root Application Entry Point
 */
import 'react-native-gesture-handler';
import 'react-native-get-random-values';
import React from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { RootNavigator } from './src/navigation/RootNavigator';
import { useSettingsStore } from './src/store/settingsStore';
import { useColorScheme } from 'react-native';

export default function App() {
  const theme = useSettingsStore((s) => s.theme);
  const systemScheme = useColorScheme();
  const isDark =
    theme === 'dark' ? true : theme === 'light' ? false : systemScheme === 'dark';

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <StatusBar style={isDark ? 'light' : 'dark'} />
        <RootNavigator />
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
