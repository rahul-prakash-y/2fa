/**
 * useTheme hook – resolves current color scheme based on settings.
 */
import { useColorScheme } from 'react-native';
import { useSettingsStore } from '../store/settingsStore';
import { getColors, ColorScheme, Colors } from '../theme';

export function useTheme(): {
  colors: ColorScheme;
  isDark: boolean;
  primary: string;
  accent: string;
} {
  const systemScheme = useColorScheme();
  const theme = useSettingsStore((s) => s.theme);

  const isDark =
    theme === 'dark' ? true : theme === 'light' ? false : systemScheme === 'dark';

  return {
    colors: getColors(isDark),
    isDark,
    primary: Colors.primary,
    accent: Colors.accent,
  };
}
