export type SensorMode = "SAFE" | "WARNING" | "DANGER" | "UNKNOWN";

export interface SensorData {
  capacityPercent: number;
  methanePpm: number | null;
  distanceCm: number | null;
  mode: SensorMode;
  updatedAt: string;
}

/**
 * Format data yang dikirim dari Firebase oleh ESP32
 * Sesuai dengan struktur data di /smart_trash/BIN-001
 */
export interface FirebaseSensorData {
  id_tempat_sampah: string;
  kepenuhan_persen: number;
  gas_metana_ppm: number | null;
  status_alarm: boolean;
  mode?: SensorMode; // Opsional, untuk firmware versi berikutnya
}

/**
 * Status koneksi Firebase
 */
export type ConnectionStatus = "DEMO" | "CONNECTED" | "DISCONNECTED" | "NO_DATA" | "PERMISSION_DENIED";

/**
 * Data sumber untuk dashboard
 */
export type DataSource = "DEMO" | "FIREBASE";