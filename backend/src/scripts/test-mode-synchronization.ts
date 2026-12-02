/**
 * Test Mode Synchronization between Backend Classification and Firebase Storage
 * 
 * This test verifies that:
 * 1. Backend correctly classifies sensor readings into modes
 * 2. Mode is written to Firebase along with sensor data
 * 3. Mode updates correctly when sensor readings change
 * 4. Old mode values don't persist after status changes
 */

import { initializeFirebase, getDatabase } from "../config/firebase";
import { saveTelemetryData } from "../services/telemetry.service";
import { determineSensorMode } from "../utils/sensor-status";
import { env } from "../config/env";

interface TestScenario {
  name: string;
  capacity: number;
  gas: number;
  expectedMode: "SAFE" | "WARNING" | "DANGER";
}

async function testModeSynchronization(): Promise<void> {
  console.log("🔄 Testing Mode Synchronization\n");
  console.log("Configuration:");
  console.log(`  Device ID: ${env.DEVICE_ID}`);
  console.log(`  Database: ${env.FIREBASE_DATABASE_URL}\n`);

  // Initialize Firebase
  initializeFirebase();
  const db = getDatabase();
  const binRef = db.ref(`smart_trash/${env.DEVICE_ID}`);

  // Test scenarios covering all three modes
  const scenarios: TestScenario[] = [
    {
      name: "SAFE - Low capacity, low gas",
      capacity: 20,
      gas: 80,
      expectedMode: "SAFE",
    },
    {
      name: "WARNING - High capacity (61-85%)",
      capacity: 75,
      gas: 150,
      expectedMode: "WARNING",
    },
    {
      name: "WARNING - High gas (301-700 ppm)",
      capacity: 40,
      gas: 500,
      expectedMode: "WARNING",
    },
    {
      name: "DANGER - Very high capacity (>85%)",
      capacity: 92,
      gas: 200,
      expectedMode: "DANGER",
    },
    {
      name: "DANGER - Critical gas levels (>700 ppm)",
      capacity: 55,
      gas: 850,
      expectedMode: "DANGER",
    },
    {
      name: "SAFE - Return to safe conditions",
      capacity: 30,
      gas: 120,
      expectedMode: "SAFE",
    },
  ];

  let passedTests = 0;
  let failedTests = 0;

  for (let i = 0; i < scenarios.length; i++) {
    const scenario = scenarios[i];
    console.log("=".repeat(60));
    console.log(`\n📊 Test ${i + 1}/${scenarios.length}: ${scenario.name}`);
    console.log(`   Capacity: ${scenario.capacity}%`);
    console.log(`   Gas: ${scenario.gas} ppm`);
    console.log(`   Expected Mode: ${scenario.expectedMode}\n`);

    try {
      // Step 1: Check classification logic
      const classifiedMode = determineSensorMode({
        kepenuhan_persen: scenario.capacity,
        gas_metana_ppm: scenario.gas,
      });

      if (classifiedMode !== scenario.expectedMode) {
        console.error(`❌ Classification mismatch!`);
        console.error(`   Expected: ${scenario.expectedMode}`);
        console.error(`   Got: ${classifiedMode}`);
        failedTests++;
        continue;
      }
      console.log(`✅ Classification correct: ${classifiedMode}`);

      // Step 2: Save telemetry data
      await saveTelemetryData({
        id_tempat_sampah: env.DEVICE_ID,
        kepenuhan_persen: scenario.capacity,
        gas_metana_ppm: scenario.gas,
        status_alarm: false,
      });

      // Step 3: Read back from Firebase
      const snapshot = await binRef.once("value");
      
      if (!snapshot.exists()) {
        console.error(`❌ No data found in Firebase!`);
        failedTests++;
        continue;
      }

      const firebaseData = snapshot.val();
      
      // Step 4: Verify all fields
      console.log("\n📱 Firebase data:");
      console.log(`   id_tempat_sampah: ${firebaseData.id_tempat_sampah}`);
      console.log(`   kepenuhan_persen: ${firebaseData.kepenuhan_persen}`);
      console.log(`   gas_metana_ppm: ${firebaseData.gas_metana_ppm}`);
      console.log(`   status_alarm: ${firebaseData.status_alarm}`);
      console.log(`   mode: ${firebaseData.mode}`);

      // Verify mode field exists and is correct
      if (!firebaseData.mode) {
        console.error(`\n❌ Mode field missing in Firebase!`);
        failedTests++;
        continue;
      }

      if (firebaseData.mode !== scenario.expectedMode) {
        console.error(`\n❌ Mode mismatch in Firebase!`);
        console.error(`   Expected: ${scenario.expectedMode}`);
        console.error(`   Got: ${firebaseData.mode}`);
        failedTests++;
        continue;
      }

      // Verify sensor data
      if (firebaseData.kepenuhan_persen !== scenario.capacity) {
        console.error(`\n❌ Capacity mismatch!`);
        failedTests++;
        continue;
      }

      if (firebaseData.gas_metana_ppm !== scenario.gas) {
        console.error(`\n❌ Gas mismatch!`);
        failedTests++;
        continue;
      }

      console.log(`\n✅ All fields verified correctly!`);
      passedTests++;

    } catch (error) {
      console.error(`\n❌ Test failed with error:`, error);
      if (error instanceof Error) {
        console.error(`   Stack trace:`, error.stack);
      }
      failedTests++;
    }

    // Wait before next test
    if (i < scenarios.length - 1) {
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
  }

  // Final summary
  console.log("\n" + "=".repeat(60));
  console.log("📊 TEST SUMMARY");
  console.log("=".repeat(60));
  console.log(`\nTotal Tests: ${scenarios.length}`);
  console.log(`✅ Passed: ${passedTests}`);
  console.log(`❌ Failed: ${failedTests}`);

  if (failedTests === 0) {
    console.log("\n🎉 ALL TESTS PASSED!");
    console.log("\n✅ Mode synchronization working correctly:");
    console.log("   • Backend classifies sensor readings correctly");
    console.log("   • Mode is written to Firebase");
    console.log("   • Frontend will receive correct mode");
    console.log("   • Old mode values are overwritten on status changes");
  } else {
    console.log("\n❌ SOME TESTS FAILED!");
    console.log("\n🔍 Check the errors above for details");
  }

  console.log("\n📝 Verify in Firebase Console:");
  console.log(`   URL: https://console.firebase.google.com/project/${env.FIREBASE_PROJECT_ID}/database`);
  console.log(`   Path: smart_trash/${env.DEVICE_ID}`);
  console.log(`   Expected fields: id_tempat_sampah, kepenuhan_persen, gas_metana_ppm, status_alarm, mode`);
  console.log("\n" + "=".repeat(60) + "\n");

  if (failedTests > 0) {
    process.exit(1);
  }
}

// Run test
testModeSynchronization()
  .then(() => {
    console.log("Test completed successfully");
    process.exit(0);
  })
  .catch((error) => {
    console.error("Test failed:", error);
    process.exit(1);
  });
