import { prisma } from "../db";
import { publishUserNotification } from "./ably.service";

// Persona verification status types
export type PersonaStatus = "pending" | "approved" | "rejected" | "needs_review";

// Mock Persona inquiry response
interface PersonaInquiry {
  id: string;
  status: PersonaStatus;
  createdAt: Date;
  referenceId: string;
}

// In production, this would integrate with Persona's API
// For this MVP, we mock the verification flow

// Start a verification inquiry (mocked)
export async function startVerification(userId: string): Promise<PersonaInquiry> {
  // In production: Call Persona API to create an inquiry
  // https://docs.withpersona.com/reference/create-an-inquiry
  
  const inquiry: PersonaInquiry = {
    id: `inq_${Date.now()}_${userId.substring(0, 8)}`,
    status: "pending",
    createdAt: new Date(),
    referenceId: userId,
  };

  console.log(`[Persona Mock] Started verification for user ${userId}:`, inquiry);
  
  return inquiry;
}

// Check verification status (mocked)
export async function checkVerificationStatus(inquiryId: string): Promise<PersonaStatus> {
  // In production: Call Persona API to get inquiry status
  // https://docs.withpersona.com/reference/retrieve-an-inquiry
  
  // For demo, randomly return a status after a delay
  const statuses: PersonaStatus[] = ["pending", "approved", "needs_review"];
  const status = statuses[Math.floor(Math.random() * statuses.length)];
  
  console.log(`[Persona Mock] Inquiry ${inquiryId} status: ${status}`);
  
  return status;
}

// Handle Persona webhook (in production, this would verify webhook signature)
export async function handlePersonaWebhook(payload: {
  event: string;
  inquiryId: string;
  referenceId: string;
  status: PersonaStatus;
}): Promise<void> {
  const { event, referenceId, status } = payload;
  
  console.log(`[Persona Webhook] Event: ${event}, User: ${referenceId}, Status: ${status}`);

  // Map Persona status to our verification status
  let verificationStatus: "PENDING" | "APPROVED" | "REJECTED" = "PENDING";
  
  switch (status) {
    case "approved":
      verificationStatus = "APPROVED";
      break;
    case "rejected":
      verificationStatus = "REJECTED";
      break;
    default:
      verificationStatus = "PENDING";
  }

  // Update creator verification status in database
  try {
    await prisma.creator.update({
      where: { userId: referenceId },
      data: { verificationStatus },
    });

    // Notify the user via real-time
    await publishUserNotification(referenceId, "verification-update", {
      status: verificationStatus,
      message: getStatusMessage(verificationStatus),
    });
  } catch (error) {
    console.error("[Persona] Error updating verification status:", error);
  }
}

// Get human-readable status message
function getStatusMessage(status: string): string {
  switch (status) {
    case "APPROVED":
      return "Your identity has been verified! You can now start creating content.";
    case "REJECTED":
      return "Your verification was unsuccessful. Please contact support.";
    case "PENDING":
      return "Your verification is still being processed.";
    default:
      return "Unknown verification status.";
  }
}

// Simulate completing verification (for demo/testing)
export async function simulateVerificationComplete(
  userId: string,
  approved: boolean
): Promise<void> {
  const status = approved ? "APPROVED" : "REJECTED";
  
  await prisma.creator.update({
    where: { userId },
    data: { verificationStatus: status },
  });

  await publishUserNotification(userId, "verification-update", {
    status,
    message: getStatusMessage(status),
  });

  console.log(`[Persona Mock] Simulated verification ${status} for user ${userId}`);
}

// Generate a verification URL (mocked)
export function getVerificationUrl(userId: string): string {
  // In production: Generate Persona inquiry URL
  // For demo, return a mock URL
  return `/verify?userId=${userId}&mock=true`;
}

export default {
  startVerification,
  checkVerificationStatus,
  handlePersonaWebhook,
  simulateVerificationComplete,
  getVerificationUrl,
};

