"use client";

import Ably from "ably";

let ablyClient: Ably.Realtime | null = null;

export function getAblyClient(token?: string): Ably.Realtime | null {
  if (typeof window === "undefined") return null;

  if (!ablyClient && token) {
    ablyClient = new Ably.Realtime({
      authUrl: `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api"}/auth/ably-token`,
      authHeaders: {
        Authorization: `Bearer ${token}`,
      },
    });
  }

  return ablyClient;
}

export function subscribeToChannel(
  channelName: string,
  eventName: string,
  callback: (message: any) => void,
  token?: string
): (() => void) | undefined {
  const client = getAblyClient(token);
  if (!client) return;

  const channel = client.channels.get(channelName);
  channel.subscribe(eventName, callback);

  return () => {
    channel.unsubscribe(eventName, callback);
  };
}

export function closeAbly() {
  if (ablyClient) {
    ablyClient.close();
    ablyClient = null;
  }
}

