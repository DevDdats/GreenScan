import { getDatabase } from "../config/firebase";
import { sendWhatsAppMessage } from "./fonnte.service";
import { SensorMode, determineSensorMode } from "../utils/sensor-status";
import { env } from "../config/env";

/**
 * Notification state stored in Firebase
 */
interface NotificationState {
  current_status: SensorMode;
  last_sent_status: SensorMode | null;
  last_sent_at: string | null;
  next_notification_at: string | null;
  last_request_id: string | null;
  updated_at: string;
}

/**
 * Notification log entry
 */
interface NotificationLog {
  status: SensorMode;
  capacity: number;
  gas_ppm: number | null;
  sent_at: string;
  recipients_count: number;
  fonnte_status: boolean;
  request_id: string | null;
  message: string;
}

/**
 * Operating hours configuration (Asia/Jakarta timezone)
 */
const OPERATING_HOURS = {
  START: 7,  // 07:00
  END: 17,   // 17:00 (exclusive, so last send is 16:59)
};

/**
 * Check if test mode is active and allowed
 * Test mode only works in development environment
 */
function isTestModeActive(): boolean {
  const testMode = env.NOTIFICATION_TEST_MODE === "true";
  const isDevelopment = env.NODE_ENV === "development";
  
  // Test mode only works in development
  return testMode && isDevelopment;
}

/**
 * Check if current time is within operating hours (Asia/Jakarta)
 * In test mode (development only), this check is bypassed
 */
export function isWithinOperatingHours(): boolean {
  // Bypass operating hours check in test mode (development only)
  if (isTestModeActive()) {
    console.log("⚠️  Test mode active: Operating hours check bypassed");
    return true;
  }

  const now = new Date();
  
  // Convert to Asia/Jakarta timezone
  const jakartaTime = new Date(now.toLocaleString("en-US", { timeZone: "Asia/Jakarta" }));
  const hour = jakartaTime.getHours();
  
  const isWithin = hour >= OPERATING_HOURS.START && hour < OPERATING_HOURS.END;
  
  if (!isWithin) {
    console.log(`⏰ Outside operating hours (${hour}:00 WIB). Allowed: ${OPERATING_HOURS.START}:00-${OPERATING_HOURS.END}:00`);
  }
  
  return isWithin;
}

/**
 * Get notification state from Firebase
 */
async function getNotificationState(deviceId: string): Promise<NotificationState | null> {
  const db = getDatabase();
  const ref = db.ref(`smart_trash_notification_state/${deviceId}`);
  
  const snapshot = await ref.once("value");
  return snapshot.exists() ? snapshot.val() : null;
}

/**
 * Update notification state in Firebase
 */
async function updateNotificationState(deviceId: string, state: Partial<NotificationState>): Promise<void> {
  const db = getDatabase();
  const ref = db.ref(`smart_trash_notification_state/${deviceId}`);
  
  const dataToWrite = {
    ...state,
    updated_at: new Date().toISOString(),
  };
  
  try {
    console.log(`📝 Writing notification state to: smart_trash_notification_state/${deviceId}`);
    console.log(`   Data:`, JSON.stringify(dataToWrite, null, 2));
    
    // Check if node exists first
    const snapshot = await ref.once("value");
    
    if (!snapshot.exists()) {
      // First time write - use set() to create the node
      console.log(`   ℹ️  Node does not exist, using set() to create`);
      await ref.set(dataToWrite);
      console.log(`   ✅ Notification state created successfully`);
    } else {
      // Node exists - use update() to modify
      console.log(`   ℹ️  Node exists, using update() to modify`);
      await ref.update(dataToWrite);
      console.log(`   ✅ Notification state updated successfully`);
    }
  } catch (error) {
    console.error(`   ❌ Failed to write notification state:`, error);
    throw error;
  }
}

/**
 * Save notification log to Firebase
 */
async function saveNotificationLog(deviceId: string, log: NotificationLog): Promise<void> {
  const db = getDatabase();
  const ref = db.ref(`smart_trash_notification_logs/${deviceId}`);
  
  try {
    console.log(`📝 Saving notification log to: smart_trash_notification_logs/${deviceId}`);
    console.log(`   Data:`, JSON.stringify(log, null, 2));
    
    // Use push to create unique key for each log
    const pushRef = await ref.push(log);
    
    console.log(`   ✅ Notification log saved with key: ${pushRef.key}`);
  } catch (error) {
    console.error(`   ❌ Failed to save notification log:`, error);
    throw error;
  }
}

