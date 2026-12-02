/**
 * Sensor Status Classification
 * 
 * Determine sensor mode based on capacity and gas levels
 * Based on frontend simulation thresholds
 */

export type SensorMode = "SAFE" | "WARNING" | "DANGER" | "UNKNOWN";

/**
 * Thresholds based on frontend simulationData
 * 
 * SAFE: capacity <= 60%, gas <= 300 ppm
 * WARNING: capacity 61-85% OR gas 301-700 ppm
 * DANGER: capacity > 85% OR gas > 700 ppm
 */
const THRESHOLDS = {
  CAPACITY: {
    WARNING: 60, // Above this is warning/danger
    DANGER: 85,  // Above this is danger
  },
  GAS: {
    WARNING: 300, // Above this is warning/danger
    DANGER: 700,  // Above this is danger
  },
};

export interface SensorData {
  kepenuhan_persen: number;
  gas_metana_ppm: number | null;
  status_alarm?: boolean;
}

/**
 * Determine sensor mode from sensor readings
 * 
 * @param data Sensor data from telemetry
 * @returns SensorMode (SAFE, WARNING, DANGER)
 */
export function determineSensorMode(data: SensorData): SensorMode {
  const capacity = data.kepenuhan_persen;
  const gas = data.gas_metana_ppm ?? 0; // Treat null as 0

  // DANGER conditions (highest priority)
  if (capacity > THRESHOLDS.CAPACITY.DANGER || gas > THRESHOLDS.GAS.DANGER) {
    return "DANGER";
  }

  // WARNING conditions
  if (capacity > THRESHOLDS.CAPACITY.WARNING || gas > THRESHOLDS.GAS.WARNING) {
    return "WARNING";
  }

  // SAFE (default)
  return "SAFE";
}

/**
 * Check if mode requires notification
 */
export function requiresNotification(mode: SensorMode): boolean {
  return mode === "WARNING" || mode === "DANGER";
}

/**
 * Get notification interval in milliseconds
 */
export function getNotificationInterval(mode: SensorMode): number {
  switch (mode) {
    case "WARNING":
      return 5 * 60 * 60 * 1000; // 5 hours
    case "DANGER":
      return 3 * 60 * 60 * 1000; // 3 hours
    default:
      return 0; // No notification
  }
}
