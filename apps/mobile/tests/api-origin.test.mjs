import assert from "node:assert/strict";
import test from "node:test";
import { parseApiOrigin } from "../src/config/api-origin.ts";

test("missing configuration stays disconnected", () => {
  assert.equal(parseApiOrigin(undefined, false), undefined);
  assert.equal(parseApiOrigin("  ", true), undefined);
});

test("development loopback and Android host aliases require explicit opt-in", () => {
  for (const host of ["127.0.0.1", "10.0.2.2", "localhost", "[::1]"]) {
    const origin = "http://" + host + ":8082";
    assert.equal(parseApiOrigin(origin, true), origin);
    assert.throws(() => parseApiOrigin(origin, false));
  }
});

test("normalizes HTTPS origins without accepting credentials or paths", () => {
  assert.equal(parseApiOrigin(" https://example.org/ ", false), "https://example.org");
  for (const invalid of [
    "https://localhost", "http://example.org", "invalid",
    "https://user@example.org", "https://example.org/path",
    "https://example.org/?query", "https://example.org/#hash",
  ]) {
    assert.throws(() => parseApiOrigin(invalid, false), /EXPO_PUBLIC_API_ORIGIN/);
  }
  assert.throws(() => parseApiOrigin("http://192.168.1.1:8082", true));
});

test("production origins reject normalized credentials, paths and loopback aliases", () => {
  for (const origin of ["https://@example.org", "https://example.org/../", "https://example.org/.",
    "https://0.0.0.0", "https://[::]", "https://localhost.", "https://api.localhost", "https://127.0.0.2", "https://[::ffff:127.0.0.1]"]) {
    assert.throws(() => parseApiOrigin(origin, false), /EXPO_PUBLIC_API_ORIGIN/);
  }
});
