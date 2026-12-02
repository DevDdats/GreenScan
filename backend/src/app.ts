import express, { Request, Response } from "express";
import telemetryRoutes from "./routes/telemetry.routes";

const app = express();

// Middleware
app.use(express.json({ limit: "1mb" })); // Limit JSON payload size

// Health check endpoint
app.get("/health", (_req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    message: "GreenScan Backend is running",
  });
});

// API routes
app.use("/api/v1", telemetryRoutes);

// 404 handler
app.use((_req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    error: "Endpoint not found",
  });
});

export default app;
