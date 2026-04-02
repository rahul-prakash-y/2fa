/**
 * useTOTP hook – auto-refreshing OTP state with async HMAC-based TOTP.
 * Uses generateTOTP (async, RFC 6238) with a stable sync fallback.
 */
import { useState, useEffect, useCallback, useRef } from 'react';
import { OTPState } from '../types';
import { generateTOTP, generateTOTPFallback, getRemainingSeconds, getProgress } from '../utils/totp';
import { Algorithm } from '../types';

interface UseTOTPOptions {
  algorithm?: Algorithm;
  digits?: number;
  period?: number;
}

export function useTOTP(secret: string, options?: UseTOTPOptions): OTPState {
  const period = options?.period ?? 30;

  // Initialize with sync fallback so UI renders immediately
  const [state, setState] = useState<OTPState>({
    otp: generateTOTPFallback(secret, options),
    remainingSeconds: getRemainingSeconds(period),
    progress: getProgress(period),
  });

  const pendingRef = useRef(false);

  const refresh = useCallback(async () => {
    if (pendingRef.current) return;
    pendingRef.current = true;
    try {
      const otp = await generateTOTP(secret, options);
      setState({
        otp,
        remainingSeconds: getRemainingSeconds(period),
        progress: getProgress(period),
      });
    } catch {
      setState({
        otp: generateTOTPFallback(secret, options),
        remainingSeconds: getRemainingSeconds(period),
        progress: getProgress(period),
      });
    } finally {
      pendingRef.current = false;
    }
  }, [secret, period, options?.algorithm, options?.digits]);

  useEffect(() => {
    refresh();

    const interval = setInterval(() => {
      // Always update timer display
      setState((prev) => ({
        ...prev,
        remainingSeconds: getRemainingSeconds(period),
        progress: getProgress(period),
      }));
      // Refresh OTP only when window changes
      const now = Math.floor(Date.now() / 1000);
      if (now % period === 0 || now % period === period - 1) {
        refresh();
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [refresh, period]);

  return state;
}
