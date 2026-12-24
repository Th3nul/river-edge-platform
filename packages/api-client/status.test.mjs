import assert from "node:assert/strict";
import test from "node:test";
import { checkStatus } from "@river-edge/api-client";

const origin = "https://example.invalid";
const requestId = "c5210103-b841-4e23-9094-2b9635f6a10c";
const fixture = { service: "river-edge-api", apiVersion: "v1", timestamp: "2028-02-29T23:59:59.012345678Z", requestId };
const headers = { "X-Request-Id": requestId };
const run = response => checkStatus({ origin, fetch: async () => response });

test("status checks are credential-free and return only validated fields", async () => {
  let observed;
  const result = await checkStatus({ origin, fetch: async (url, init) => {
    observed = { url, init };
    return Response.json({ ...fixture, extra: "private" }, { headers });
  } });
  assert.equal(observed.url, origin + "/api/v1/status");
  assert.equal(observed.init.credentials, "omit");
  assert.equal(observed.init.redirect, "error");
  assert.equal(observed.init.headers.Authorization, undefined);
  assert.deepEqual(result, { ok: true, status: 200, data: fixture });
});

test("status rejects incomplete or malformed payloads, services and versions", async () => {
  for (const body of [null, [], "text", ...Object.keys(fixture).map(k => ({ ...fixture, [k]: undefined })),
    { ...fixture, service: "other" }, { ...fixture, apiVersion: 1 }, { ...fixture, apiVersion: "v2" }]) {
    assert.equal((await run(Response.json(body, { headers }))).error.kind, "invalid-response");
  }
  for (const response of [new Response(null, { status: 204 }), Response.json(fixture, { status: 201, headers })]) {
    assert.equal((await run(response)).error.kind, "invalid-response");
  }
});

test("timestamps must be real UTC instants", async () => {
  for (const timestamp of ["2027-02-29T00:00:00Z", "2030-01-01T24:00:00Z", "2028-01-01", "2028-01-01T01:00:00+01:00", 1]) {
    assert.equal((await run(Response.json({ ...fixture, timestamp }, { headers }))).error.kind, "invalid-response");
  }
});

test("status requires matching server UUIDs and discards unsafe error identifiers", async () => {
  for (const id of ["invalid", "b5210103-b841-4e23-9094-2b9635f6a10c", null]) {
    const response = Response.json(fixture, { headers: id ? { "x-request-id": id } : {} });
    assert.equal((await run(response)).error.kind, "invalid-response");
  }
  for (const id of [requestId, "private"]) {
    const result = await run(Response.json({ detail: "private" }, { status: 500, headers: { "x-request-id": id } }));
    assert.deepEqual(result.error, { kind: "http", status: 500, ...(id === requestId ? { requestId } : {}) });
  }
});

test("status propagates cancellation, timeout and backend failure without retries", async t => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  let attempts = 0;
  const fetch = () => { attempts++; return new Promise(() => {}); };
  const controller = new AbortController();
  const pending = checkStatus({ origin, fetch, signal: controller.signal });
  controller.abort();
  assert.equal((await pending).error.kind, "cancelled");
  const timeout = checkStatus({ origin, fetch, timeoutMs: 50 });
  t.mock.timers.tick(50);
  assert.equal((await timeout).error.kind, "timeout");
  const failed = await checkStatus({ origin, fetch: async () => { attempts++; throw Error("private"); } });
  assert.deepEqual(failed.error, { kind: "network" });
  assert.equal(attempts, 3);
});
