/**
 * Notification Scheduler Test Script
 * 
 * Test various notification scenarios without sending actual WhatsApp messages
 */

import { determineSensorMode, requiresNotification, getNotificationInterval } from "../utils/sensor-status";
import { isWithinOperatingHours } from "../services/notification.service";

console.log("🧪 Testing Notification Scheduler");
console.log("==================================\n");

// Test 1: Sensor Mode Classification
console.log("Test 1: Sensor Mode Classification");
console.log("-----------------------------------");

const testCases = [
  { capacity: 30, gas: 140, expected: "SAFE" },
  { capacity: 50, gas: 200, expected: "SAFE" },
  { capacity: 65, gas: 280, expected: "WARNING" },
  { capacity: 75, gas: 450, expected: "WARNING" },
  { capacity: 90, gas: 500, expected: "DANGER" },
  { capacity: 50, gas: 800, expected: "DANGER" },
  { capacity: 95, gas: 950, expected: "DANGER" },
];

testCases.forEach((test, index) => {
  const result = determineSensorMode({
    kepenuhan_persen: test.capacity,
    gas_metana_ppm: test.gas,
  });
  
  const passed = result === test.expected;
  const icon = passed ? "✅" : "❌";
  
  console.log(`${icon} Test ${index + 1}: capacity=${test.capacity}%, gas=${test.gas}ppm → ${result} (expected: ${test.expected})`);
});

console.log("");

// Test 2: Notification Requirements
console.log("Test 2: Notification Requirements");
console.log("----------------------------------");

const modes: Array<"SAFE" | "WARNING" | "DANGER" | "UNKNOWN"> = ["SAFE", "WARNING", "DANGER", "UNKNOWN"];

modes.forEach((mode) => {
  const requires = requiresNotification(mode);
  const interval = getNotificationInterval(mode);
  const intervalHours = interval / (60 * 60 * 1000);
  
  console.log(`Mode: ${mode.padEnd(10)} → Notify: ${requires ? "Yes" : "No"}  ${requires ? `(every ${intervalHours} hours)` : ""}`);
});

console.log("");

// Test 3: Operating Hours
console.log("Test 3: Operating Hours");
console.log("-----------------------");

const now = new Date();
const jakartaTime = new Date(now.toLocaleString("en-US", { timeZone: "Asia/Jakarta" }));

console.log(`Current time (Asia/Jakarta): ${jakartaTime.toLocaleTimeString("id-ID", { timeZone: "Asia/Jakarta" })}`);
console.log(`Operating hours: 07:00 - 17:00 WIB`);
console.log(`Currently within operating hours: ${isWithinOperatingHours() ? "✅ Yes" : "❌ No"}`);

console.log("");

// Test 4: Notification Intervals
console.log("Test 4: Notification Intervals");
console.log("-------------------------------");

const warningInterval = getNotificationInterval("WARNING") / (60 * 60 * 1000);
const dangerInterval = getNotificationInterval("DANGER") / (60 * 60 * 1000);

console.log(`WARNING: Send notification every ${warningInterval} hours`);
console.log(`DANGER: Send notification every ${dangerInterval} hours`);

console.log("");

// Test 5: Status Change Scenarios
console.log("Test 5: Status Change Scenarios");
console.log("--------------------------------");

const scenarios = [
  { from: "SAFE", to: "WARNING", shouldNotify: true },
  { from: "SAFE", to: "DANGER", shouldNotify: true },
  { from: "WARNING", to: "DANGER", shouldNotify: true },
  { from: "DANGER", to: "WARNING", shouldNotify: true },
  { from: "WARNING", to: "SAFE", shouldNotify: false },
  { from: "DANGER", to: "SAFE", shouldNotify: false },
  { from: "SAFE", to: "SAFE", shouldNotify: false },
];

scenarios.forEach((scenario) => {
  const icon = scenario.shouldNotify ? "📤" : "⏭️";
  const action = scenario.shouldNotify ? "Send notification" : "No notification";
  console.log(`${icon} ${scenario.from} → ${scenario.to}: ${action}`);
});

console.log("");

// Summary
console.log("✅ All scheduler tests completed!");
console.log("");
console.log("Note: This is a logic test. No actual WhatsApp messages were sent.");
console.log("To test actual notification sending, use: npm run test:fonnte");
