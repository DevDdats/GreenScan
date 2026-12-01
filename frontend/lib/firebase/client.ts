import { initializeApp, getApps, FirebaseApp } from "firebase/app";
import { getDatabase, Database } from "firebase/database";
import {
  getAuth,
  signInWithPopup,
  GoogleAuthProvider,
  signOut as firebaseSignOut,
  Auth,
  User,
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
let googleProvider: GoogleAuthProvider | undefined;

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
 * Mendapatkan Google Auth Provider
 */
function getGoogleProvider(): GoogleAuthProvider {
  if (!googleProvider) {
    googleProvider = new GoogleAuthProvider();
    // Optional: Add scopes if needed
    // googleProvider.addScope('profile');
    // googleProvider.addScope('email');
  }
  return googleProvider;
}

/**
 * Sign in dengan Google
 * 
 * @returns Promise dengan User object jika berhasil
 */
export async function signInWithGoogle(): Promise<User> {
  const firebaseAuth = getFirebaseAuth();

  if (!firebaseAuth) {
    throw new Error("Firebase Auth not available");
  }

  try {
    const provider = getGoogleProvider();
    const result = await signInWithPopup(firebaseAuth, provider);
    
    console.log("Google Sign-In successful:", result.user.email);
    return result.user;
  } catch (error) {
    // Handle specific error codes
    const firebaseError = error as { code?: string };
    if (firebaseError.code === "auth/popup-closed-by-user") {
      throw new Error("Login dibatalkan oleh pengguna");
    } else if (firebaseError.code === "auth/popup-blocked") {
      throw new Error("Popup diblokir oleh browser. Izinkan popup untuk login.");
    } else if (firebaseError.code === "auth/cancelled-popup-request") {
      throw new Error("Permintaan login dibatalkan");
    }
    
    console.error("Google Sign-In error:", error);
    throw error;
  }
}

/**
 * Sign out dari Firebase
 */
export async function signOut(): Promise<void> {
  const firebaseAuth = getFirebaseAuth();

  if (!firebaseAuth) {
    throw new Error("Firebase Auth not available");
  }

  try {
    await firebaseSignOut(firebaseAuth);
    console.log("Sign out successful");
  } catch (error) {
    console.error("Sign out error:", error);
    throw error;
  }
}

/**
 * Subscribe ke perubahan auth state
 * 
 * @param callback - Function yang dipanggil ketika auth state berubah
 * @returns Unsubscribe function
 */
export function onAuthStateChange(
  callback: (user: User | null) => void
): () => void {
  const firebaseAuth = getFirebaseAuth();

  if (!firebaseAuth) {
    callback(null);
    return () => {};
  }

  return onAuthStateChanged(firebaseAuth, callback);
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
