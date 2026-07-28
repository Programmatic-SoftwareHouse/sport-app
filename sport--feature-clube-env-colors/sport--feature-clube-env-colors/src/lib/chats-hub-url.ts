/**
 * Builds the SignalR chats hub URL from the REST API base (…/api) so we do not double-prefix /api.
 * Example: https://gateway.nadina.club/api → https://gateway.nadina.club/hubs/chats
 */
export function resolveChatsHubUrl(apiBaseUrl: string, explicitHubUrl?: string | undefined): string {
  const trimmed = explicitHubUrl?.trim();
  if (trimmed) return trimmed;

  try {
    const normalized = apiBaseUrl.replace(/\/$/, "");
    const u = new URL(normalized);
    const rootPath = u.pathname.replace(/\/api\/?$/i, "").replace(/\/$/, "");
    u.pathname = `${rootPath}/hubs/chats`.replace(/\/{2,}/g, "/");
    return u.href.replace(/\/$/, "");
  } catch {
    return "";
  }
}
