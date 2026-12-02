import app from "./app";
import { env } from "./config/env";
import { initializeFirebase } from "./config/firebase";

// Initialize Firebase Admin SDK
try {
  initializeFirebase();
} catch (error) {
  console.error("Failed to start server: Firebase initialization error");
  process.exit(1);
}

// Start Express server
const PORT = parseInt(env.PORT, 10);

app.listen(PORT, () => {
  console.log("🚀 GreenScan Backend Server Started");
  console.log(`   Environment: ${env.NODE_ENV}`);
  console.log(`   Port: ${PORT}`);
  console.log(`   Device ID: ${env.DEVICE_ID}`);
  console.log(`   Health Check: http://localhost:${PORT}/health`);
  console.log(`   Telemetry Endpoint: http://localhost:${PORT}/api/v1/telemetry`);
});
