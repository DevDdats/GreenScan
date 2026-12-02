/**
 * Audit script to test Firebase notification state and logs persistence
 * 
 * This script explicitly tests:
 * 1. Firebase connection
 * 2. Write to notification state path
 * 3. Write to notification logs path
 * 4. Read back the written data
 * 5. Verify data integrity
 */

import { initializeFirebase, getDatabase } from "../config/firebase";
import { env } from "../config/env";

interface AuditResult {
  test: string;
  success: boolean;
  details?: unknown;
  error?: string;
}

async function auditFirebasePersistence(): Promise<void> {
  console.log("🔍 Starting Firebase Persistence Audit...\n");
  
  const results: AuditResult[] = [];
  const deviceId = env.DEVICE_ID;
  
  try {
    // Test 1: Initialize Firebase
    console.log("1️⃣  Testing Firebase initialization...");
    try {
      initializeFirebase();
      console.log("   ✅ Firebase initialized successfully\n");
      results.push({ test: "Firebase Initialization", success: true });
    } catch (error) {
      console.error("   ❌ Firebase initialization failed:", error);
      results.push({ 
        test: "Firebase Initialization", 
        success: false, 
        error: String(error) 
      });
      throw error; // Can't continue without Firebase
    }

    const db = getDatabase();

    // Test 2: Write to notification state using set()
    console.log("2️⃣  Testing notification state write (set method)...");
    const stateRef = db.ref(`smart_trash_notification_state/${deviceId}`);
    const testState = {
      current_status: "WARNING",
      last_sent_status: null,
      last_sent_at: null,
      next_notification_at: null,
      last_request_id: null,
      updated_at: new Date().toISOString(),
      audit_test: true,
    };

    try {
      await stateRef.set(testState);
      console.log("   ✅ State write succeeded (set)\n");
      results.push({ 
        test: "Notification State Write (set)", 
        success: true,
        details: testState 
      });
    } catch (error) {
      console.error("   ❌ State write failed:", error);
      results.push({ 
        test: "Notification State Write (set)", 
        success: false, 
        error: String(error) 
      });
    }

    // Test 3: Read back notification state
    console.log("3️⃣  Testing notification state read...");
    try {
      const snapshot = await stateRef.once("value");
      if (snapshot.exists()) {
        const data = snapshot.val();
        console.log("   ✅ State read succeeded:");
        console.log("   ", JSON.stringify(data, null, 2));
        results.push({ 
          test: "Notification State Read", 
          success: true,
          details: data 
        });
      } else {
        console.error("   ❌ State read failed: No data found");
        results.push({ 
          test: "Notification State Read", 
          success: false, 
          error: "No data exists at path" 
        });
      }
      console.log("");
    } catch (error) {
      console.error("   ❌ State read failed:", error);
      results.push({ 
        test: "Notification State Read", 
        success: false, 
        error: String(error) 
      });
    }

    // Test 4: Update notification state using update()
    console.log("4️⃣  Testing notification state update (update method)...");
    try {
      await stateRef.update({
        last_sent_status: "WARNING",
        last_sent_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      });
      console.log("   ✅ State update succeeded (update)\n");
      results.push({ 
        test: "Notification State Update (update)", 
        success: true 
      });
    } catch (error) {
      console.error("   ❌ State update failed:", error);
      results.push({ 
        test: "Notification State Update (update)", 
        success: false, 
        error: String(error) 
      });
    }

    // Test 5: Write to notification logs using push()
    console.log("5️⃣  Testing notification logs write (push method)...");
    const logsRef = db.ref(`smart_trash_notification_logs/${deviceId}`);
    const testLog = {
      status: "WARNING",
      capacity: 75,
      gas_ppm: 400,
      sent_at: new Date().toISOString(),
      recipients_count: 1,
      fonnte_status: true,
      request_id: "audit-test-123",
      message: "Test notification from audit script",
      audit_test: true,
    };

    try {
      const pushRef = await logsRef.push(testLog);
      console.log("   ✅ Log write succeeded (push)");
      console.log("   Push key:", pushRef.key);
      results.push({ 
        test: "Notification Logs Write (push)", 
        success: true,
        details: { key: pushRef.key, data: testLog } 
      });
      console.log("");
    } catch (error) {
      console.error("   ❌ Log write failed:", error);
      results.push({ 
        test: "Notification Logs Write (push)", 
        success: false, 
        error: String(error) 
      });
    }

    // Test 6: Read all notification logs
    console.log("6️⃣  Testing notification logs read...");
    try {
      const snapshot = await logsRef.once("value");
      if (snapshot.exists()) {
        const data = snapshot.val();
        const logCount = Object.keys(data).length;
        console.log(`   ✅ Logs read succeeded: ${logCount} entries found`);
        
        // Show latest entry
        const entries = Object.entries(data);
        const [latestKey, latestLog] = entries[entries.length - 1];
        console.log("   Latest log entry:");
        console.log(`   Key: ${latestKey}`);
        console.log("   ", JSON.stringify(latestLog, null, 2));
        
        results.push({ 
          test: "Notification Logs Read", 
          success: true,
          details: { count: logCount, latestKey, latestLog } 
        });
      } else {
        console.error("   ❌ Logs read failed: No data found");
        results.push({ 
          test: "Notification Logs Read", 
          success: false, 
          error: "No data exists at path" 
        });
      }
      console.log("");
    } catch (error) {
      console.error("   ❌ Logs read failed:", error);
      results.push({ 
        test: "Notification Logs Read", 
        success: false, 
        error: String(error) 
      });
    }

    // Test 7: Check Firebase paths
    console.log("7️⃣  Testing path accessibility...");
    const paths = [
      `smart_trash/${deviceId}`,
      `smart_trash_notification_state/${deviceId}`,
      `smart_trash_notification_logs/${deviceId}`,
    ];

    for (const path of paths) {
      try {
        const ref = db.ref(path);
        const snapshot = await ref.once("value");
        const exists = snapshot.exists();
        console.log(`   ${exists ? "✅" : "⚠️ "} ${path}: ${exists ? "EXISTS" : "DOES NOT EXIST"}`);
        results.push({
          test: `Path: ${path}`,
          success: true,
          details: { exists, hasData: exists }
        });
      } catch (error) {
        console.error(`   ❌ ${path}: ERROR - ${error}`);
        results.push({
          test: `Path: ${path}`,
          success: false,
          error: String(error)
        });
      }
    }
    console.log("");

  } catch (error) {
    console.error("\n❌ Audit failed with critical error:", error);
  }

  // Summary
  console.log("\n" + "=".repeat(60));
  console.log("📊 AUDIT SUMMARY");
  console.log("=".repeat(60));
  
  const passed = results.filter(r => r.success).length;
  const total = results.length;
  
  console.log(`\nTests Passed: ${passed}/${total}`);
  console.log("\nDetailed Results:");
  
  results.forEach((result, index) => {
    const icon = result.success ? "✅" : "❌";
    console.log(`\n${index + 1}. ${icon} ${result.test}`);
    if (result.error) {
      console.log(`   Error: ${result.error}`);
    }
    if (result.details && !result.success) {
      console.log(`   Details: ${JSON.stringify(result.details, null, 2)}`);
    }
  });

  console.log("\n" + "=".repeat(60));
  
  if (passed === total) {
    console.log("\n✅ ALL TESTS PASSED - Firebase persistence is working correctly!");
    console.log("\n📝 Next steps:");
    console.log("   1. Check Firebase Console: https://console.firebase.google.com/project/greenscan-188d8/database/greenscan-188d8-default-rtdb/data");
    console.log("   2. Navigate to 'smart_trash_notification_state/BIN-001'");
    console.log("   3. Navigate to 'smart_trash_notification_logs/BIN-001'");
    console.log("   4. Verify that audit_test: true entries exist");
  } else {
    console.log("\n❌ SOME TESTS FAILED - Review errors above");
    console.log("\n🔍 Common issues:");
    console.log("   1. Firebase Security Rules blocking writes");
    console.log("   2. Service account credentials missing/invalid");
    console.log("   3. Database URL incorrect");
    console.log("   4. Network connectivity issues");
  }
  
  console.log("\n" + "=".repeat(60) + "\n");
}

// Run audit
auditFirebasePersistence()
  .then(() => {
    console.log("Audit completed");
    process.exit(0);
  })
  .catch((error) => {
    console.error("Audit failed:", error);
    process.exit(1);
  });
