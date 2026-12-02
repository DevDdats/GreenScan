import { getDatabase } from "../config/firebase";
import { TelemetryPayload } from "../validations/telemetry.schema";
import { determineSensorMode } from "../utils/sensor-status";

/**
 * Save telemetry data to Firebase Realtime Database
 * 
 * This function:
 * 1. Classifies sensor readings into mode (SAFE/WARNING/DANGER)
 * 2. Saves sensor data + mode to Firebase in a single update
 * 3. Uses same classification logic as notification scheduler
 */
export async function saveTelemetryData(payload: TelemetryPayload): Promise<void> {
  const db = getDatabase();
  const binId = payload.id_tempat_sampah;
  const ref = db.ref(`smart_trash/${binId}`);

  // Classify sensor readings using shared logic
  const mode = determineSensorMode({
    kepenuhan_persen: payload.kepenuhan_persen,
    gas_metana_ppm: payload.gas_metana_ppm,
  });

  // Update Firebase with sensor data AND mode
  // Use update() to preserve other fields if they exist
  await ref.update({
    id_tempat_sampah: payload.id_tempat_sampah,
    kepenuhan_persen: payload.kepenuhan_persen,
    gas_metana_ppm: payload.gas_metana_ppm,
    status_alarm: payload.status_alarm,
    mode: mode, // Add mode field for frontend
  });

  console.log(`📊 Telemetry data saved for ${binId}:`, {
    capacity: payload.kepenuhan_persen,
    gas: payload.gas_metana_ppm,
    alarm: payload.status_alarm,
    mode: mode,
  });
}
