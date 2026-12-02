import { Request, Response } from "express";
import { telemetrySchema } from "../validations/telemetry.schema";
import { saveTelemetryData } from "../services/telemetry.service";
import { processTelemetryForNotification } from "../services/notification.service";
import { env } from "../config/env";
import { ZodError } from "zod";

/**
 * Handle telemetry data from ESP32
 */
export async function handleTelemetry(req: Request, res: Response): Promise<void> {
  try {
    // Validate payload with Zod
    const payload = telemetrySchema.parse(req.body);

    // Verify device ID matches expected value
    if (payload.id_tempat_sampah !== env.DEVICE_ID) {
      res.status(403).json({
        success: false,
        error: `Forbidden: Device ID mismatch. Expected ${env.DEVICE_ID}`,
      });
      return;
    }

    // Save to Firebase Realtime Database
    await saveTelemetryData(payload);

    // Process notification (non-blocking, runs in background)
    // Don't await to avoid blocking response
    if (env.NOTIFICATION_ENABLED === "true") {
      console.log(`🔔 Notification processing enabled, triggering background task...`);
      processTelemetryForNotification(
        payload.id_tempat_sampah,
        payload.kepenuhan_persen,
        payload.gas_metana_ppm
      ).catch((error) => {
        // Log error but don't fail the telemetry request
        console.error("❌ Background notification processing failed:", error);
        if (error instanceof Error) {
          console.error("   Stack trace:", error.stack);
        }
      });
    } else {
      console.log(`⏭️  Notification processing disabled (NOTIFICATION_ENABLED=${env.NOTIFICATION_ENABLED})`);
    }

    // Success response
    res.status(200).json({
      success: true,
      message: "Telemetry data received and saved",
      data: {
        bin_id: payload.id_tempat_sampah,
        capacity: payload.kepenuhan_persen,
        gas: payload.gas_metana_ppm,
        alarm: payload.status_alarm,
      },
    });
  } catch (error) {
    // Validation error
    if (error instanceof ZodError) {
      res.status(400).json({
        success: false,
        error: "Validation failed",
        details: error.errors.map((err) => ({
          field: err.path.join("."),
          message: err.message,
        })),
      });
      return;
    }

    // Firebase or other errors
    console.error("Error handling telemetry:", error);
    res.status(500).json({
      success: false,
      error: "Internal server error while processing telemetry data",
    });
  }
}
