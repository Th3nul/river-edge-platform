const developmentHosts = new Set(["127.0.0.1", "localhost", "[::1]", "10.0.2.2"]);

export function parseApiOrigin(raw: string | undefined, development: boolean): string | undefined {
  const value = raw?.trim();
  if (!value) return undefined;

  const message = "EXPO_PUBLIC_API_ORIGIN must be an HTTPS origin or an allowed development origin.";
  // URL normalizes dot segments and empty credentials. Reject them before parsing.
  if (!/^https?:\/\/[^\s\\/@?#]+\/?$/i.test(value)) throw new Error(message);
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error(message);
  }

  const local = developmentHosts.has(url.hostname);
  const allowed = url.protocol === "https:" || (development && local && url.protocol === "http:");
  const host = url.hostname.replace(/\.$/, "");
  const loopback = ["localhost", "0.0.0.0", "[::]"].includes(host) || host.endsWith(".localhost") ||
    /^127\.\d+\.\d+\.\d+$/.test(host) || /^\[::ffff:7f[0-9a-f]{2}:/.test(host);
  if (!allowed || (!development && (local || loopback)) || url.href !== url.origin + "/") {
    throw new Error(message);
  }
  return url.origin;
}
