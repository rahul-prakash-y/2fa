# SecureAuth – 2FA Authenticator App

A **production-ready** Two-Factor Authentication (TOTP) app built with **React Native (Expo)** and **TypeScript**. Generates secure time-based one-time passwords (RFC 6238) fully offline, with biometric lock, encrypted storage, and backup/restore support.

---

## ✨ Features

| Feature | Description |
|---|---|
| **TOTP Generator** | RFC 6238, SHA1/SHA256, 6/8 digits, 30/60s period |
| **QR Scanner** | Scans `otpauth://totp/…` codes from any service |
| **Manual Entry** | Fallback form for issuer, account, secret |
| **Multi-Account** | Unlimited accounts with search/filter |
| **Biometric Lock** | Fingerprint / Face ID via `expo-local-authentication` |
| **PIN Lock** | 4+ digit PIN with SHA-256 hash verification |
| **Auto-Lock** | Configurable inactivity timeout |
| **Encrypted Storage** | `expo-secure-store` only — secrets never in AsyncStorage |
| **Backup/Restore** | Passphrase-encrypted JSON export/import |
| **Dark Mode** | Full dark/light/system theme support |
| **Countdown Ring** | Animated SVG progress ring turns red when expiring |
| **Copy Warning** | Clipboard alert before copying OTPs |

---

## 🏗️ Architecture

```
/src
  /components       # OTPCard, CountdownRing, AccountIcon, SearchBar, EmptyState
  /hooks            # useTOTP, useBiometrics, useTheme
  /navigation       # RootNavigator, types
  /screens          # Splash, Onboarding, Lock, Home, AddAccount, AccountDetail, Settings
  /services         # accountService, backupService
  /storage          # secureStorage (expo-secure-store wrapper)
  /store            # accountStore (Zustand), settingsStore (Zustand)
  /theme            # Colors, Typography, Spacing, Radius, IssuerColors
  /types            # Account, AppSettings, OTPState, etc.
  /utils            # totp.ts (RFC 6238), otpauth.ts (URI parser)
    /__tests__      # Unit tests for totp.ts and otpauth.ts
```

---

## 🚀 Getting Started

### Prerequisites

- Node.js 18+
- Expo Go app on your phone ([iOS](https://apps.apple.com/app/expo-go/id982107779) / [Android](https://play.google.com/store/apps/details?id=host.exp.exponent))
- Or an iOS Simulator / Android Emulator

### Installation

```bash
# Clone / enter the project
cd 2fa

# Install dependencies (already done if you cloned fresh)
npm install

# Start the Expo dev server
npx expo start
```

Scan the QR code in your terminal with **Expo Go** on your device.

---

## 🧪 Running Tests

```bash
# Install Jest if not already present
npm install --save-dev jest ts-jest @types/jest jest-expo

# Run unit tests
npx jest --testPathPattern="src/utils/__tests__"
```

Test files are in `src/utils/__tests__/`:
- `totp.test.ts` — validates TOTP generation, `validateSecret`, `getRemainingSeconds`, `getProgress`
- `otpauth.test.ts` — validates URI parsing, error handling, optional parameters

---

## 🔐 Security Architecture

| Concern | Solution |
|---|---|
| Secret storage | `expo-secure-store` (OS-level keychain) |
| Backup encryption | Passphrase → SHA-256 key → XOR cipher → Base64 |
| PIN verification | PIN → SHA-256 hash (never stored in plaintext) |
| Clipboard | Optional warning before any OTP copy |
| Log safety | Secrets never appear in console logs or error messages |
| TOTP standard | RFC 6238 via `otplib`, HMAC-SHA1/SHA256 |

---

## 📱 Screens

| Screen | Description |
|---|---|
| Splash | Animated logo, loads data, routes to Onboarding/Lock/Home |
| Onboarding | 3-slide intro (first launch only) |
| Lock | Biometric prompt + PIN numpad fallback |
| Home | OTP card list, search, FAB, lock & settings buttons |
| Add Account | QR scanner tab + manual entry tab |
| Account Detail | Large OTP display, rename, delete, account info |
| Settings | Biometric, PIN, auto-lock, theme, backup/restore |

---

## 📦 Dependencies

| Package | Purpose |
|---|---|
| `otplib` | RFC 6238 TOTP generation |
| `expo-secure-store` | Encrypted secret storage |
| `expo-local-authentication` | Biometric (fingerprint/face) auth |
| `expo-camera` | QR code scanning |
| `expo-crypto` | SHA-256 for PIN and backup key derivation |
| `expo-file-system` | Backup file write/read |
| `expo-sharing` | Share backup file |
| `expo-document-picker` | Import backup file |
| `expo-clipboard` | OTP copy with warning |
| `zustand` | Lightweight state management |
| `@react-navigation/native-stack` | Screen navigation |
| `react-native-svg` | Countdown ring rendering |
| `@react-native-async-storage/async-storage` | Non-sensitive settings persistence |

---

## 🧩 Adding a Test QR Code

Use [https://stefansundin.github.io/2fa-qr/](https://stefansundin.github.io/2fa-qr/) to generate a test QR code, then scan it with SecureAuth. Compare the generated OTP with Google Authenticator for the same secret to verify accuracy.

---

## 📄 License

MIT
