import assert from "node:assert/strict";
import test from "node:test";
import { createClient } from "@river-edge/api-client";

const origin = "https://example.invalid";
const options = { path: "fixture", decode: value => value };
const client = (fetch, config = {}) => createClient({ origin, version: "v1", fetch, ...config });
const failure = error => ({ ok: false, error });

test("normalizes the origin, encodes query values and decodes JSON", async () => {
  let seen;
  const api = client(async (url, init) => {
    seen = { url, init };
    return Response.json({ value: "ok" });
  }, { origin: "https://EXAMPLE.invalid:443/", version: "v2" });
  const result = await api.request({ path: "test/one", query: { q: "&x=1" }, decode: v => v.value });
  assert.deepEqual(result, { ok: true, status: 200, data: "ok" });
  assert.equal(seen.url, origin + "/api/v2/test/one?q=%26x%3D1");
  assert.deepEqual(seen.init.headers, { Accept: "application/json" });
  assert.equal(seen.init.method, "GET");
});

test("204 needs no body or decoder", async () => {
  const api = client(async () => new Response(null, { status: 204 }));
  assert.deepEqual(await api.request({ ...options, decode: assert.fail }), { ok: true, status: 204, data: undefined });
});

test("invalid JSON, HTML and rejected schemas expose no content", async () => {
  for (const response of [new Response("private", { headers: { "content-type": "application/json" } }),
    new Response("<html>private</html>"), Response.json({ internal: true })]) {
    const result = await client(async () => response).request({ ...options, decode() { throw Error("private"); } });
    assert.deepEqual(result, failure({ kind: "invalid-response", status: 200 }));
  }
});

test("HTTP status is retained without exposing server diagnostics", async () => {
  for (const status of [400, 401, 403, 404, 409, 422, 429, 500]) {
    const api = client(async () => Response.json({ trace: "internal" }, { status }));
    assert.deepEqual(await api.request(options), failure({ kind: "http", status }));
  }
});

test("validation failures expose counts only", async () => {
  for (const status of [400, 422]) {
    const api = client(async () => Response.json({ errors: ["internal", "private"] },
      { status, headers: { "content-type": "application/problem+json; charset=utf-8" } }));
    assert.deepEqual(await api.request(options), failure({ kind: "validation", status, issueCount: 2 }));
  }
});

test("rejects invalid configuration before requesting credentials", () => {
  for (const invalid of ["https://user@example.invalid", "https://example.invalid/a", "https://example.invalid?",
    "http://example.invalid", "file:///tmp", "https://example.invalid/..", "https://example.invalid\\@other.invalid"]) {
    assert.throws(() => client(assert.fail, { origin: invalid }));
  }
  assert.throws(() => client(assert.fail, { version: "v1/.." }));
  assert.throws(() => client(assert.fail, { timeoutMs: 0 }));
  assert.throws(() => client(assert.fail, { origin: "http://127.0.0.1:8082", bearer: assert.fail }));
});

test("rejects origin changes, path traversal and encoded separators before dispatch", async () => {
  let calls = 0;
  const api = client(() => { calls++; }, { bearer: async () => { calls++; return "test"; } });
  for (const path of ["", "/path", "//other.invalid", "https://other.invalid", "a/..", "a//b", "a\\b",
    "%2e%2e", "a%2fb", "a?x=1", "a#fragment", "a\nb"]) {
    assert.deepEqual(await api.request({ ...options, path }), failure({ kind: "invalid-request" }));
  }
  assert.equal(calls, 0);
});

test("only fixed headers and a per-request credential are allowed, redirects are refused", async () => {
  let seen;
  const api = client(async (_, init) => { seen = init; return new Response(null, { status: 307 }); },
    { bearer: async () => "fixture" });
  const result = await api.request({ ...options, headers: { Cookie: "forbidden" }, method: "POST", body: { a: 1 } });
  assert.deepEqual(result, failure({ kind: "redirect", status: 307 }));
  assert.equal(seen.redirect, "error");
  assert.equal(seen.credentials, "omit");
  assert.equal(seen.cache, "no-store");
  assert.equal(seen.body, '{"a":1}');
  assert.deepEqual(seen.headers, { Accept: "application/json", "Content-Type": "application/json", Authorization: "Bearer fixture" });
});

test("provider failures and header injection fail closed", async () => {
  let calls = 0;
  for (const bearer of [async () => "test\r\nInjected: yes", async () => { throw Error("private"); }]) {
    assert.deepEqual(await client(() => { calls++; }, { bearer }).request(options), failure({ kind: "credentials" }));
  }
  assert.equal(calls, 0);
});

test("network and HTTP failures never retry a mutation", async () => {
  let calls = 0;
  const api = client(async () => {
    if (++calls === 1) throw Error("private");
    return new Response(null, { status: 500 });
  });
  const mutation = { ...options, method: "POST", body: {} };
  assert.deepEqual(await api.request(mutation), failure({ kind: "network" }));
  assert.deepEqual(await api.request(mutation), failure({ kind: "http", status: 500 }));
  assert.equal(calls, 2);
});

test("timeout interrupts even a transport that ignores cancellation", async t => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  let signal;
  const api = client((_, init) => { signal = init.signal; return new Promise(() => {}); });
  const pending = api.request({ ...options, timeoutMs: 20 });
  t.mock.timers.tick(20);
  assert.deepEqual(await pending, failure({ kind: "timeout" }));
  assert.equal(signal.aborted, true);
});

test("cancelling one request leaves concurrent requests independent", async () => {
  const abort = new AbortController();
  const signals = [];
  const api = client(async (_, init) => {
    signals.push(init.signal);
    if (signals.length === 1) return new Promise(() => {});
    return Response.json(true);
  });
  const first = api.request({ ...options, signal: abort.signal });
  const second = api.request(options);
  abort.abort();
  assert.deepEqual(await first, failure({ kind: "cancelled" }));
  assert.deepEqual(await api.request({ ...options, signal: abort.signal }), failure({ kind: "cancelled" }));
  assert.equal((await second).data, true);
  assert.deepEqual(signals.map(s => s.aborted), [true, false]);
});

test("late credentials cannot cause dispatch after cancellation", async () => {
  const abort = new AbortController();
  const gate = Promise.withResolvers();
  let calls = 0;
  const pending = client(() => { calls++; }, { bearer: () => gate.promise }).request({ ...options, signal: abort.signal });
  abort.abort();
  assert.deepEqual(await pending, failure({ kind: "cancelled" }));
  gate.resolve("fixture");
  await Promise.resolve();
  assert.equal(calls, 0);
});
