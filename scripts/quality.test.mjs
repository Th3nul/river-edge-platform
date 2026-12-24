import assert from "node:assert/strict";
import test from "node:test";
import { execute, plan } from "./quality.mjs";

const quiet = { log() {}, error() {} };

test("a failed or interrupted command prevents dependent steps", () => {
  for (const result of [{ status: 7 }, { status: null, signal: "SIGTERM" }, { error: { code: "ENOENT" } }]) {
    let calls = 0;
    assert.equal(execute([["first"], ["second"]], false, () => {
      calls++;
      return result;
    }, quiet), 1);
    assert.equal(calls, 1);
  }
});

test("security reports all checks and retains the first failure", () => {
  const commands = plan("check:security");
  const seen = [];
  assert.equal(execute(commands, true, (_, args) => {
    seen.push(args.at(-1));
    return { status: seen.length === 1 ? 1 : 0 };
  }, quiet), 1);
  assert.deepEqual(seen, ["audit", "--prod", "check"]);
});

test("fast verification excludes root recursion, servers and builds", () => {
  assert.throws(() => plan("check:unknown"));
  for (const command of plan("check")) {
    if (command.includes("--test")) continue;
    const filter = command.indexOf("--filter");
    assert.ok(filter > 0);
    assert.ok(["./packages/*", "web", "admin", "mobile"].includes(command[filter + 1]));
    assert.ok(["lint", "test", "typecheck"].includes(command.at(-1)));
  }
  assert.deepEqual(plan("build").map(cmd => cmd[cmd.indexOf("--filter") + 1]), ["web", "admin"]);
});
