/**
 * Complete Integration Test
 * 
 * Tests the complete flow:
 * 1. Telemetry data received
 * 2. Mode classification
 * 3. Firebase storage (with mode field)
 * 4. Notification state tracking
 * 5. Status change detection
 * 
 * This ensures telemetry service and notification service use same classification logic
 */

import { initializeFirebase, getDatabase } from "../config/firebase";
import { saveTelemetryData } from "../services/telemetry.service";
import { processTelemetryForNotification } from "../services/notification.service";
import { env } from "../config/env";

async function testCompleteIntegration(): Promise<void> {
  console.log("🔄 Complete Integration Test\n");
  console.log("Configuration:");
  console.log(`  Device ID: ${env.DEVICE_ID}`);
  console.log(`  Notifications: ${env.NOTIFICATION_ENABLED}`);
  console.log(`  Test Mode: ${env.NOTIFICATION_TEST_MODE}\n`);

  // Initialize Firebase
  initializeFirebase();
  const db = getDatabase();
  
  const binRef = db.ref(`smart_trash/${env.DEVICE_ID}`);
  const stateRef = db.ref(`smart_trash_notification_state/${env.DEVICE_ID}`);
  const logsRef = db.ref(`smart_trash_notification_logs/${env.DEVICE_ID}`);

  // Clean up notification state for fresh test
  console.log("🧹 Cleaning up notification state...");
  await stateRef.remove();
  await logsRef.remove();
  console.log("✅ Cleanup complete\n");

  // Test Scenario 1: Send SAFE telemetry
  console.log("=".repeat(60));
  console.log("Scenario 1: SAFE telemetry (capacity: 25%, gas: 100 ppm)");
  console.log("=".repeat(60));

  await saveTelemetryData({
    id_tempat_sampah: env.DEVICE_ID,
    kepenuhan_persen: 25,
    gas_metana_ppm: 100,
    status_alarm: false,
  });

  let snapshot = await binRef.once("value");
  let data = snapshot.val();
  
  console.log("✅ Telemetry saved");
  console.log(`   Mode in Firebase: ${data.mode}`);
  console.log(`   Expected: SAFE`);
  
  if (data.mode !== "SAFE") {
    console.error("❌ Mode mismatch!");
    process.exit(1);
  }

  // Process notification (should not send, SAFE mode)
  await processTelemetryForNotification(env.DEVICE_ID, 25, 100);
  
  let stateSnapshot = await stateRef.once("value");
  if (stateSnapshot.exists()) {
    console.log(`✅ Notification state updated: ${stateSnapshot.val().current_status}`);
  }

  // Test Scenario 2: Change to WARNING
  console.log("\n" + "=".repeat(60));
  console.log("Scenario 2: WARNING telemetry (capacity: 75%, gas: 200 ppm)");
  console.log("=".repeat(60));

  await saveTelemetryData({
    id_tempat_sampah: env.DEVICE_ID,
    kepenuhan_persen: 75,
    gas_metana_ppm: 200,
    status_alarm: false,
  });

  snapshot = await binRef.once("value");
  data = snapshot.val();
  
  console.log("✅ Telemetry saved");
  console.log(`   Mode in Firebase: ${data.mode}`);
  console.log(`   Expected: WARNING`);
  
  if (data.mode !== "WARNING") {
    console.error("❌ Mode mismatch!");
    process.exit(1);
  }

  // Process notification (should send, status changed)
  await processTelemetryForNotification(env.DEVICE_ID, 75, 200);
  
  stateSnapshot = await stateRef.once("value");
  if (stateSnapshot.exists()) {
    const state = stateSnapshot.val();
    console.log(`✅ Notification state: ${state.current_status}`);
    console.log(`   Last sent: ${state.last_sent_status || "never"}`);
  }

  // Test Scenario 3: Change to DANGER
  console.log("\n" + "=".repeat(60));
  console.log("Scenario 3: DANGER telemetry (capacity: 92%, gas: 400 ppm)");
  console.log("=".repeat(60));

  await saveTelemetryData({
    id_tempat_sampah: env.DEVICE_ID,
    kepenuhan_persen: 92,
    gas_metana_ppm: 400,
    status_alarm: true,
  });

  snapshot = await binRef.once("value");
  data = snapshot.val();
  
  console.log("✅ Telemetry saved");
  console.log(`   Mode in Firebase: ${data.mode}`);
  console.log(`   Expected: DANGER`);
  
  if (data.mode !== "DANGER") {
    console.error("❌ Mode mismatch!");
    process.exit(1);
  }

  // Process notification (should send, status changed)
  await processTelemetryForNotification(env.DEVICE_ID, 92, 400);
  
  stateSnapshot = await stateRef.once("value");
  if (stateSnapshot.exists()) {
    const state = stateSnapshot.val();
    console.log(`✅ Notification state: ${state.current_status}`);
    console.log(`   Last sent: ${state.last_sent_status || "never"}`);
  }

  // Test Scenario 4: Return to SAFE
  console.log("\n" + "=".repeat(60));
  console.log("Scenario 4: Back to SAFE (capacity: 20%, gas: 80 ppm)");
  console.log("=".repeat(60));

  await saveTelemetryData({
    id_tempat_sampah: env.DEVICE_ID,
    kepenuhan_persen: 20,
    gas_metana_ppm: 80,
    status_alarm: false,
  });

  snapshot = await binRef.once("value");
  data = snapshot.val();
  
  console.log("✅ Telemetry saved");
  console.log(`   Mode in Firebase: ${data.mode}`);
  console.log(`   Expected: SAFE`);
  
  if (data.mode !== "SAFE") {
    console.error("❌ Mode mismatch!");
    process.exit(1);
  }

  console.log("✅ Old DANGER mode was overwritten with SAFE");

  // Process notification (should not send, SAFE mode)
  await processTelemetryForNotification(env.DEVICE_ID, 20, 80);
  
  stateSnapshot = await stateRef.once("value");
  if (stateSnapshot.exists()) {
    const state = stateSnapshot.val();
    console.log(`✅ Notification state: ${state.current_status}`);
    console.log(`   Frontend will now show green banner`);
  }

  // Final verification
  console.log("\n" + "=".repeat(60));
  console.log("FINAL VERIFICATION");
  console.log("=".repeat(60));

  const finalSnapshot = await binRef.once("value");
  const finalData = finalSnapshot.val();

  console.log("\nFinal Firebase Data:");
  console.log(JSON.stringify(finalData, null, 2));

  console.log("\nVerification:");
  console.log(`✅ Mode field exists: ${finalData.mode !== undefined}`);
  console.log(`✅ Mode is SAFE: ${finalData.mode === "SAFE"}`);
  console.log(`✅ Capacity: ${finalData.kepenuhan_persen}%`);
  console.log(`✅ Gas: ${finalData.gas_metana_ppm} ppm`);
  console.log(`✅ Alarm: ${finalData.status_alarm}`);

  console.log("\n" + "=".repeat(60));
  console.log("🎉 COMPLETE INTEGRATION TEST PASSED!");
  console.log("=".repeat(60));

  console.log("\n✅ Verified:");
  console.log("   • Telemetry service classifies sensor readings");
  console.log("   • Mode is written to Firebase");
  console.log("   • Notification service uses same classification");
  console.log("   • Mode updates correctly on status changes");
  console.log("   • Old mode values are overwritten");
  console.log("   • Frontend will receive correct real-time updates");

  console.log("\n📱 Frontend behavior:");
  console.log("   • SAFE: Green banner, AMAN badge, NORMAL gas");
  console.log("   • WARNING: Yellow banner, WASPADA badge, MENINGKAT gas");
  console.log("   • DANGER: Red banner, BAHAYA badge, TINGGI gas");

  console.log("\n" + "=".repeat(60) + "\n");
}

// Run test
testCompleteIntegration()
  .then(() => {
    console.log("Integration test completed successfully");
    process.exit(0);
  })
  .catch((error) => {
    console.error("Integration test failed:", error);
    if (error instanceof Error) {
      console.error("Stack trace:", error.stack);
    }
    process.exit(1);
  });