/**
 * Format WhatsApp message based on status
 */
function formatNotificationMessage(
  status: SensorMode,
  deviceId: string,
  capacity: number,
  gasPpm: number | null
): string {
  const gasDisplay = gasPpm !== null ? `${gasPpm} ppm` : "N/A";

  if (status === "WARNING") {
    return `⚠️ GREENSCAN - PERINGATAN

Tempat sampah mulai penuh atau terindikasi bau.

ID Tempat Sampah: ${deviceId}
Kepenuhan: ${capacity}%
Gas Metana: ${gasDisplay}

Mohon lakukan pemeriksaan dan penanganan.`;
  }

  if (status === "DANGER") {
    return `🚨 GREENSCAN - PERINGATAN BAHAYA

Tempat sampah terdeteksi dalam kondisi penuh dan berbahaya.

ID Tempat Sampah: ${deviceId}
Kepenuhan: ${capacity}%
Gas Metana: ${gasDisplay}

Segera lakukan pemeriksaan dan penanganan!`;
  }

  return "";
}

/**
 * Send notification via WhatsApp
 */
export async function sendNotification(
  deviceId: string,
  status: SensorMode,
  capacity: number,
  gasPpm: number | null
): Promise<void> {
  // Check operating hours
  if (!isWithinOperatingHours()) {
    console.log(`⏰ Outside operating hours. Notification skipped for ${deviceId}`);
    return;
  }

  // Format message
  const message = formatNotificationMessage(status, deviceId, capacity, gasPpm);
  if (!message) {
    console.log(`⚠️ No message template for status: ${status}`);
    return;
  }

  try {
    // Send via Fonnte
    console.log(`📤 Sending ${status} notification for ${deviceId}...`);
    console.log(`   Capacity: ${capacity}%, Gas: ${gasPpm ?? "N/A"} ppm`);
    
    const response = await sendWhatsAppMessage(message);

    // Get recipient count from env
    const recipientsCount = env.FONNTE_TARGET.split(",").filter(n => n.trim()).length;

    console.log(`✅ Fonnte API response:`, {
      status: response.status,
      requestId: response.id || "N/A",
      recipients: recipientsCount,
    });

    // Save log
    const log: NotificationLog = {
      status,
      capacity,
      gas_ppm: gasPpm,
      sent_at: new Date().toISOString(),
      recipients_count: recipientsCount,
      fonnte_status: response.status,
      request_id: response.id || null,
      message,
    };

    await saveNotificationLog(deviceId, log);

    // Update state
    const nextNotificationTime = new Date();
    if (status === "WARNING") {
      nextNotificationTime.setHours(nextNotificationTime.getHours() + 5);
    } else if (status === "DANGER") {
      nextNotificationTime.setHours(nextNotificationTime.getHours() + 3);
    }

    await updateNotificationState(deviceId, {
      current_status: status,
      last_sent_status: status,
      last_sent_at: new Date().toISOString(),
      next_notification_at: nextNotificationTime.toISOString(),
      last_request_id: response.id || null,
    });

    console.log(`✅ Notification sent successfully for ${deviceId}`);
    console.log(`   Next notification: ${nextNotificationTime.toLocaleString("id-ID", { timeZone: "Asia/Jakarta" })} WIB`);
  } catch (error) {
    console.error(`❌ Failed to send notification for ${deviceId}:`, error);
    throw error;
  }
}

/**
 * Check if notification should be sent based on current state
 */
