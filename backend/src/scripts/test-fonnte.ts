/**
 * Fonnte WhatsApp Integration Test Script
 * 
 * Usage: npm run test:fonnte
 * 
 * This script tests the Fonnte WhatsApp API integration
 * by sending a test message to all configured recipients.
 */

import { sendWhatsAppMessage, getTargetCount } from "../services/fonnte.service";
import { env } from "../config/env";

const TEST_MESSAGE = `Halo! Ini adalah pesan pengujian dari GreenScan.

Integrasi WhatsApp GreenScan berhasil dikonfigurasi.

Pesan ini merupakan pengujian sistem notifikasi.`;

async function testFonnte() {
  console.log("🧪 Testing Fonnte WhatsApp Integration");
  console.log("=====================================\n");

  // Show configuration (without exposing token)
  console.log("Configuration:");
  console.log(`  Recipients configured: ${getTargetCount()}`);
  console.log(`  Country code: ${env.FONNTE_COUNTRY_CODE}`);
  console.log(`  Token: ${env.FONNTE_TOKEN.substring(0, 8)}...`);
  console.log("");

  try {
    // Send test message
    console.log("Sending test message...\n");
    const response = await sendWhatsAppMessage(TEST_MESSAGE);

    console.log("\n✅ Test completed successfully!");
    console.log("\nResponse:");
    console.log(`  Status: ${response.status}`);
    console.log(`  Message: ${response.message || "N/A"}`);
    console.log(`  Request ID: ${response.id || "N/A"}`);
    
    if (response.data && Array.isArray(response.data)) {
      console.log(`  Messages processed: ${response.data.length}`);
    }

    console.log("\n⚠️  Note: Message may be in queue. Check WhatsApp to confirm delivery.");
    
    process.exit(0);
  } catch (error) {
    console.error("\n❌ Test failed!");
    
    if (error instanceof Error) {
      console.error(`Error: ${error.message}`);
    } else {
      console.error("Unknown error occurred");
    }
    
    console.log("\nTroubleshooting:");
    console.log("  1. Verify FONNTE_TOKEN is correct");
    console.log("  2. Check if device is connected in Fonnte dashboard");
    console.log("  3. Verify FONNTE_TARGET contains valid phone numbers");
    console.log("  4. Check if quota is available");
    
    process.exit(1);
  }
}

// Run test
testFonnte();
