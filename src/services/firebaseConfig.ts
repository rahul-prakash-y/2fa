import { initializeApp, getApps, getApp } from 'firebase/app';
import { initializeAuth, getAuth, getReactNativePersistence, Auth } from 'firebase/auth';
import { getFirestore, Firestore } from 'firebase/firestore';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const firebaseConfig = {
  apiKey: "AIzaSyAtDBs-0TwmpOb4y0IPzcZS3IpnqLEsfso",
  authDomain: "auth-new-d6752.firebaseapp.com",
  projectId: "auth-new-d6752",
  storageBucket: "auth-new-d6752.firebasestorage.app",
  messagingSenderId: "175983488127",
  appId: "1:175983488127:web:f6eaf2188bb1533441234a",
};

// ✅ Initialize app only once
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

// ✅ Initialize auth only once — avoids "already initialized" error
let auth: Auth;
try {
  auth = initializeAuth(app, {
    persistence: getReactNativePersistence(AsyncStorage),
  });
} catch (e) {
  // Already initialized — just get the existing instance
  auth = getAuth(app);
}

export { auth };
export const db: Firestore = getFirestore(app);