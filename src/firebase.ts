// Import the functions you need from the SDKs you need
import { initializeApp, getApps, getApp } from "firebase/app";
import { initializeFirestore, CACHE_SIZE_UNLIMITED } from "firebase/firestore";
import { getAuth } from "firebase/auth";
import { getAnalytics, isSupported } from "firebase/analytics";

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyCQifPw3JlGxsM3IySZb48G9R-d_3lqrIk",
  authDomain: "app-dn-beauty-studio.firebaseapp.com",
  projectId: "app-dn-beauty-studio",
  storageBucket: "app-dn-beauty-studio.firebasestorage.app",
  messagingSenderId: "805584912529",
  appId: "1:805584912529:web:522d8828b8aaf858a2bf30",
  measurementId: "G-FZKJY6K89E"
};

// Initialize Firebase with re-initialization check
const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

// Initialize Firestore with specific settings to avoid common sandbox assertion errors
export const db = initializeFirestore(app, {
  experimentalForceLongPolling: true,
});

export const auth = getAuth(app);

// Analytics only if supported
export const analytics = typeof window !== 'undefined' ? 
  isSupported().then(yes => yes ? getAnalytics(app) : null) : 
  null;
