import admin from "firebase-admin";
import { env } from "./env";

let firebaseApp: admin.app.App;

/**
 * Initialize Firebase Admin SDK
 * Uses application default credentials from GOOGLE_APPLICATION_CREDENTIALS env variable
 */
export function initializeFirebase(): admin.app.App {
  if (firebaseApp) {
    return firebaseApp;
  }

  try {
    firebaseApp = admin.initializeApp({
      credential: admin.credential.applicationDefault(),
      projectId: env.FIREBASE_PROJECT_ID,
      databaseURL: env.FIREBASE_DATABASE_URL,
    });

    console.log("✅ Firebase Admin SDK initialized successfully");
    console.log(`   Project: ${env.FIREBASE_PROJECT_ID}`);
    console.log(`   Database: ${env.FIREBASE_DATABASE_URL}`);
    
    return firebaseApp;
  } catch (error) {
    console.error("❌ Failed to initialize Firebase Admin SDK:", error);
    throw error;
  }
}

/**
 * Get Firebase Realtime Database instance
 */
export function getDatabase(): admin.database.Database {
  if (!firebaseApp) {
    throw new Error("Firebase not initialized. Call initializeFirebase() first.");
  }
  return admin.database();
}
