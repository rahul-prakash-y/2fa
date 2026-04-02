import { useState, useEffect } from 'react';
import {
  GoogleSignin,
  statusCodes,
} from '@react-native-google-signin/google-signin';
import {
  GoogleAuthProvider,
  signInWithCredential,
  signOut as fbSignOut,
  onAuthStateChanged,
  User
} from 'firebase/auth';
import { auth } from '../services/firebaseConfig';
import { useAccountStore } from '../store/accountStore';

// ✅ Configure once with only the webClientId
GoogleSignin.configure({
  webClientId: "175983488127-qulvc29agjb3qh3vfeohdnutk1pu0bbt.apps.googleusercontent.com",
});

export function useGoogleAuth() {
  const [user, setUser] = useState<User | null>(auth.currentUser);
  const [loading, setLoading] = useState(false);
  const syncFromCloud = useAccountStore(s => s.syncFromCloud);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        await syncFromCloud();
      } else {
        // Clear all accounts (in-memory + local) when signed out
        await useAccountStore.getState().clearAll();
      }
    });
    return () => unsubscribe();
  }, [syncFromCloud]);

  const signIn = async () => {
    setLoading(true);
    try {
      await GoogleSignin.hasPlayServices();
      const userInfo = await GoogleSignin.signIn();

      // ✅ Get id_token and pass to Firebase
      const tokens = await GoogleSignin.getTokens();
      const credential = GoogleAuthProvider.credential(tokens.idToken);
      await signInWithCredential(auth, credential);

    } catch (error: any) {
      if (error.code === statusCodes.SIGN_IN_CANCELLED) {
        console.log('User cancelled sign in');
      } else if (error.code === statusCodes.IN_PROGRESS) {
        console.log('Sign in already in progress');
      } else if (error.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
        console.log('Play services not available');
      } else {
        console.error('Google Sign-In Error:', error);
      }
    } finally {
      setLoading(false);
    }
  };

  const signOut = async () => {
    setLoading(true);
    try {
      await GoogleSignin.signOut();
      await fbSignOut(auth);
    } catch (error) {
      console.error('Sign out error:', error);
    } finally {
      setLoading(false);
    }
  };

  return { user, signIn, signOut, loading };
}