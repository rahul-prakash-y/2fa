/**
 * Theme system for SecureAuth.
 * Provides colors, typography, and spacing constants for dark/light mode.
 */

export const Colors = {
  // Primary brand
  primary: '#6C63FF',
  primaryLight: '#8B85FF',
  primaryDark: '#4A44CC',

  // Accent
  accent: '#00D4AA',
  accentLight: '#33DDB8',
  warning: '#FFB84D',
  danger: '#FF5C5C',
  success: '#4CAF50',

  // Dark theme
  dark: {
    background: '#0D0D1A',
    surface: '#13132B',
    card: '#1A1A35',
    border: '#2A2A4A',
    text: '#FFFFFF',
    textSecondary: '#8888BB',
    textMuted: '#555577',
    input: '#1E1E3A',
  },

  // Light theme
  light: {
    background: '#F5F5FF',
    surface: '#FFFFFF',
    card: '#FFFFFF',
    border: '#E0E0F0',
    text: '#1A1A2E',
    textSecondary: '#666688',
    textMuted: '#999AAA',
    input: '#F0F0FA',
  },
};

export type ColorScheme = typeof Colors.dark;

export function getColors(isDark: boolean): ColorScheme {
  return isDark ? Colors.dark : Colors.light;
}

export const Typography = {
  h1: { fontSize: 28, fontWeight: '700' as const, letterSpacing: -0.5 },
  h2: { fontSize: 22, fontWeight: '700' as const, letterSpacing: -0.3 },
  h3: { fontSize: 18, fontWeight: '600' as const },
  body: { fontSize: 15, fontWeight: '400' as const },
  bodyBold: { fontSize: 15, fontWeight: '600' as const },
  caption: { fontSize: 12, fontWeight: '400' as const },
  otp: { fontSize: 36, fontWeight: '700' as const, letterSpacing: 8 },
  mono: { fontSize: 13, fontWeight: '500' as const, fontFamily: 'monospace' as const },
};

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

export const Radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  full: 9999,
};

export const Shadow = {
  card: {
    shadowColor: '#6C63FF',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 6,
  },
};

/** Issuer-to-color map for avatar backgrounds */
export const IssuerColors: Record<string, string> = {
  google: '#EA4335',
  github: '#24292E',
  microsoft: '#00A4EF',
  twitter: '#1DA1F2',
  facebook: '#1877F2',
  amazon: '#FF9900',
  discord: '#5865F2',
  dropbox: '#0061FF',
  instagram: '#E1306C',
  linkedin: '#0A66C2',
  slack: '#4A154B',
  twitch: '#9146FF',
  apple: '#555555',
  gitlab: '#FC6D26',
  bitbucket: '#0052CC',
  cloudflare: '#F38020',
  digitalocean: '#0080FF',
};

export function getIssuerColor(issuer: string): string {
  const key = issuer.toLowerCase().trim();
  for (const [k, v] of Object.entries(IssuerColors)) {
    if (key.includes(k)) return v;
  }
  // Deterministic color from issuer name
  let hash = 0;
  for (let i = 0; i < key.length; i++) {
    hash = key.charCodeAt(i) + ((hash << 5) - hash);
  }
  const colors = [
    '#6C63FF', '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4',
    '#FF8B94', '#A8E6CF', '#FFD93D', '#6BCB77', '#4D96FF',
  ];
  return colors[Math.abs(hash) % colors.length];
}
