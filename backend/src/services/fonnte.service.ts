import { env } from "../config/env";

/**
 * Fonnte API Response
 */
interface FonnteResponse {
  status: boolean;
  message?: string;
  detail?: string;
  id?: string;
  data?: {
    id: string;
    status: string;
    // Other fields may exist
  }[];
}

/**
 * Parse multiple phone numbers from comma-separated string
 * Remove whitespace and validate format
 */
function parseTargetNumbers(targetString: string): string[] {
  return targetString
    .split(",")
    .map((num) => num.trim())
    .filter((num) => num.length > 0);
}

/**
 * Send WhatsApp message via Fonnte API
 * Supports multiple recipients
 * 
 * @param message - Message content to send
 * @returns Promise<FonnteResponse>
 */
export async function sendWhatsAppMessage(message: string): Promise<FonnteResponse> {
  const API_URL = "https://api.fonnte.com/send";
  
  // Parse target numbers
  const targetNumbers = parseTargetNumbers(env.FONNTE_TARGET);
  
  if (targetNumbers.length === 0) {
    throw new Error("No valid target numbers configured");
  }

  // Prepare form data
  const formData = new FormData();
  formData.append("target", targetNumbers.join(",")); // Multiple recipients separated by comma
  formData.append("message", message);
  formData.append("countryCode", env.FONNTE_COUNTRY_CODE);

  try {
    console.log(`📱 Sending WhatsApp message to ${targetNumbers.length} recipient(s)...`);
    
    const response = await fetch(API_URL, {
      method: "POST",
      headers: {
        Authorization: env.FONNTE_TOKEN, // No "Bearer" prefix
      },
      body: formData,
    });

    const data = (await response.json()) as FonnteResponse;

    // Check if response is successful
    if (!response.ok) {
      console.error("❌ Fonnte API error:", {
        status: response.status,
        statusText: response.statusText,
        response: data,
      });
      throw new Error(`Fonnte API error: ${data.message || response.statusText}`);
    }

    // Check Fonnte status field
    if (!data.status) {
      console.error("❌ Fonnte returned error:", data.message || data.detail);
      
      // Handle specific error cases
      if (data.message?.includes("device")) {
        throw new Error("Device disconnected or not ready");
      } else if (data.message?.includes("token") || data.message?.includes("unauthorized")) {
        throw new Error("Invalid Fonnte token");
      } else if (data.message?.includes("quota") || data.message?.includes("limit")) {
        throw new Error("Quota exhausted or rate limit exceeded");
      }
      
      throw new Error(data.message || data.detail || "Unknown Fonnte error");
    }

    // Success
    console.log("✅ WhatsApp message sent successfully");
    console.log(`   Request ID: ${data.id || "N/A"}`);
    console.log(`   Recipients: ${targetNumbers.length}`);
    
    // Note: Message may still be in queue, not necessarily delivered yet
    if (data.data && Array.isArray(data.data)) {
      data.data.forEach((item, index) => {
        console.log(`   [${index + 1}] Status: ${item.status || "queued"}`);
      });
    }

    return data;
  } catch (error) {
    // Network or other errors
    if (error instanceof Error) {
      console.error("❌ Failed to send WhatsApp message:", error.message);
      throw error;
    }
    
    console.error("❌ Unknown error sending WhatsApp message:", error);
    throw new Error("Failed to send WhatsApp message");
  }
}

/**
 * Get configured target numbers (for logging/debugging)
 * Returns count only, not actual numbers (for security)
 */
export function getTargetCount(): number {
  const targetNumbers = parseTargetNumbers(env.FONNTE_TARGET);
  return targetNumbers.length;
}
