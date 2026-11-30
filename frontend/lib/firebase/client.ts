import { initializeApp, getApps, FirebaseApp } from "firebase/app";
import { getDatabase, Database } from "firebase/database";
import {
  getAuth,
  signInAnonymously,
  Auth,
  onAuthStateChanged,
} from "firebase/auth";

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  databaseURL: process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

let app: FirebaseApp | undefined;
let database: Database | undefined;
let auth: Auth | undefined;
let authInitialized = false;
let authPromise: Promise<void> | null = null;

/**
 * Menginisialisasi Firebase App
 * Hanya akan membuat instance baru jika belum ada
 */
export function initializeFirebase(): FirebaseApp | null {
  try {
    // Cek apakah environment variables tersedia
    if (!firebaseConfig.apiKey || !firebaseConfig.databaseURL) {
      console.warn(
        "Firebase credentials not configured. Please set environment variables."
      );
      return null;
    }

    // Jika sudah ada app yang terinisialisasi, gunakan yang sudah ada
    if (getApps().length > 0) {
      app = getApps()[0];
      return app;
    }

    // Inisialisasi Firebase App baru
    app = initializeApp(firebaseConfig);
    return app;
  } catch (error) {
    console.error("Failed to initialize Firebase:", error);
    return null;
  }
}

/**
 * Mendapatkan instance Firebase Auth
 */
export function getFirebaseAuth(): Auth | null {
  try {
    if (!app) {
      const initializedApp = initializeFirebase();
      if (!initializedApp) {
        return null;
      }
    }

    if (!auth) {
      auth = getAuth(app);
    }

    return auth;
  } catch (error) {
    console.error("Failed to get Firebase Auth:", error);
    return null;
  }
}

/**
 * Inisialisasi Anonymous Authentication
 * Diperlukan untuk membaca Realtime Database dengan Security Rules
 * 
 * @returns Promise yang resolve ketika autentikasi berhasil
 */
export async function initializeAuth(): Promise<void> {
  // Jika sudah diinisialisasi, return existing promise atau resolve langsung
  if (authInitialized) {
    return Promise.resolve();
  }

  if (authPromise) {
    return authPromise;
  }

  authPromise = new Promise<void>((resolve, reject) => {
    const firebaseAuth = getFirebaseAuth();

    if (!firebaseAuth) {
      reject(new Error("Firebase Auth not available"));
      return;
    }

    // Setup auth state listener
    const unsubscribe = onAuthStateChanged(
      firebaseAuth,
      async (user) => {
        try {
          if (user) {
            // User sudah login (anonymous atau lainnya)
            console.log("Firebase Auth: User authenticated", user.uid);
            authInitialized = true;
            unsubscribe();
            resolve();
          } else {
            // User belum login, sign in anonymously
            console.log("Firebase Auth: Signing in anonymously...");
            await signInAnonymously(firebaseAuth);
            // onAuthStateChanged akan dipanggil lagi setelah sign in berhasil
          }
        } catch (error) {
          console.error("Firebase Auth error:", error);
          unsubscribe();
          reject(error);
        }
      },
      (error) => {
        console.error("Firebase Auth state change error:", error);
        unsubscribe();
        reject(error);
      }
    );
  });

  return authPromise;
}

/**
 * Mendapatkan instance Firebase Realtime Database
 */
export function getFirebaseDatabase(): Database | null {
  try {
    if (!app) {
      const initializedApp = initializeFirebase();
      if (!initializedApp) {
        return null;
      }
    }

    if (!database) {
      database = getDatabase(app);
    }

    return database;
  } catch (error) {
    console.error("Failed to get Firebase Database:", error);
    return null;
  }
}

/**
 * Mengecek apakah Firebase sudah dikonfigurasi dengan benar
 */
export function isFirebaseConfigured(): boolean {
  return !!(
    firebaseConfig.apiKey &&
    firebaseConfig.databaseURL &&
    firebaseConfig.projectId
  );
}

/**
 * Mengecek apakah Anonymous Authentication diaktifkan
 * Note: Ini hanya mengecek konfigurasi, bukan provider Firebase
 */
export function isAuthRequired(): boolean {
  // Jika ada authDomain, kemungkinan Auth diperlukan
  return !!firebaseConfig.authDomain;
}
