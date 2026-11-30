import { ref, onValue, off, DatabaseReference } from "firebase/database";
import { getFirebaseDatabase, initializeAuth } from "./client";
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
 * Mengubah data Firebase menjadi format internal frontend
 */
export function adaptFirebaseData(
  firebaseData: FirebaseSensorData
): SensorData {
  const receivedAt = new Date().toISOString();

  return {
    capacityPercent: firebaseData.kepenuhan_persen || 0,
    methanePpm: firebaseData.gas_metana_ppm,
    distanceCm: null, // Tidak tersedia dari data Firebase saat ini
    mode: firebaseData.mode || "SAFE", // Gunakan mode dari Firebase jika tersedia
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
 * @param onDataChange - Callback yang dipanggil ketika data berubah
 * @param onStatusChange - Callback yang dipanggil ketika status koneksi berubah
 * @returns Fungsi untuk unsubscribe
 */
export function subscribeToSensorData(
  onDataChange: SensorDataCallback,
  onStatusChange: ConnectionStatusCallback
): () => void {
  let dataRef: DatabaseReference | null = null;
  let isSubscribed = true;

  // Fungsi async untuk setup subscription dengan authentication
  const setupSubscription = async () => {
    try {
      // Inisialisasi authentication terlebih dahulu
      await initializeAuth();

      if (!isSubscribed) {
        // Subscription sudah di-cancel sebelum auth selesai
        return;
      }

      const database = getFirebaseDatabase();

      if (!database) {
        onStatusChange("DISCONNECTED");
        onDataChange(null);
        return;
      }

      const binId = getBinId();
      const dataPath = `smart_trash/${binId}`;
      dataRef = ref(database, dataPath);

      let hasReceivedData = false;

      // Setup listener untuk perubahan data
      onValue(
        dataRef,
        (snapshot) => {
          if (!isSubscribed) return;

          if (snapshot.exists()) {
            const firebaseData = snapshot.val() as FirebaseSensorData;
            const adaptedData = adaptFirebaseData(firebaseData);

            onDataChange(adaptedData);
            onStatusChange("CONNECTED");
            hasReceivedData = true;
          } else {
            // Data path ada tapi tidak ada data
            onDataChange(null);
            onStatusChange("NO_DATA");
          }
        },
        (error) => {
          if (!isSubscribed) return;
          
          console.error("Firebase connection error:", error);
          onStatusChange("DISCONNECTED");
          onDataChange(null);
        }
      );

      // Set timeout untuk mendeteksi jika tidak ada data setelah 5 detik
      setTimeout(() => {
        if (!hasReceivedData && isSubscribed) {
          onStatusChange("NO_DATA");
        }
      }, 5000);
    } catch (error) {
      if (!isSubscribed) return;
      
      console.error("Firebase setup error:", error);
      onStatusChange("DISCONNECTED");
      onDataChange(null);
    }
  };

  // Start subscription
  setupSubscription();

  // Return cleanup function
  return () => {
    isSubscribed = false;
    if (dataRef) {
      off(dataRef);
    }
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
  };

  return labels[status];
}
