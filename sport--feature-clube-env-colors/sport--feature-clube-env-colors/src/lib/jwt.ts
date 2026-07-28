/** Decode JWT payload (no signature verification) — used for UI-only filtering (e.g. hide self in pickers). */
export function decodeJwtSub(token: string | null | undefined): string | null {
  if (!token?.trim()) return null;
  try {
    const parts = token.split(".");
    if (parts.length < 2) return null;
    const segment = parts[1];
    const base64 = segment.replace(/-/g, "+").replace(/_/g, "/");
    const pad = (4 - (base64.length % 4)) % 4;
    const padded = base64 + "=".repeat(pad);
    const json = atob(padded);
    const payload = JSON.parse(json) as { sub?: unknown };
    return typeof payload.sub === "string" && payload.sub.trim() ? payload.sub.trim() : null;
  } catch {
    return null;
  }
}
