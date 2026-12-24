import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import ts from "typescript";

const require = createRequire(import.meta.url);
test("public compiler presets resolve with strict no-emit defaults", () => {
  for (const preset of ["base", "next", "library"]) {
    const path = require.resolve("@river-edge/config/" + preset + ".json");
    const parsed = ts.getParsedCommandLineOfConfigFile(path, {}, ts.sys);
    assert.equal(parsed.options.strict, true);
    assert.equal(parsed.options.noEmit, true);
  }
});

test("package exports stay private, explicit and framework independent", () => {
  for (const name of ["types", "api-client", "design-tokens", "config"]) {
    const pkg = JSON.parse(readFileSync(new URL("../" + name + "/package.json", import.meta.url)));
    assert.equal(pkg.private, true);
    assert.equal(pkg.name, "@river-edge/" + name);
    assert.ok(!JSON.stringify(pkg.exports).includes("*"));
    for (const [dep, spec] of Object.entries(pkg.dependencies ?? {})) {
      assert.equal(dep, "@river-edge/types");
      assert.equal(spec, "workspace:*");
    }
  }
});
