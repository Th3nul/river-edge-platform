import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const tasks = ["lint", "typecheck", "test"];
const suites = ["shared", "web", "admin", "mobile"];
const pnpm = process.env.npm_execpath;
const node = process.execPath;

function manager(...args) {
  if (!pnpm) throw new Error("Run through pnpm run");
  return /\.[cm]?js$/i.test(pnpm) ? [node, pnpm, ...args] : [pnpm, ...args];
}

function workspace(scope, task) {
  const filter = scope === "shared" ? "./packages/*" : scope;
  return manager("--filter", filter, "--workspace-concurrency=1", "run", task);
}

function backend() {
  if (process.platform === "win32") {
    return ["powershell.exe", "-NoProfile", "-File", "scripts/backend-local.ps1", "verify"];
  }
  if (!process.env.RIVER_EDGE_DB_PASSWORD || !process.env.RIVER_EDGE_MIGRATOR_PASSWORD) {
    throw new Error("Missing restricted database credentials");
  }
  return ["./mvnw", "--batch-mode", "clean", "verify", "-Dspring.profiles.active=local"];
}

export function plan(name) {
  if (tasks.includes(name)) return suites.flatMap(scope => steps(scope, name));
  if (name === "build") return ["web", "admin"].map(scope => workspace(scope, name));
  if (name === "check") return tasks.flatMap(plan);
  if (name === "check:full") {
    return ["check", "build", "check:public", "check:browser", "check:bundles", "check:backend"].flatMap(plan);
  }
  if (name === "check:backend") return [backend()];
  if (name === "check:public") return [[node, "scripts/ci/public-smoke.mjs"]];
  if (name === "check:browser") return [workspace("admin", "test:e2e")];
  if (name === "check:security") return [manager("audit"), manager("audit", "--prod"), manager("peers", "check")];
  if (name === "check:bundles") {
    const mobile = (...args) => manager("--filter", "mobile", "exec", ...args);
    return [workspace("mobile", "check:deps"), workspace("mobile", "doctor"),
      mobile("expo-modules-autolinking", "verify"),
      ...["android", "ios"].map(os => mobile("expo", "export", "--platform", os,
        "--output-dir", "dist/" + os, "--max-workers", "2"))];
  }
  const scope = name.replace(/^check:/, "");
  if (!suites.includes(scope)) throw new Error("Unknown quality target");
  return tasks.flatMap(task => steps(scope, task));
}

function steps(scope, task) {
  const commands = [workspace(scope, task)];
  if (scope === "shared" && task === "test") commands.push([node, "--test", "scripts/quality.test.mjs"]);
  return commands;
}

export function execute(commands, collect = false, run = spawnSync, logger = console) {
  let failed = false;
  for (const [file, ...args] of commands) {
    logger.log(">", ...args.filter(arg => arg !== pnpm));
    const cwd = file === "./mvnw" ? root + "apps/api" : root;
    const result = run(file, args, { cwd, stdio: "inherit" });
    if (result.error || result.status !== 0) {
      logger.error("Failed:", result.error?.code ?? result.signal ?? result.status);
      failed = true;
      if (!collect) break;
    }
  }
  return failed ? 1 : 0;
}

if (import.meta.main) {
  const name = process.argv[2];
  process.exitCode = execute(plan(name), name === "check:security");
  if (name === "check:full" && execute(plan("check:security"), true)) process.exitCode = 1;
}
