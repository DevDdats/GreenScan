import { Request, Response, NextFunction } from "express";
import crypto from "crypto";
import { env } from "../config/env";

/**
 * Device authentication middleware
 * Validates x-device-token header using timing-safe comparison
 */
export function deviceAuthMiddleware(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const token = req.headers["x-device-token"];

  // Check if token is provided
  if (!token || typeof token !== "string") {
    res.status(401).json({
      success: false,
      error: "Unauthorized: Device token is required",
    });
    return;
  }

  // Timing-safe token comparison
  try {
    const expectedToken = Buffer.from(env.DEVICE_API_KEY, "utf-8");
    const providedToken = Buffer.from(token, "utf-8");

    // Both buffers must have the same length for timingSafeEqual
    if (expectedToken.length !== providedToken.length) {
      res.status(401).json({
        success: false,
        error: "Unauthorized: Invalid device token",
      });
      return;
    }

    const isValid = crypto.timingSafeEqual(expectedToken, providedToken);

    if (!isValid) {
      res.status(401).json({
        success: false,
        error: "Unauthorized: Invalid device token",
      });
      return;
    }

    // Token is valid, proceed to next middleware
    next();
  } catch (error) {
    console.error("Device authentication error:", error);
    res.status(500).json({
      success: false,
      error: "Internal server error during authentication",
    });
  }
}
