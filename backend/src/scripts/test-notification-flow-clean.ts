/**
 * Clean test of notification flow with fresh state
 * 
 * This script:
 * 1. Deletes existing notification state and logs (cleanup)
 * 2. Sends telemetry data to trigger first notification
 * 3. Verifies Firebase nodes are created with correct data
 * 4. Tests status changes and interval-based notifications
 */

import { initializeFirebase, getDatabase } from "../config/firebase";
import { processTelemetryForNotification } from "../services/notification.service";
import { env } from "../config/env";

async function cleanNotificationTest(): Promise<void> {
  console.log("🧹 Clean Notification Flow Test\n");
  console.log("Configuration:");
  console.log(`  Device ID: ${env.DEVICE_ID}`);
  console.log(`  Notification Enabled: ${env.NOTIFICATION_ENABLED}`);
  console.log(`  Test Mode: ${env.NOTIFICATION_TEST_MODE}`);
  console.log(`  Environment: ${env.NODE_ENV}\n`);

  // Initialize Firebase
  initializeFirebase();
  const db = getDatabase();

  // Step 1: Clean up existing data
  console.log("=".repeat(60));
  console.log("Step 1: Cleaning up existing notification data\n");
  
  const stateRef = db.ref(`smart_trash_notification_state/${env.DEVICE_ID}`);
  const logsRef = db.ref(`smart_trash_notification_logs/${env.DEVICE_ID}`);

  try {
    await stateRef.remove();
    console.log("✅ Removed existing notification state");
  } catch (error) {
    console.log("ℹ️  No existing state to remove");
  }

  try {
    await logsRef.remove();
    console.log("✅ Removed existing notification logs");
  } catch (error) {
    console.log("ℹ️  No existing logs to remove");
  }

  console.log("\n✅ Cleanup complete\n");

  // Step 2: First notification - WARNING status
  console.log("=".repeat(60));
  console.log("Step 2: Sending first WARNING notification\n");

  await processTelemetryForNotification(env.DEVICE_ID, 75, 200);

  // Verify state was created
  let stateSnapshot = await stateRef.once("value");
  if (stateSnapshot.exists()) {
    console.log("\n✅ Notification state created:");
    console.log(JSON.stringify(stateSnapshot.val(), null, 2));
  } else {
    console.error("\n❌ State NOT created!");
  }

  // Verify log was created
  let logsSnapshot = await logsRef.once("value");
  if (logsSnapshot.exists()) {
    const logs = logsSnapshot.val();
    console.log(`\n✅ Notification log created: ${Object.keys(logs).length} entries`);
    Object.entries(logs).forEach(([key, log]: [string, any]) => {
      console.log(`\nLog ${key}:`);
      console.log(`  Status: ${log.status}`);
      console.log(`  Capacity: ${log.capacity}%, Gas: ${log.gas_ppm} ppm`);
      console.log(`  Sent At: ${log.sent_at}`);
      console.log(`  Recipients: ${log.recipients_count}`);
    });
  } else {
    console.error("\n❌ Log NOT created!");
  }

  // Step 3: Same status, within interval (should NOT send)
  console.log("\n" + "=".repeat(60));
  console.log("Step 3: Same WARNING status (should NOT send, within interval)\n");

  await processTelemetryForNotification(env.DEVICE_ID, 72, 250);

  logsSnapshot = await logsRef.once("value");
  const logsCount1 = logsSnapshot.exists() ? Object.keys(logsSnapshot.val()).length : 0;
  console.log(`\nCurrent log count: ${logsCount1} (should still be 1)`);

  // Step 4: Status change to DANGER (should send immediately)
  console.log("\n" + "=".repeat(60));
  console.log("Step 4: Status change to DANGER (should send immediately)\n");

  await processTelemetryForNotification(env.DEVICE_ID, 92, 350);

  stateSnapshot = await stateRef.once("value");
  if (stateSnapshot.exists()) {
    console.log("\n✅ Notification state updated:");
    console.log(JSON.stringify(stateSnapshot.val(), null, 2));
  }

  logsSnapshot = await logsRef.once("value");
  const logsCount2 = logsSnapshot.exists() ? Object.keys(logsSnapshot.val()).length : 0;
  console.log(`\nCurrent log count: ${logsCount2} (should be 2)`);

  if (logsCount2 === 2) {
    console.log("✅ Status change triggered new notification correctly");
  } else {
    console.error("❌ Status change did NOT trigger notification!");
  }

  // Step 5: Back to WARNING (should send immediately due to status change)
  console.log("\n" + "=".repeat(60));
  console.log("Step 5: Status change back to WARNING (should send immediately)\n");

  await processTelemetryForNotification(env.DEVICE_ID, 65, 450);

  logsSnapshot = await logsRef.once("value");
  const logsCount3 = logsSnapshot.exists() ? Object.keys(logsSnapshot.val()).length : 0;
  console.log(`\nCurrent log count: ${logsCount3} (should be 3)`);

  if (logsCount3 === 3) {
    console.log("✅ Status change back to WARNING triggered notification correctly");
  } else {
    console.error("❌ Status change did NOT trigger notification!");
  }

  // Final summary
  console.log("\n" + "=".repeat(60));
  console.log("📊 FINAL SUMMARY\n");

  stateSnapshot = await stateRef.once("value");
  console.log("Final State:");
  console.log(JSON.stringify(stateSnapshot.val(), null, 2));

  logsSnapshot = await logsRef.once("value");
  if (logsSnapshot.exists()) {
    const logs = logsSnapshot.val();
    console.log(`\n✅ Total notification logs: ${Object.keys(logs).length}`);
    
    console.log("\nAll notifications sent:");
    Object.entries(logs).forEach(([key, log]: [string, any], index) => {
      console.log(`\n${index + 1}. ${key}`);
      console.log(`   Status: ${log.status}`);
      console.log(`   Capacity: ${log.capacity}%, Gas: ${log.gas_ppm} ppm`);
      console.log(`   Sent At: ${log.sent_at}`);
      console.log(`   Message: ${log.message.substring(0, 50)}...`);
    });
  }

  console.log("\n" + "=".repeat(60));
  console.log("\n✅ Test completed!");
  console.log("\n📝 Verify in Firebase Console:");
  console.log("   URL: https://console.firebase.google.com/project/greenscan-188d8/database");
  console.log(`   Path 1: smart_trash_notification_state/${env.DEVICE_ID}`);
  console.log(`   Path 2: smart_trash_notification_logs/${env.DEVICE_ID}`);
  console.log("\n" + "=".repeat(60) + "\n");
}

// Run clean test
cleanNotificationTest()
  .then(() => {
    console.log("Test completed successfully");
    process.exit(0);
  })
  .catch((error) => {
    console.error("Test failed:", error);
    if (error instanceof Error) {
      console.error("Stack trace:", error.stack);
    }
    process.exit(1);
  });