export async function shouldSendNotification(
  deviceId: string,
  currentStatus: SensorMode
): Promise<boolean> {
  console.log(`\n🔍 Checking if notification should be sent...`);
  console.log(`   Device: ${deviceId}, Status: ${currentStatus}`);
  
  // No notification for SAFE or UNKNOWN
  if (currentStatus === "SAFE" || currentStatus === "UNKNOWN") {
    console.log(`   ❌ No notification for ${currentStatus} status`);
    return false;
  }

  // Check operating hours
  if (!isWithinOperatingHours()) {
    console.log(`   ❌ Outside operating hours`);
    return false;
  }

  // Get current state from Firebase
  const state = await getNotificationState(deviceId);
  console.log(`   Current state:`, state);

  // First time notification (no previous state)
  if (!state) {
    console.log(`   ✅ First notification for ${deviceId} with status: ${currentStatus}`);
    return true;
  }

  // Status changed from last sent status
  if (state.last_sent_status !== currentStatus) {
    console.log(`   ✅ Status changed: ${state.last_sent_status} → ${currentStatus} (immediate notification)`);
    return true;
  }

  console.log(`   ℹ️  Status unchanged from last sent: ${state.last_sent_status}`);

  // Check if interval has passed
  if (state.next_notification_at) {
    const nextNotificationTime = new Date(state.next_notification_at);
    const now = new Date();

    console.log(`   Next notification scheduled: ${nextNotificationTime.toISOString()}`);
    console.log(`   Current time: ${now.toISOString()}`);

    if (now >= nextNotificationTime) {
      const intervalHours = currentStatus === "WARNING" ? 5 : 3;
      console.log(`   ✅ Interval reached (${intervalHours} hours) for ${deviceId}`);
      return true;
    } else {
      const timeLeft = Math.round((nextNotificationTime.getTime() - now.getTime()) / (60 * 1000));
      console.log(`   ❌ Next notification in ${timeLeft} minutes`);
      return false;
    }
  } else {
    console.log(`   ⚠️  No next_notification_at set, checking if we should send anyway...`);
    
    // If we have a last_sent_at, check if enough time has passed
    if (state.last_sent_at) {
      const lastSent = new Date(state.last_sent_at);
      const now = new Date();
      const intervalHours = currentStatus === "WARNING" ? 5 : 3;
      const intervalMs = intervalHours * 60 * 60 * 1000;
      const timeSinceLastSent = now.getTime() - lastSent.getTime();
      
      console.log(`   Last sent: ${lastSent.toISOString()}`);
      console.log(`   Time since last sent: ${Math.round(timeSinceLastSent / (60 * 1000))} minutes`);
      console.log(`   Required interval: ${intervalHours} hours`);
      
      if (timeSinceLastSent >= intervalMs) {
        console.log(`   ✅ Interval passed since last notification`);
        return true;
      } else {
        const timeLeft = Math.round((intervalMs - timeSinceLastSent) / (60 * 1000));
        console.log(`   ❌ Next notification in ${timeLeft} minutes`);
        return false;
      }
    }
    
    // No previous notification, should send
    console.log(`   ✅ No previous notification recorded, sending now`);
    return true;
  }
}

/**
 * Process telemetry data and send notification if needed
 */
export async function processTelemetryForNotification(
  deviceId: string,
  capacity: number,
  gasPpm: number | null
): Promise<void> {
  console.log("\n🔔 Processing notification...");
  console.log(`   Device: ${deviceId}`);
  console.log(`   Capacity: ${capacity}%, Gas: ${gasPpm ?? "N/A"} ppm`);
  
  // Log test mode status
  if (env.NOTIFICATION_TEST_MODE === "true") {
    if (env.NODE_ENV === "development") {
      console.log("⚠️  NOTIFICATION_TEST_MODE active (development): Operating hours bypassed");
    } else {
      console.log("⚠️  NOTIFICATION_TEST_MODE ignored (not in development environment)");
    }
  }

  try {
    // Determine status from sensor data
    const status = determineSensorMode({
      kepenuhan_persen: capacity,
      gas_metana_ppm: gasPpm,
    });

    console.log(`🔍 Status determined: ${status}`);

    // Update current status (even if no notification sent)
    console.log(`📝 Updating current status to: ${status}`);
    
    // For SAFE status, clear next_notification_at
    if (status === "SAFE") {
      await updateNotificationState(deviceId, {
        current_status: status,
        next_notification_at: null, // Clear scheduled notification
      });
    } else {
      await updateNotificationState(deviceId, {
        current_status: status,
      });
    }

    // Check if notification should be sent
    const shouldSend = await shouldSendNotification(deviceId, status);

    if (shouldSend) {
      await sendNotification(deviceId, status, capacity, gasPpm);
    } else {
      console.log(`⏭️  Notification not needed for ${deviceId}`);
    }
  } catch (error) {
    console.error(`❌ Error in processTelemetryForNotification:`, error);
    // Log the full error stack
    if (error instanceof Error) {
      console.error(`   Stack trace:`, error.stack);
    }
    throw error; // Re-throw to be caught by controller
  }
  
  console.log(""); // Empty line for readability
}
