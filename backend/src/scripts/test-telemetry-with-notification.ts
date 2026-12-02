/**
 * Test script to simulate telemetry data and verify notification processing
 * 
 * This script:
 * 1. Directly calls processTelemetryForNotification
 * 2. Verifies that Firebase state and logs are created
 * 3. Tests with different sensor readings (SAFE, WARNING, DANGER)
 */

import { initializeFirebase, getDatabase } from "../config/firebase";
import { processTelemetryForNotification } from "../services/notification.service";
import { env } from "../config/env";

async function testTelemetryNotification(): Promise<void> {
  console.log("🧪 Testing Telemetry Notification Processing\n");
  console.log("Configuration:");
  console.log(`  Device ID: ${env.DEVICE_ID}`);
  console.log(`  Notification Enabled: ${env.NOTIFICATION_ENABLED}`);
  console.log(`  Test Mode: ${env.NOTIFICATION_TEST_MODE}`);
  console.log(`  Environment: ${env.NODE_ENV}\n`);

  // Initialize Firebase
  initializeFirebase();
  const db = getDatabase();

  // Test scenarios
  const scenarios = [
    {
      name: "SAFE status - Low capacity, low gas",
      capacity: 45,
      gas: 150,
      expectedStatus: "SAFE",
    },
    {
      name: "WARNING status - High capacity",
      capacity: 75,
      gas: 200,
      expectedStatus: "WARNING",
    },
    {
      name: "WARNING status - High gas",
      capacity: 50,
      gas: 500,
      expectedStatus: "WARNING",
    },
    {
      name: "DANGER status - Very high capacity",
      capacity: 90,
      gas: 300,
      expectedStatus: "DANGER",
    },
    {
      name: "DANGER status - Critical gas levels",
      capacity: 70,
      gas: 850,
      expectedStatus: "DANGER",
    },
  ];

  for (let i = 0; i < scenarios.length; i++) {
    const scenario = scenarios[i];
    console.log("=".repeat(60));
    console.log(`\n🧪 Test ${i + 1}/${scenarios.length}: ${scenario.name}`);
    console.log(`   Capacity: ${scenario.capacity}%, Gas: ${scenario.gas} ppm`);
    console.log(`   Expected Status: ${scenario.expectedStatus}\n`);

    try {
      // Process telemetry
      await processTelemetryForNotification(
        env.DEVICE_ID,
        scenario.capacity,
        scenario.gas
      );

      // Verify state was written
      const stateRef = db.ref(`smart_trash_notification_state/${env.DEVICE_ID}`);
      const stateSnapshot = await stateRef.once("value");
      
      if (stateSnapshot.exists()) {
        const state = stateSnapshot.val();
        console.log(`✅ State verified in Firebase:`);
        console.log(`   Current Status: ${state.current_status}`);
        console.log(`   Last Sent Status: ${state.last_sent_status || "None"}`);
        console.log(`   Last Sent At: ${state.last_sent_at || "Never"}`);
        console.log(`   Next Notification At: ${state.next_notification_at || "N/A"}`);
      } else {
        console.error(`❌ State not found in Firebase!`);
      }

      // Check logs count
      const logsRef = db.ref(`smart_trash_notification_logs/${env.DEVICE_ID}`);
      const logsSnapshot = await logsRef.once("value");
      
      if (logsSnapshot.exists()) {
        const logs = logsSnapshot.val();
        const logCount = Object.keys(logs).length;
        console.log(`✅ Notification logs exist: ${logCount} entries`);
      } else {
        console.log(`ℹ️  No notification logs yet (expected for SAFE status)`);
      }

      console.log(`\n✅ Test ${i + 1} completed successfully\n`);
    } catch (error) {
      console.error(`\n❌ Test ${i + 1} failed:`, error);
      if (error instanceof Error) {
        console.error(`   Stack trace:`, error.stack);
      }
    }

    // Wait a bit between scenarios
    if (i < scenarios.length - 1) {
      console.log("Waiting 2 seconds before next test...\n");
      await new Promise(resolve => setTimeout(resolve, 2000));
    }
  }

  console.log("=".repeat(60));
  console.log("\n📊 Final State Check\n");

  // Show final state
  const stateRef = db.ref(`smart_trash_notification_state/${env.DEVICE_ID}`);
  const stateSnapshot = await stateRef.once("value");
  
  if (stateSnapshot.exists()) {
    console.log("Final Notification State:");
    console.log(JSON.stringify(stateSnapshot.val(), null, 2));
  }

  // Show all logs
  const logsRef = db.ref(`smart_trash_notification_logs/${env.DEVICE_ID}`);
  const logsSnapshot = await logsRef.once("value");
  
  if (logsSnapshot.exists()) {
    const logs = logsSnapshot.val();
    console.log(`\nNotification Logs (${Object.keys(logs).length} entries):`);
    
    Object.entries(logs).forEach(([key, log]: [string, any], index) => {
      console.log(`\n${index + 1}. ${key}:`);
      console.log(`   Status: ${log.status}`);
      console.log(`   Capacity: ${log.capacity}%, Gas: ${log.gas_ppm} ppm`);
      console.log(`   Sent At: ${log.sent_at}`);
      console.log(`   Recipients: ${log.recipients_count}`);
      console.log(`   Fonnte Status: ${log.fonnte_status}`);
    });
  } else {
    console.log("\nNo notification logs found.");
  }

  console.log("\n" + "=".repeat(60));
  console.log("\n✅ All tests completed!");
  console.log("\n📝 Next steps:");
  console.log("   1. Open Firebase Console: https://console.firebase.google.com/project/greenscan-188d8/database");
  console.log("   2. Navigate to 'smart_trash_notification_state/BIN-001'");
  console.log("   3. Navigate to 'smart_trash_notification_logs/BIN-001'");
  console.log("   4. Verify entries exist and match the test results above");
  console.log("\n" + "=".repeat(60) + "\n");
}

// Run test
testTelemetryNotification()
  .then(() => {
    console.log("Test completed successfully");
    process.exit(0);
  })
  .catch((error) => {
    console.error("Test failed:", error);
    process.exit(1);
  });
