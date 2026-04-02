/**
 * useBiometrics hook – wraps expo-local-authentication.
 */
import { useState, useEffect } from 'react';
import * as LocalAuthentication from 'expo-local-authentication';

interface BiometricsState {
  isAvailable: boolean;
  biometricType: LocalAuthentication.AuthenticationType[] | null;
  authenticate: (promptMessage?: string) => Promise<boolean>;
}

export function useBiometrics(): BiometricsState {
  const [isAvailable, setIsAvailable] = useState(false);
  const [biometricType, setBiometricType] = useState<
    LocalAuthentication.AuthenticationType[] | null
  >(null);

  useEffect(() => {
    (async () => {
      const compatible = await LocalAuthentication.hasHardwareAsync();
      const enrolled = await LocalAuthentication.isEnrolledAsync();
      setIsAvailable(compatible && enrolled);

      if (compatible && enrolled) {
        const types = await LocalAuthentication.supportedAuthenticationTypesAsync();
        setBiometricType(types);
      }
    })();
  }, []);

  const authenticate = async (
    promptMessage = 'Unlock SecureAuth'
  ): Promise<boolean> => {
    if (!isAvailable) return false;
    try {
      const result = await LocalAuthentication.authenticateAsync({
        promptMessage,
        cancelLabel: 'Use PIN',
        fallbackLabel: 'Use PIN',
        disableDeviceFallback: false,
      });
      return result.success;
    } catch {
      return false;
    }
  };

  return { isAvailable, biometricType, authenticate };
}
