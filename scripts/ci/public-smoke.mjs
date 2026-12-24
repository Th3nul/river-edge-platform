import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { createRequire } from "node:module";
import { setTimeout as sleep } from "node:timers/promises";

const cwd = new URL("../../apps/web/", import.meta.url);
const next = createRequire(new URL("package.json", cwd)).resolve("next/dist/bin/next");
const server = spawn(process.execPath, [next, "start", "-H", "127.0.0.1", "-p", "3100"], {
  cwd, stdio: "inherit", windowsHide: true,
});
const closed = once(server, "close");
async function read(path) {
  const result = await fetch("http://127.0.0.1:3100" + path, {
    redirect: "error", signal: AbortSignal.timeout(5000),
  });
  assert.equal(result.status, 200);
  return result.text();
}

try {
  const deadline = Date.now() + 90000;
  while (true) {
    assert.equal(server.exitCode, null, "Next exited during startup");
    try {
      const html = await read("/");
      assert.match(html, /<title>River Edge Bungalow<\/title>/);
      assert.match(html, /name="robots" content="noindex, nofollow"/);
      assert.doesNotMatch(html, /fonts\.(googleapis|gstatic)\.com/);
      break;
    } catch (error) {
      if (error.cause?.code !== "ECONNREFUSED" || Date.now() >= deadline) throw error;
      await sleep(500);
    }
  }
  assert.match(await read("/robots.txt"), /^Disallow: \/\s*$/m);
  assert.doesNotMatch(await read("/sitemap.xml"), /<loc>/);
  assert.equal(server.exitCode, null);
} finally {
  server.kill();
  const timer = setTimeout(() => server.kill("SIGKILL"), 5000);
  try { await closed; } finally { clearTimeout(timer); }
}
