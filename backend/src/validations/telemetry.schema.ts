import { z } from "zod";

/**
 * Telemetry payload schema
 * Must match Firebase structure used by frontend
 */
export const telemetrySchema = z.object({
  id_tempat_sampah: z.string().min(1, "ID tempat sampah is required"),
  kepenuhan_persen: z
    .number()
    .min(0, "Kepenuhan must be at least 0")
    .max(100, "Kepenuhan must be at most 100"),
  gas_metana_ppm: z
    .number()
    .min(0, "Gas metana PPM must be at least 0")
    .nullable(),
  status_alarm: z.boolean(),
});

export type TelemetryPayload = z.infer<typeof telemetrySchema>;
