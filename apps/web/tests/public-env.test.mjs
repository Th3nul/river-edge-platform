import assert from "node:assert/strict";
import test from "node:test";

// Node isolates this test file in its own process. Use a fresh module for each environment.
let load = 0;
function config(values) {
  process.env.NEXT_PUBLIC_SITE_URL = "";
  process.env.NEXT_PUBLIC_BOOKING_URL = "";
  Object.assign(process.env, values);
  return import("../src/config/public-env.ts?case=" + ++load);
}

for (const [key, value] of [
  ["NEXT_PUBLIC_SITE_URL", "https://localhost"],
  ["NEXT_PUBLIC_SITE_URL", "http://example.org"],
  ["NEXT_PUBLIC_SITE_URL", "https://example.org/path"],
  ["NEXT_PUBLIC_SITE_URL", "https://127.0.0.1"],
  ["NEXT_PUBLIC_SITE_URL", "https://example.org/.."],
  ["NEXT_PUBLIC_BOOKING_URL", "https://booking.com.example.org"],
  ["NEXT_PUBLIC_BOOKING_URL", "https://user@booking.com"],
]) {
  test("rejects unsafe " + key + " setting " + value, async () => {
    await assert.rejects(config({ [key]: value }), new RegExp(key));
  });
}

test("only the two explicitly public settings are exported", async () => {
  const { publicEnv } = await config({ ADMIN_API_ORIGIN: "https://example.org" });
  assert.deepEqual(publicEnv, { siteUrl: undefined, bookingUrl: undefined });
});
