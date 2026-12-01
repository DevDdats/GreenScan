import { ref, onValue, off, DatabaseReference } from "firebase/database";
import { getFirebaseDatabase, getFirebaseAuth } from "./client";
import {
  FirebaseSensorData,
  SensorData,
  ConnectionStatus,
} from "@/types/sensor";

/**
 * Mendapatkan ID tempat sampah dari environment variable
 * Default: BIN-001
 */
export function getBinId(): string {
  return process.env.NEXT_PUBLIC_GREENSCAN_BIN_ID || "BIN-001";
}

/**
 * Validasi dan normalisasi mode dari Firebase
 * 
 * @param rawMode - Mode value dari Firebase (bisa undefined, null, atau string)
 * @returns Valid SensorMode atau "UNKNOWN"
 */
function validateMode(rawMode: unknown): "SAFE" | "WARNING" | "DANGER" | "UNKNOWN" {
  // Jika mode tidak ada atau null/undefined
  if (!rawMode) {
    return "UNKNOWN";
  }

  // Konversi ke uppercase untuk case-insensitive comparison
  const normalizedMode = String(rawMode).toUpperCase().trim();

  // Valid modes (hanya yang didefinisikan)
  const validModes = ["SAFE", "WARNING", "DANGER", "UNKNOWN"];

  if (validModes.includes(normalizedMode)) {
    return normalizedMode as "SAFE" | "WARNING" | "DANGER" | "UNKNOWN";
  }

  // Jika mode tidak dikenal, gunakan UNKNOWN
  console.warn(`[GreenScan] Invalid mode received from Firebase: "${rawMode}". Using UNKNOWN.`);
  return "UNKNOWN";
}

/**
 * Mengubah data Firebase menjadi format internal frontend
 * 
 * PENTING:
 * - Mode divalidasi untuk memastikan hanya SAFE, WARNING, DANGER, atau UNKNOWN
 * - Jika field `mode` tidak tersedia atau invalid, gunakan "UNKNOWN"
 * - Jangan menentukan mode berdasarkan status_alarm
 * - Jangan menentukan mode berdasarkan nilai sensor (capacity atau PPM)
 */
export function adaptFirebaseData(
  firebaseData: FirebaseSensorData
): SensorData {
  const receivedAt = new Date().toISOString();
  
  // Validasi mode sebelum digunakan
  const validatedMode = validateMode(firebaseData.mode);

  return {
    capacityPercent: firebaseData.kepenuhan_persen || 0,
    methanePpm: firebaseData.gas_metana_ppm,
    distanceCm: null, // Tidak tersedia dari data Firebase saat ini
    mode: validatedMode,
    updatedAt: receivedAt,
  };
}

/**
 * Callback untuk perubahan data sensor
 */
export type SensorDataCallback = (data: SensorData | null) => void;

/**
 * Callback untuk perubahan status koneksi
 */
export type ConnectionStatusCallback = (status: ConnectionStatus) => void;

/**
 * Subscribe ke data sensor dari Firebase Realtime Database
 * 
 * CATATAN: Fungsi ini harus dipanggil SETELAH user terautentikasi
 * 
 * @param onDataChange - Callback yang dipanggil ketika data berubah
 * @param onStatusChange - Callback yang dipanggil ketika status koneksi berubah
 * @returns Fungsi untuk unsubscribe
 */
