// @vitest-environment node
import { beforeEach, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

beforeEach(() => {
  vi.resetModules();
  vi.stubEnv("NODE_ENV", "production");
  vi.stubEnv("ADMIN_API_ORIGIN", "");
});

const admin = () => import("@/config/environment");

it("uses the loopback fallback only in development", async () => {
  vi.stubEnv("NODE_ENV", "development");
  expect((await admin()).environment.apiOrigin).toBe("http://127.0.0.1:8082");
});

it("stays disconnected without server configuration even with a public override", async () => {
  vi.stubEnv("NEXT_PUBLIC_ADMIN_API_ORIGIN", "https://example.org");
  expect((await admin()).environment.apiOrigin).toBeUndefined();
});

it("normalizes a configured HTTPS origin", async () => {
  vi.stubEnv("ADMIN_API_ORIGIN", " https://example.org/ ");
  expect((await admin()).environment.apiOrigin).toBe("https://example.org");
});

it.each([
  "http://127.0.0.1:8082", "not a URL", "https://example.org/api",
  "https://example.org/?query", "https://example.org/#hash", "https://user@example.org",
])("rejects a non-origin or unsafe production setting %s", async (value) => {
  vi.stubEnv("ADMIN_API_ORIGIN", value);
  await expect(admin()).rejects.toThrow("ADMIN_API_ORIGIN");
});

it("rejects non-loopback HTTP even in development", async () => {
  vi.stubEnv("NODE_ENV", "development");
  vi.stubEnv("ADMIN_API_ORIGIN", "http://example.org");
  await expect(admin()).rejects.toThrow("ADMIN_API_ORIGIN");
});

it.each(["https://localhost", "https://127.0.0.2", "https://[::1]", "https://10.0.2.2", "https://example.org/.."])(
  "rejects local aliases or normalized paths in a production build (%s)", async value => {
    vi.stubEnv("ADMIN_API_ORIGIN", value);
    await expect(admin()).rejects.toThrow("ADMIN_API_ORIGIN");
  },
);

it("does not contact the backend if the server origin is unset", async () => {
  const { checkAdminStatus } = await import("@/lib/status");
  const transport = vi.fn();
  expect(await checkAdminStatus(undefined, transport)).toBeNull();
  expect(transport).not.toHaveBeenCalled();
});

it("uses the server-only development origin and forwards cancellation", async () => {
  vi.stubEnv("NODE_ENV", "development");
  const { checkAdminStatus } = await import("@/lib/status");
  const transport = vi.fn().mockResolvedValue(new Response(null, { status: 503 }));
  const controller = new AbortController();
  controller.abort();
  expect(await checkAdminStatus(controller.signal, transport)).toEqual({ ok: false, error: { kind: "cancelled" } });
  expect(transport).not.toHaveBeenCalled();
  expect(await checkAdminStatus(undefined, transport)).toEqual({ ok: false, error: { kind: "http", status: 503 } });
  expect(transport).toHaveBeenCalledExactlyOnceWith("http://127.0.0.1:8082/api/v1/status",
    expect.objectContaining({ credentials: "omit", method: "GET" }));
});
