import dotenv from "dotenv";
import { z } from "zod";

// Load environment variables
dotenv.config();

// Environment variable schema
const envSchema = z.object({
  PORT: z.string().default("3001"),
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  
  DEVICE_ID: z.string().min(1, "DEVICE_ID is required"),
  DEVICE_API_KEY: z.string().min(1, "DEVICE_API_KEY is required"),
  
  FIREBASE_PROJECT_ID: z.string().min(1, "FIREBASE_PROJECT_ID is required"),
  FIREBASE_DATABASE_URL: z.string().url("FIREBASE_DATABASE_URL must be a valid URL"),
  GOOGLE_APPLICATION_CREDENTIALS: z.string().min(1, "GOOGLE_APPLICATION_CREDENTIALS is required"),
  
  // Fonnte WhatsApp API Configuration
  FONNTE_TOKEN: z.string().min(1, "FONNTE_TOKEN is required"),
  FONNTE_TARGET: z.string().min(1, "FONNTE_TARGET is required (one or more phone numbers separated by comma)"),
  FONNTE_COUNTRY_CODE: z.string().default("62"),
  
  // Notification Scheduler
  NOTIFICATION_ENABLED: z.string().default("false"),
  NOTIFICATION_TEST_MODE: z.string().default("false"),
});

// Validate environment variables
function validateEnv() {
  try {
    const env = envSchema.parse(process.env);
    return env;
  } catch (error) {
    if (error instanceof z.ZodError) {
      console.error("❌ Environment validation failed:");
      error.errors.forEach((err) => {
        console.error(`  - ${err.path.join(".")}: ${err.message}`);
      });
      process.exit(1);
    }
    throw error;
  }
}

export const env = validateEnv();