export function subscribeToSensorData(
  onDataChange: SensorDataCallback,
  onStatusChange: ConnectionStatusCallback
): () => void {
  const database = getFirebaseDatabase();
  const auth = getFirebaseAuth();

  if (!database) {
    console.error("[GreenScan] Database instance not available");
    onStatusChange("DISCONNECTED");
    onDataChange(null);
    return () => {}; // Return empty cleanup function
  }

  if (!auth) {
    console.error("[GreenScan] Auth instance not available");
    onStatusChange("DISCONNECTED");
    onDataChange(null);
    return () => {};
  }

  const currentUser = auth.currentUser;

  // DIAGNOSTIC LOGGING
  console.group("🔍 [GreenScan] Firebase Connection Diagnostic");
  console.log("Authentication Status:", {
    isAuthenticated: !!currentUser,
    authUid: currentUser?.uid || "NOT_AUTHENTICATED",
    email: currentUser?.email || "N/A",
    providerIds: currentUser?.providerData.map(p => p.providerId) || [],
    emailVerified: currentUser?.emailVerified,
  });

  const firebaseConfig = {
    authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
    databaseURL: process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL,
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  };

  console.log("Firebase Configuration:", {
    authProjectId: firebaseConfig.projectId || "NOT_SET",
    databaseProjectId: firebaseConfig.projectId || "NOT_SET",
    databaseURL: firebaseConfig.databaseURL || "NOT_SET",
    authDomain: firebaseConfig.authDomain || "NOT_SET",
  });

  const binId = getBinId();
  const dataPath = `smart_trash/${binId}`;

  console.log("Database Access:", {
    databasePath: `/${dataPath}`,
    binId: binId,
    fullURL: `${firebaseConfig.databaseURL}/${dataPath}`,
  });

  console.log("⚠️  If you see PERMISSION_DENIED error below:");
  console.log("   1. Check that auth.currentUser.uid matches the UID in Security Rules");
  console.log("   2. Verify Security Rules are published (not just simulated)");
  console.log("   3. Ensure the authenticated user has not been revoked");
  console.groupEnd();

  if (!currentUser) {
    console.error("❌ [GreenScan] Cannot subscribe to database: User not authenticated");
    onStatusChange("DISCONNECTED");
    onDataChange(null);
    return () => {};
  }

  const dataRef: DatabaseReference = ref(database, dataPath);

  let hasReceivedData = false;

  // Setup listener untuk perubahan data
  onValue(
    dataRef,
    (snapshot) => {
      console.log("✅ [GreenScan] Database read successful");
      if (snapshot.exists()) {
        const firebaseData = snapshot.val() as FirebaseSensorData;
        
        // REALTIME UPDATE LOGGING
        console.group("🔄 [GreenScan] Realtime Data Update");
        console.log("Raw Firebase Data:", firebaseData);
        console.log("Capacity:", firebaseData.kepenuhan_persen, "%");
        console.log("Gas PPM:", firebaseData.gas_metana_ppm);
        console.log("Mode (raw):", firebaseData.mode || "NOT_SET");
        console.log("Status Alarm:", firebaseData.status_alarm);
        console.log("Timestamp:", new Date().toISOString());
        console.groupEnd();
        
        const adaptedData = adaptFirebaseData(firebaseData);
        
        console.log("📊 [GreenScan] Adapted Data:", {
          capacity: adaptedData.capacityPercent,
          gas: adaptedData.methanePpm,
          mode: adaptedData.mode,
          updatedAt: adaptedData.updatedAt
        });

        onDataChange(adaptedData);
        onStatusChange("CONNECTED");
        hasReceivedData = true;
      } else {
        // Data path ada tapi tidak ada data
        console.warn("[GreenScan] Database path exists but contains no data");
        onDataChange(null);
        onStatusChange("NO_DATA");
      }
    },
    (error) => {
      // Enhanced error handling
      const errorCode = (error as { code?: string }).code;
      const errorMessage = (error as { message?: string }).message;
      
      console.group("❌ [GreenScan] Firebase Database Error");
      console.error("Error Code:", errorCode);
      console.error("Error Message:", errorMessage);
      console.error("Full Error:", error);
      
      if (errorCode === "PERMISSION_DENIED" || errorMessage?.includes("permission_denied")) {
        console.error("🔒 PERMISSION_DENIED detected!");
        console.error("Current User UID:", currentUser?.uid);
        console.error("Database Path:", dataPath);
        console.error("");
        console.error("Troubleshooting Steps:");
        console.error("1. Verify Security Rules allow read for this UID");
        console.error("2. Check that Rules are PUBLISHED (not just saved in editor)");
        console.error("3. Confirm auth.uid in Rules matches currentUser.uid above");
        console.error("4. Try logging out and back in to refresh auth token");
        onStatusChange("PERMISSION_DENIED");
      } else {
        console.error("Network or other error detected");
        onStatusChange("DISCONNECTED");
      }
      
      console.groupEnd();
      onDataChange(null);
    }
  );

  // Set timeout untuk mendeteksi jika tidak ada data setelah 5 detik
  const timeout = setTimeout(() => {
    if (!hasReceivedData) {
      console.warn("[GreenScan] No data received after 5 seconds - setting NO_DATA status");
      onStatusChange("NO_DATA");
    }
  }, 5000);

  // Return cleanup function
  return () => {
    console.log("[GreenScan] Unsubscribing from database");
    clearTimeout(timeout);
    off(dataRef);
  };
}

/**
 * Mendapatkan label status yang user-friendly
 */
export function getStatusLabel(status: ConnectionStatus): string {
  const labels: Record<ConnectionStatus, string> = {
    DEMO: "SIMULASI • Bukan data perangkat",
    CONNECTED: "TERHUBUNG • Data dari perangkat",
    DISCONNECTED: "TIDAK TERHUBUNG • Koneksi terputus",
    NO_DATA: "TIDAK ADA DATA • Perangkat belum mengirim data",
    PERMISSION_DENIED: "AKSES DATABASE DITOLAK • Periksa Security Rules",
  };

  return labels[status];
}
