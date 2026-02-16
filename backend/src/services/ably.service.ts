import Ably from "ably";
import { env } from "../env";

let ablyClient: Ably.Realtime | null = null;

function getAblyClient(): Ably.Realtime {
  if (!ablyClient) {
    if (!env.ABLY_API_KEY) {
      console.warn("ABLY_API_KEY not set, real-time features disabled");
      // Return a mock client for development
      return {
        channels: {
          get: () => ({
            publish: async () => {
              console.log("[Ably Mock] Event published");
            },
            presence: {
              enter: async () => {},
              leave: async () => {},
              get: async () => [],
            },
          }),
        },
        connection: {
          on: () => {},
        },
        auth: {
          createTokenRequest: async () => ({
            keyName: "mock",
            ttl: 3600000,
            timestamp: Date.now(),
            nonce: "mock-nonce",
          }),
        },
      } as unknown as Ably.Realtime;
    }
    ablyClient = new Ably.Realtime({ key: env.ABLY_API_KEY });
  }
  return ablyClient;
}

// Publish an event to a channel
export async function publishEvent(
  channelName: string,
  eventName: string,
  data: unknown
): Promise<void> {
  try {
    const client = getAblyClient();
    const channel = client.channels.get(channelName);
    await channel.publish(eventName, data);
    console.log(`[Ably] Published ${eventName} to ${channelName}:`, data);
  } catch (error) {
    console.error("[Ably] Error publishing event:", error);
  }
}

// Publish notification for a specific user
export async function publishUserNotification(
  userId: string,
  notificationType: string,
  data: unknown
): Promise<void> {
  await publishEvent(`user:${userId}`, notificationType, data);
}

// Publish to creator's channel
export async function publishCreatorEvent(
  creatorId: string,
  eventName: string,
  data: unknown
): Promise<void> {
  await publishEvent(`creator:${creatorId}`, eventName, data);
}

// Get presence on a channel
export async function getPresence(channelName: string): Promise<Ably.PresenceMessage[]> {
  try {
    const client = getAblyClient();
    const channel = client.channels.get(channelName);
    const members = await channel.presence.get();
    return members;
  } catch (error) {
    console.error("[Ably] Error getting presence:", error);
    return [];
  }
}

// Generate token for client-side Ably connection
export async function generateAblyToken(clientId: string): Promise<Ably.TokenRequest> {
  const client = getAblyClient();
  const tokenRequest = await client.auth.createTokenRequest({ clientId });
  return tokenRequest;
}

export default {
  publishEvent,
  publishUserNotification,
  publishCreatorEvent,
  getPresence,
  generateAblyToken,
};
