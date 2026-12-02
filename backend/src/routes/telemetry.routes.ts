import { Router } from "express";
import { handleTelemetry } from "../controllers/telemetry.controller";
import { deviceAuthMiddleware } from "../middleware/device-auth.middleware";

const router = Router();

/**
 * POST /api/v1/telemetry
 * Receive sensor data from ESP32
 * 
 * Headers:
 *   x-device-token: Device authentication token
 * 
 * Body:
 *   {
 *     "id_tempat_sampah": "BIN-001",
 *     "kepenuhan_persen": 50,
 *     "gas_metana_ppm": 300,
 *     "status_alarm": false
 *   }
 */
router.post("/telemetry", deviceAuthMiddleware, handleTelemetry);

export default router;
