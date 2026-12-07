import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
import {
  initializeFirestore,
  memoryLocalCache,
  persistentLocalCache,
  persistentMultipleTabManager,
} from "firebase/firestore";

// Firebase web config is not secret: access is enforced by firestore.rules.
const firebaseConfig = {
  apiKey: "AIzaSyBaAkYu4-oDqhU2nmvDcnucL8GGva7f9UM",
  authDomain: "my-banking-1503.firebaseapp.com",
  projectId: "my-banking-1503",
  storageBucket: "my-banking-1503.firebasestorage.app",
  messagingSenderId: "653080120001",
  appId: "1:653080120001:web:7ea2a4b97881e11531a240",
};

export const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
export const auth = getAuth(app);

// In the browser, keep a copy of the data in IndexedDB so the app works
// offline; writes made offline are synced when the connection returns.
export const db = initializeFirestore(app, {
  localCache:
    typeof window === "undefined"
      ? memoryLocalCache()
      : persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
});

export const googleProvider = new GoogleAuthProvider();
