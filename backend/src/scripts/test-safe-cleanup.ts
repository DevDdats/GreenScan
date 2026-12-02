/**
 * Test SAFE Status Cleanup
 * 
 * Verifies that when sensor status changes to SAFE:
 * 1. current_status is updated to SAFE
 * 2. next_notification_at is removed (set to null)
 * 3. last_sent_status, last_sent_at, last_request_id are preserved
 */

import { initializeFirebase, getDatabase } from "../config/firebase";
import { processTelemetryForNotification } from "../services/notification.service";
import { env } from "../config/env";

async function testSafeCleanup(): Promise<void> {
  console.log("🧪 Testing SAFE Status Cleanup\n");

  // Initialize Firebase
  initializeFirebase();
  const db = getDatabase();
  const stateRef = db.ref(`smart_trash_notification_state/${env.DEVICE_ID}`);
  const logsRef = db.ref(`smart_trash_notification_logs/${env.DEVICE_ID}`);

  // Clean up for fresh test
  console.log("🧹 Cleaning up...");
  await stateRef.remove();
  await logsRef.remove();
  console.log("✅ Cleanup complete\n");

  // Step 1: Send DANGER notification to create state with next_notification_at
  console.log("=".repeat(60));
  console.log("Step 1: Create DANGER state with next_notification_at");
  console.log("=".repeat(60));

  await processTelemetryForNotification(env.DEVICE_ID, 92, 800);

  let snapshot = await stateRef.once("value");
  let state = snapshot.val();

  console.log("\n📊 State after DANGER:");
  console.log(JSON.stringify(state, null, 2));

  if (!state.next_notification_at) {
    console.error("\n❌ ERROR: next_notification_at should exist for DANGER");
    process.exit(1);
  }

  console.log("\n✅ Verified: next_notification_at exists for DANGER");
  console.log(`   Value: ${state.next_notification_at}`);

  // Step 2: Change to SAFE status
  console.log("\n" + "=".repeat(60));
  console.log("Step 2: Change status to SAFE");
  console.log("=".repeat(60));

  await processTelemetryForNotification(env.DEVICE_ID, 20, 80);

  snapshot = await stateRef.once("value");
  state = snapshot.val();

  console.log("\n📊 State after SAFE:");
  console.log(JSON.stringify(state, null, 2));

  // Verification
  console.log("\n" + "=".repeat(60));
  console.log("VERIFICATION");
  console.log("=".repeat(60));

  const checks = [
    {
      name: "current_status is SAFE",
      pass: state.current_status === "SAFE",
      actual: state.current_status,
    },
    {
      name: "next_notification_at is removed",
      pass: state.next_notification_at === null || state.next_notification_at === undefined,
      actual: state.next_notification_at === null || state.next_notification_at === undefined ? "removed" : state.next_notification_at,
    },
    {
      name: "last_sent_status is preserved",
      pass: state.last_sent_status === "DANGER",
      actual: state.last_sent_status,
    },
    {
      name: "last_sent_at is preserved",
      pass: state.last_sent_at !== null && state.last_sent_at !== undefined,
      actual: state.last_sent_at ? "exists" : "missing",
    },
    {
      name: "last_request_id is preserved",
      pass: state.last_request_id !== null && state.last_request_id !== undefined,
      actual: state.last_request_id ? "exists" : "missing",
    },
    {
      name: "updated_at is current",
      pass: state.updated_at !== null && state.updated_at !== undefined,
      actual: state.updated_at ? "exists" : "missing",
    },
  ];

  let allPassed = true;

  checks.forEach((check) => {
    const icon = check.pass ? "✅" : "❌";
    console.log(`${icon} ${check.name}: ${check.actual}`);
    if (!check.pass) allPassed = false;
  });

  console.log("\n" + "=".repeat(60));

  if (allPassed) {
    console.log("\n🎉 SUCCESS!");
    console.log("\n✅ Verified behavior:");
    console.log("   • current_status updated to SAFE");
    console.log("   • next_notification_at removed from Firebase");
    console.log("   • Historical data preserved (last_sent_status, last_sent_at, last_request_id)");
    console.log("\n📱 Expected behavior:");
    console.log("   • No scheduled notification for SAFE status");
    console.log("   • Next notification will only trigger on WARNING/DANGER");
    console.log("   • Firebase Console shows next_notification_at field absent");
  } else {
    console.log("\n❌ FAILED! Some checks did not pass");
    process.exit(1);
  }

  console.log("\n" + "=".repeat(60));
  console.log("\n📝 Verify in Firebase Console:");
  console.log(`   URL: https://console.firebase.google.com/project/${env.FIREBASE_PROJECT_ID}/database`);
  console.log(`   Path: smart_trash_notification_state/${env.DEVICE_ID}`);
  console.log(`   Expected: next_notification_at field should be absent (removed by Firebase)`);
  console.log("\n" + "=".repeat(60) + "\n");

  // Additional test: Verify WARNING/DANGER still set next_notification_at
  console.log("=".repeat(60));
  console.log("Additional Test: Verify WARNING sets next_notification_at");
  console.log("=".repeat(60));

  await processTelemetryForNotification(env.DEVICE_ID, 75, 300);

  snapshot = await stateRef.once("value");
  state = snapshot.val();

  if (state.next_notification_at === null) {
    console.error("\n❌ ERROR: next_notification_at should be set for WARNING");
    process.exit(1);
  }

  console.log("\n✅ Verified: next_notification_at is set for WARNING");
  console.log(`   Value: ${state.next_notification_at}`);

  console.log("\n" + "=".repeat(60));
  console.log("🎉 ALL TESTS PASSED!");
  console.log("=".repeat(60) + "\n");
}

// Run test
testSafeCleanup()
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
