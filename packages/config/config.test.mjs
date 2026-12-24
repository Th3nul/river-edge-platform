import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { readdirSync } from "node:fs";
import { dirname, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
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
    assert.ok(Object.keys(pkg.exports).length);
    for (const entry of Object.values(pkg.exports)) {
      const target = typeof entry === "string" ? entry : entry.types;
      assert.match(target, /^\.\//);
      assert.ok(readFileSync(new URL("../" + name + "/" + target, import.meta.url)).length);
    }
    assert.ok(!JSON.stringify(pkg.exports).includes("*"));
    for (const [dep, spec] of Object.entries(pkg.dependencies ?? {})) {
      assert.equal(dep, "@river-edge/types");
      assert.equal(spec, "workspace:*");
    }
  }
});

test("application source uses declared workspace exports and stays inside its own tree", () => {
  const root = fileURLToPath(new URL("../../", import.meta.url));
  for (const name of ["admin", "web", "mobile"]) {
    const app = resolve(root, "apps", name);
    const manifest = JSON.parse(readFileSync(resolve(app, "package.json")));
    const src = resolve(app, "src");
    for (const path of readdirSync(src, { recursive: true })) {
      if (!/\.tsx?$/.test(path)) continue;
      const file = resolve(src, path);
      const imports = ts.preProcessFile(readFileSync(file, "utf8")).importedFiles;
      for (const { fileName: spec } of imports) {
        if (spec.startsWith(".")) {
          assert.ok(resolve(dirname(file), spec).startsWith(app + sep), path + " imports " + spec);
        }
        if (!spec.startsWith("@river-edge/")) continue;
        const [, pkg, ...subpath] = spec.split("/");
        assert.equal((pkg === "types" ? manifest.devDependencies : manifest.dependencies)["@river-edge/" + pkg], "workspace:*", spec);
        const shared = JSON.parse(readFileSync(resolve(root, "packages", pkg, "package.json")));
        assert.ok(Object.hasOwn(shared.exports, subpath.length ? "./" + subpath.join("/") : "."), spec);
      }
    }
  }
});
