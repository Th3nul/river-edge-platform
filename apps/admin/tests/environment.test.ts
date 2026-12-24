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
