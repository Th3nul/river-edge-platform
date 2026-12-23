import "server-only";

type Environment = {
  readonly apiOrigin?: string;
};

function readApiOrigin(): string | undefined {
  const local = process.env.NODE_ENV === "development";
  const value = process.env.ADMIN_API_ORIGIN?.trim();
  if (!value) return local ? "http://127.0.0.1:8082" : undefined;

  const url = URL.parse(value);
  if (
    !url ||
    url.href !== url.origin + "/" ||
    (url.protocol !== "https:" &&
      !(local && url.protocol === "http:" &&
        ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)))
  ) {
    throw new Error("ADMIN_API_ORIGIN must be an HTTPS origin or a local development origin");
  }
  return url.origin;
}

export const environment: Environment = { apiOrigin: readApiOrigin() };
