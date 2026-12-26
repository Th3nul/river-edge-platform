export const devOrigin = "http://127.0.0.1:3101";

export function allowedPost(headers: Headers) {
  return headers.get("origin") === devOrigin &&
    headers.get("host") === "127.0.0.1:3101" &&
    headers.get("content-type")?.split(";")[0]?.trim().toLowerCase() === "application/json" &&
    headers.get("x-river-action") === "1";
}

export function parseAction(value: unknown) {
  if (!value || typeof value !== "object") return null;
  const data = value as Record<string, unknown>;
  const { action, email, password, code } = data;
  if (action === "logout" || action === "enroll" || action === "check" || action === "activity") return { action } as const;
  if (action === "verify" && typeof code === "string" && /^[0-9]{6}$/.test(code)) {
    return { action, code } as const;
  }
  if (action === "login" && typeof email === "string" && email.length <= 254 &&
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) &&
      typeof password === "string" && password.length > 0 && password.length <= 512) {
    return { action, email: email.trim(), password } as const;
  }
  return null;
}
