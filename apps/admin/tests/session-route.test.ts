// @vitest-environment node
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const fake = vi.hoisted(() => ({
  refresh: vi.fn(), password: vi.fn(), list: vi.fn(), enroll: vi.fn(), challenge: vi.fn(), logout: vi.fn(),
}));
vi.mock("server-only", () => ({}));
vi.mock("@/config/environment", () => ({ environment: { apiOrigin: "http://127.0.0.1:8082" } }));
vi.mock("@supabase/supabase-js", () => ({
  createClient: () => ({ auth: {
    refreshSession: fake.refresh, signInWithPassword: fake.password, signOut: fake.logout,
    mfa: { listFactors: fake.list, enroll: fake.enroll, challengeAndVerify: fake.challenge },
  } }),
}));

const origin = "http://127.0.0.1:3101";
const spring = vi.fn();
let testDay = 0;
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

beforeEach(() => {
  vi.clearAllMocks();
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(2030, 0, 1 + testDay++));
  vi.stubEnv("NODE_ENV", "development");
  vi.stubEnv("RIVER_DEV_PUBLISHABLE_KEY", "sb_publishable_" + "x".repeat(24));
  vi.stubGlobal("fetch", spring);
  spring.mockImplementation(async (url: string) =>
    Response.json(url.endsWith("/me") ? { authorized: true } : { eligible: true }));
  fake.password.mockResolvedValue({ data: { session: { access_token: "fixture-primary", user: { id: "member" } } } });
  fake.list.mockResolvedValue({ data: { all: [] } });
  fake.enroll.mockResolvedValue({ data: { id: "factor", totp: { qr_code: "data:image/svg+xml;utf-8,<svg><rect /></svg>\n" } } });
  fake.challenge.mockResolvedValue({ data: { access_token: "fixture-elevated", user: { id: "member" }, expires_in: 600 } });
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
  expect(JSON.stringify(payload)).not.toContain("fixture-refreshed");
  return { remaining: payload.remaining, state: payload.state, id: result.cookies.get("river-dev-admin")?.value, result };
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

async function activate(lifetime = 3600) {
  fake.list.mockResolvedValueOnce({ data: { all: [
    { id: "factor", status: "verified", factor_type: "totp" },
  ] } });
  fake.challenge.mockResolvedValueOnce({ data: {
    access_token: "fixture-elevated", user: { id: "member" }, expires_in: lifetime,
  } });
  const start = await post("login");
  expect(start.state).toBe("challenge");
  const active = await post("verify", start.id);
  expect(active.state).toBe("active");
  return active.id!;
}

function advance(seconds: number) {
  vi.setSystemTime(Date.now() + seconds * 1000);
}

it("does not count background polling as user activity", async () => {
  const id = await activate();
  advance(299);
  expect((await post("check", id)).remaining).toBe(1000);
  advance(1);
  expect((await post("activity", id)).state).toBe("expired");
});

it("extends idle time only up to the original absolute deadline", async () => {
  const id = await activate();
  for (let n = 0; n < 4; n++) {
    advance(220);
    expect((await post("activity", id)).state).toBe("active");
  }
  advance(20);
  expect((await post("check", id)).state).toBe("expired");
});

it("revokes local access when the registry denies a check", async () => {
  const id = await activate();
  spring.mockResolvedValueOnce(new Response(null, { status: 403 }));
  expect((await post("check", id)).result.status).toBe(401);
  expect((await post("activity", id)).state).toBe("expired");
  expect(fake.logout).toHaveBeenCalledWith({ scope: "local" });
});

it("fails closed on renewal errors", async () => {
  const id = await activate(50);
  fake.refresh.mockRejectedValueOnce(new Error("unavailable"));
  expect((await post("check", id)).state).toBe("expired");
  expect((await post("check", id)).state).toBe("expired");
  expect(fake.refresh).toHaveBeenCalledTimes(1);
});

const renewed = { data: { session: { access_token: "fixture-refreshed",
  user: { id: "member" }, expires_in: 3600 } } };

it("shares renewal and checks the renewed token with Spring", async () => {
  const id = await activate(50);
  const { authorize } = await import("@/features/access/server");
  fake.refresh.mockResolvedValueOnce(renewed);
  const both = await Promise.all([authorize(id), authorize(id)]);
  expect(both.every(Boolean)).toBe(true);
  expect(fake.refresh).toHaveBeenCalledTimes(1);
  expect(spring).toHaveBeenLastCalledWith(expect.stringContaining("/me"),
    expect.objectContaining({ headers: expect.objectContaining({ Authorization: "Bearer fixture-refreshed" }) }));
  await post("logout", id);
});

it("cannot restore access when logout races renewal", async () => {
  const id = await activate(50);
  const { authorize } = await import("@/features/access/server");
  let finish!: (value: typeof renewed) => void;
  fake.refresh.mockReturnValueOnce(new Promise(resolve => { finish = resolve; }));
  const pending = authorize(id);
  await post("logout", id);
  finish(renewed);
  expect(await pending).toBeUndefined();
  expect((await post("check", id)).state).toBe("expired");
});

it("rejects a changed subject on renewal", async () => {
  const id = await activate(50);
  fake.refresh.mockResolvedValueOnce({ data: { session: {
    ...renewed.data.session, user: { id: "other" },
  } } });
  expect((await post("check", id)).state).toBe("expired");
});

it("limits password requests and reopens the window after one minute", async () => {
  for (let n = 0; n < 5; n++) {
    const start = await post("login");
    expect(start.state).toBe("setup");
    await post("logout", start.id);
  }
  const blocked = await post("login");
  expect(blocked.result.status).toBe(429);
  expect(blocked.result.headers.get("retry-after")).toBe("60");
  expect(fake.password).toHaveBeenCalledTimes(5);
  advance(61);
  expect((await post("login")).state).toBe("setup");
});

it("limits factor attempts across separate password sessions", async () => {
  fake.list.mockResolvedValue({ data: { all: [
    { id: "factor", status: "verified", factor_type: "totp" },
  ] } });
  fake.challenge.mockResolvedValue({ error: true, data: null });
  let pending = await post("login");
  for (let i = 0; i < 5; i++) pending = await post("verify", pending.id);
  expect(pending.state).toBe("expired");
  const second = await post("login");
  expect((await post("verify", second.id)).result.status).toBe(429);
  expect(fake.challenge).toHaveBeenCalledTimes(5);
});
