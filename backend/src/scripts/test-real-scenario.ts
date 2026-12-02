/**
 * Test with real scenario data provided by user
 * 
 * User sent telemetry:
 * {
 *   "id_tempat_sampah": "BIN-001",
 *   "kepenuhan_persen": 20,
 *   "gas_metana_ppm": 80,
 *   "status_alarm": false
 * }
 * 
 * Expected result:
 * - Mode should be "SAFE" (capacity 20% <= 60%, gas 80 ppm <= 300 ppm)
 * - Firebase should update to show mode: "SAFE" (lowercase for Firebase, but backend uses UPPERCASE)
 * - Frontend should display green banner, AMAN badge, NORMAL gas status
 */

import { initializeFirebase, getDatabase } from "../config/firebase";
import { saveTelemetryData } from "../services/telemetry.service";
import { env } from "../config/env";

async function testRealScenario(): Promise<void> {
  console.log("🔬 Testing Real User Scenario\n");
  console.log("User Telemetry Data:");
  console.log("  Capacity: 20%");
  console.log("  Gas: 80 ppm");
  console.log("  Alarm: false");
  console.log("  Expected Mode: SAFE\n");

  // Initialize Firebase
  initializeFirebase();
  const db = getDatabase();
  const binRef = db.ref(`smart_trash/${env.DEVICE_ID}`);

  // Save the exact telemetry data user sent
  console.log("📤 Sending telemetry to backend...\n");
  
  await saveTelemetryData({
    id_tempat_sampah: env.DEVICE_ID,
    kepenuhan_persen: 20,
    gas_metana_ppm: 80,
    status_alarm: false,
  });

  console.log("✅ Telemetry saved\n");

  // Read back from Firebase
  console.log("📥 Reading from Firebase...\n");
  const snapshot = await binRef.once("value");

  if (!snapshot.exists()) {
    console.error("❌ ERROR: No data in Firebase!");
    process.exit(1);
  }

  const firebaseData = snapshot.val();

  console.log("Firebase Data:");
  console.log(JSON.stringify(firebaseData, null, 2));
  console.log("");

  // Verify expected results
  console.log("=".repeat(60));
  console.log("VERIFICATION");
  console.log("=".repeat(60));

  const checks = [
    {
      name: "Mode field exists",
      pass: firebaseData.mode !== undefined,
      value: firebaseData.mode || "MISSING",
    },
    {
      name: "Mode is SAFE",
      pass: firebaseData.mode === "SAFE",
      value: firebaseData.mode,
    },
    {
      name: "Capacity is 20%",
      pass: firebaseData.kepenuhan_persen === 20,
      value: firebaseData.kepenuhan_persen,
    },
    {
      name: "Gas is 80 ppm",
      pass: firebaseData.gas_metana_ppm === 80,
      value: firebaseData.gas_metana_ppm,
    },
    {
      name: "Alarm is false",
      pass: firebaseData.status_alarm === false,
      value: firebaseData.status_alarm,
    },
  ];

  let allPassed = true;

  checks.forEach((check) => {
    const icon = check.pass ? "✅" : "❌";
    console.log(`${icon} ${check.name}: ${check.value}`);
    if (!check.pass) allPassed = false;
  });

  console.log("\n" + "=".repeat(60));

  if (allPassed) {
    console.log("\n🎉 SUCCESS! All checks passed!");
    console.log("\n📱 Frontend should now display:");
    console.log("   • Banner: KONDISI AMAN (green background)");
    console.log("   • Capacity Badge: AMAN");
    console.log("   • Gas Status: NORMAL");
    console.log("   • Capacity Value: 20%");
    console.log("   • Gas Value: 80 ppm");
    console.log("\n✅ The old 'danger' mode has been overwritten with 'SAFE'");
  } else {
    console.log("\n❌ FAILED! Some checks did not pass");
    process.exit(1);
  }

  console.log("\n" + "=".repeat(60));
  console.log("\n📝 Verify in Firebase Console:");
  console.log(`   URL: https://console.firebase.google.com/project/${env.FIREBASE_PROJECT_ID}/database`);
  console.log(`   Path: smart_trash/${env.DEVICE_ID}`);
  console.log(`   Look for: mode = "SAFE"`);
  console.log("\n" + "=".repeat(60) + "\n");
}

// Run test
testRealScenario()
  .then(() => {
    console.log("Test completed successfully");
    process.exit(0);
  })
  .catch((error) => {
    console.error("Test failed:", error);
    process.exit(1);
  });
