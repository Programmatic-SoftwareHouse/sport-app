import { useEffect, useState } from "react";
import * as signalR from "@microsoft/signalr";
import { env } from "@/lib/env";
import { useSessionStore } from "@/app/store";

export type ChatsHubStatus =
  | "idle"
  | "connecting"
  | "connected"
  | "reconnecting"
  | "disconnected"
  | "error";

/**
 * Connects to the ASP.NET Core SignalR chats hub (`/hubs/chats`) with JWT via `access_token` (same as wss://…/hubs/chats?access_token=…).
 * Sends `X-Club-Id` / `X-Sport-Id` on negotiate, matching the REST client.
 */
export function useChatsHub(enabled: boolean) {
  const tokenFromStore = useSessionStore((s) => s.token);
  const clubFromStore = useSessionStore((s) => s.selectedClubId);
  const sportFromStore = useSessionStore((s) => s.selectedSportId);

  const [status, setStatus] = useState<ChatsHubStatus>("idle");
  const [lastError, setLastError] = useState<string | null>(null);
  const [connection, setConnection] = useState<signalR.HubConnection | null>(null);

  useEffect(() => {
    if (!enabled || !env.chatsHubUrl) {
      setStatus("idle");
      setConnection(null);
      return;
    }

    const token = tokenFromStore ?? (typeof window !== "undefined" ? localStorage.getItem("sports_token") : null);
    if (!token?.trim()) {
      setStatus("idle");
      setConnection(null);
      return;
    }

    const clubId = clubFromStore ?? (typeof window !== "undefined" ? localStorage.getItem("sports_club_id") : null);
    const sportId = sportFromStore ?? (typeof window !== "undefined" ? localStorage.getItem("sports_sport_id") : null);

    const headers: Record<string, string> = {};
    if (clubId) headers["X-Club-Id"] = clubId;
    if (sportId) headers["X-Sport-Id"] = sportId;

    const conn = new signalR.HubConnectionBuilder()
      .withUrl(env.chatsHubUrl, {
        accessTokenFactory: () => token,
        headers,
        transport: signalR.HttpTransportType.WebSockets | signalR.HttpTransportType.ServerSentEvents,
      })
      .withAutomaticReconnect()
      .configureLogging(signalR.LogLevel.Warning)
      .build();

    setConnection(conn);
    setStatus("connecting");
    setLastError(null);

    conn.onreconnecting(() => setStatus("reconnecting"));
    conn.onreconnected(() => {
      setStatus("connected");
      setLastError(null);
    });
    conn.onclose((err) => {
      setStatus(err ? "error" : "disconnected");
      if (err) setLastError(err.message);
    });

    void conn
      .start()
      .then(() => {
        setStatus("connected");
        setLastError(null);
      })
      .catch((err: unknown) => {
        setStatus("error");
        setLastError(err instanceof Error ? err.message : "Connection failed");
      });

    return () => {
      void conn.stop();
      setConnection(null);
      setStatus("idle");
    };
  }, [enabled, tokenFromStore, clubFromStore, sportFromStore]);

  return { status, lastError, connection };
}
