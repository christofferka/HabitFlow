// Firebase setup: Auth (with AsyncStorage persistence on native) + Firestore.
//
// IMPORTANT: Replace the placeholder values in firebaseConfig with the ones
// from your own Firebase project (Project settings → Your apps → Web app).
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth, initializeAuth, type Auth } from 'firebase/auth';
// `getReactNativePersistence` is only exported by the React Native build of
// firebase/auth (resolved by Metro). TypeScript resolves the default build
// so we silence the missing-export warning and type the function ourselves.
// @ts-ignore  react-native export condition
import { getReactNativePersistence } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyBzfUF9E9z9VxC2iTStpTjDAFsIpIsbXiY",
  authDomain: "habitflow-exam.firebaseapp.com",
  projectId: "habitflow-exam",
  storageBucket: "habitflow-exam.firebasestorage.app",
  messagingSenderId: "334310197093",
  appId: "1:334310197093:web:64fc44c71a74608ce7438c"
};

// Avoid re-initializing on fast-refresh.
const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

// On native we must call initializeAuth so we can plug AsyncStorage in as
// persistence (keeps the user logged in across app restarts). On web the
// default getAuth already persists to localStorage.
let auth: Auth;
if (Platform.OS === 'web') {
  auth = getAuth(app);
} else {
  try {
    auth = initializeAuth(app, {
      persistence: getReactNativePersistence(AsyncStorage),
    });
  } catch {
    // Already initialized (e.g. after a fast-refresh).
    auth = getAuth(app);
  }
}

export { auth };
export const db = getFirestore(app);
