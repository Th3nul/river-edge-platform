// @vitest-environment node
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const fake = vi.hoisted(() => ({
  password: vi.fn(), list: vi.fn(), enroll: vi.fn(), challenge: vi.fn(), logout: vi.fn(),
}));
vi.mock("server-only", () => ({}));
vi.mock("@/config/environment", () => ({ environment: { apiOrigin: "http://127.0.0.1:8082" } }));
vi.mock("@supabase/supabase-js", () => ({
  createClient: () => ({ auth: {
    signInWithPassword: fake.password, signOut: fake.logout,
    mfa: { listFactors: fake.list, enroll: fake.enroll, challengeAndVerify: fake.challenge },
  } }),
}));

const origin = "http://127.0.0.1:3101";
const spring = vi.fn();
afterEach(() => { vi.unstubAllGlobals(); });

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubEnv("NODE_ENV", "development");
  vi.stubEnv("RIVER_DEV_PUBLISHABLE_KEY", "sb_publishable_" + "x".repeat(24));
  vi.stubGlobal("fetch", spring);
  spring.mockImplementation(async (url: string) =>
    Response.json(url.endsWith("/me") ? { authorized: true } : { eligible: true }));
  fake.password.mockResolvedValue({ data: { session: { access_token: "fixture-primary" } } });
  fake.list.mockResolvedValue({ data: { all: [] } });
  fake.enroll.mockResolvedValue({ data: { id: "factor", totp: { qr_code: "data:image/svg+xml;utf-8,<svg><rect /></svg>\n" } } });
  fake.challenge.mockResolvedValue({ data: { access_token: "fixture-elevated", expires_in: 600 } });
});

async function post(action: string, handle = "") {
  const { POST } = await import("@/app/(auth)/session/route");
  const body = JSON.stringify({ action, email: "demo@example.invalid", password: "test", code: "012345" });
  const result = await POST(new NextRequest(origin + "/session", {
    method: "POST", body, headers: {
      origin, host: "127.0.0.1:3101", "content-type": "application/json",
      "content-length": String(body.length), "x-river-action": "1",
      cookie: "river-dev-admin=" + handle,
    },
  }));
  expect(result.headers.get("cache-control")).toContain("no-store");
  const payload = await result.json();
  expect(JSON.stringify(payload)).not.toContain("fixture-primary");
  expect(JSON.stringify(payload)).not.toContain("fixture-elevated");
  return { state: payload.state, id: result.cookies.get("river-dev-admin")?.value, result };
}

it("rejects ineligible identities before any factor lookup", async () => {
  spring.mockResolvedValueOnce(new Response(null, { status: 403 }));
  expect((await post("login")).state).toBe("denied");
  expect(fake.list).not.toHaveBeenCalled();
  expect(fake.enroll).not.toHaveBeenCalled();
});

it("rotates pending handles and requires Spring approval after TOTP", async () => {
  const first = await post("login");
  expect(first.state).toBe("setup");
  expect(first.result.headers.get("set-cookie")).toContain("HttpOnly");
  const pending = await post("enroll", first.id);
  expect(pending.state).toBe("challenge");
  expect(pending.id).not.toBe(first.id);
  expect((await post("verify", first.id)).state).toBe("expired");
  const active = await post("verify", pending.id);
  expect(active.state).toBe("active");
  expect(active.id).not.toBe(pending.id);
  expect((await post("logout", active.id)).state).toBe("out");
  expect(fake.logout).toHaveBeenCalledWith({ scope: "local" });
});

it("does not grant a workspace when the final registry check fails", async () => {
  fake.list.mockResolvedValueOnce({ data: { all: [{ id: "factor", status: "verified", factor_type: "totp" }] } });
  const start = await post("login");
  expect(start.state).toBe("challenge");
  spring.mockResolvedValueOnce(Response.json({ eligible: true }))
    .mockResolvedValueOnce(new Response(null, { status: 403 }));
  const denied = await post("verify", start.id);
  expect(denied.state).toBe("denied");
  expect(denied.id).toBeUndefined();
});
