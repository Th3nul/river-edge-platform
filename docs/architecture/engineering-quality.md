# Engineering quality and test isolation

## Fresh checkout

Clone with `git clone <authorized-repository-url> river-edge-platform`, enter the checkout and use Node 24 (24.15.0 locally), pnpm 12.30.1 and Temurin 21. Use the checked-in Maven wrapper. Run `pnpm install --frozen-lockfile`. Keep the release-age policy, restricted build approvals and pending skills unchanged. Never approve prompts as a troubleshooting shortcut.

For an already provisioned Windows workstation use the [local runbook](local-environment.md). For **first provisioning only**, start Docker Desktop, place a new unique administrator password in the ignored `infrastructure/docker/.env.pg-admin` using a secure editor, and run:

```powershell
docker compose -f infrastructure/docker/compose.yaml up -d --wait postgres
docker exec -it river-edge-db psql -X -U river_edge_admin -d river_edge
```

In that fresh database, run the role and schema statements from [bootstrap.sql](../../scripts/ci/bootstrap.sql) in one transaction. Set separate random passwords using psql's interactive `\password river_edge_app` and `\password river_edge_migrator`. Exit with `\q`. Never bootstrap an existing installation. The administrator owns the database, the migrator owns the schema and Flyway history, and the app gets usage and only explicit grants. Save matching credentials under the current Windows identity:

```powershell
$dir = Join-Path $env:LOCALAPPDATA 'RiverEdge\credentials'
New-Item -ItemType Directory -Force -Path $dir | Out-Null
foreach ($role in 'river_edge_app','river_edge_migrator') {
  $file = Join-Path $dir "$role.xml"
  if (Test-Path $file) { throw 'Credential already present' }
  Get-Credential -UserName $role -Message 'Enter the matching local role password' |
    Export-Clixml -Path $file -NoClobber
}
.\scripts\dev.ps1 check
pnpm run check:backend
```

On Linux supply RIVER_EDGE_DB_PASSWORD and RIVER_EDGE_MIGRATOR_PASSWORD privately to the backend command only. Use a dedicated fresh test database on loopback port 5434. Clear datasource, profile and Flyway overrides. Never run against staging, production or another developer's data.

## Root commands

Use `pnpm run <name>` from the repository root.

| Name | Scope |
| --- | --- |
| lint, typecheck, test | One operation across shared packages, web, admin and mobile. Shared lint is owned by config. Next generates route types first. |
| check | Fast relative to full verification. All three operations without production builds, browsers, Docker or audit. |
| check:shared | Lint, compiler contracts, package exports, import boundaries, client, palette drift and orchestration tests |
| check:web, check:admin, check:mobile | One app's lint, typecheck and isolated tests |
| build | Both Next production builds. Leave the backend stopped, API origins blank and indexing disabled. |
| check:public | Production web smoke on free port 3100, including indexing and font checks |
| check:browser | Existing built admin application on free port 3101, three Playwright engines and axe |
| check:bundles | Expo compatibility, pinned Doctor, autolinking and both JavaScript exports |
| check:backend | Database-backed Maven clean verify, including HTTP contracts, permissions, Flyway validation and executable JAR |
| check:security | Both registry audits and peer diagnostics. All three run even on findings. Any failure returns nonzero. |
| check:full | check, build, public smoke, browser, bundles, backend and security. Requires all prerequisites. Functional checks stop on failure. Security is also run independently. |

Install browser binaries once with `pnpm --filter admin exec playwright install chromium firefox webkit` (Linux runners add `--with-deps`). Leave PW_CHROME_CHANNEL unset for bundled Chromium. Existing Windows Chrome users may set it to chrome. Set PLAYWRIGHT_BROWSERS_PATH only for a matching cache. Close only your own test servers. If ports are busy inspect listeners before retrying. Regenerate intentional palette changes with `pnpm --filter @river-edge/design-tokens run generate` and review the CSS diff.

## Verification rules

Keep time, transports and identifiers injectable. Use synthetic fixtures and explicit environment restoration. Unit tests cover pure policies and parsing, component tests cover accessible interactions, and integration tests exercise SQLite adapters or dedicated PostgreSQL roles. API fixtures stay test-only. Browser tests cover responsive navigation, keyboards, reduced motion and automated accessibility. Supplement them with manual screen reader checks. Use the local runbook for live HTTP smoke tests. JS exports cannot verify native storage, OS permissions or device layouts. Android and iPhone checks remain deferred.

Use existing strict compiler presets, framework ESLint rules, EditorConfig and Git attributes. No competing formatter or arbitrary coverage gate. Inspect failures and test assertions before changing expectations. Keep changes small, review untracked files and `git diff --check`, use conventional commits and never include secrets or generated reports. Record executed checks and limitations. Completion requires passing applicable tests and reviewed changes. Release also requires resolved security blockers, deployment isolation, authenticated authorization and native acceptance where applicable.

## Dependency review

Run all security commands on every change. The gate is strict even for known findings. Compare advisory ID, parent path, scope and severity against the [review](../security/mobile-dependency-review.md) on each run. New high or critical findings and severity increases block approval. Registry failures require a retry and investigation. Never count a missing result as clean. Revisit at each dependency change and before release. Avoid major overrides. Review Maven changes separately using the wrapper dependency tree and vendor advisories. Maven verification does not scan CVEs. A dedicated Java scanner requires a maintained advisory feed and reviewed false-positive handling.

## Continuous integration

[Engineering quality](../../.github/workflows/quality.yml) runs on main pushes, PRs targeting main and manual dispatch. Jobs have read-only contents access, no persisted checkout credentials and bounded timeouts. A newer run cancels an older one for the same event and ref. The workspace matrix keeps security failures independent from frontend and mobile results.

- Ubuntu 24.04 backend uses Temurin 21 and the executable LF Maven wrapper. The Bash helper starts a disposable PostgreSQL 17 Alpine container with tmpfs, an ephemeral loopback port and random masked credentials. It waits for TCP readiness, applies the same bootstrap grants, then uses Spring URL overrides for Flyway and the application. Cleanup targets only the new container. Keep the local Docker volume separate.
- The workspace reads the pinned package manager from package.json. Cache pnpm store content by lockfile and Maven dependencies by POM and wrapper properties. Use frozen installation on each runner. No dependency directories, secret files or production outputs are uploaded.
- Frontend runs shared checks, both Next test suites, independent builds, public indexing smoke and the three admin browser projects. Playwright keeps screenshots and traces on failure in ignored test-results. Inspect locally with Playwright show-trace. CI keeps console diagnostics only because traces can capture sensitive content.
- Mobile uses disconnected settings, dependency validation, Doctor, autolinking and JS exports. Security runs all three raw checks and currently fails on known findings. No deployment or publishing steps exist.

Review the pinned action release comments and compare full SHAs with upstream tags before updates. Follow [GitHub secure use](https://docs.github.com/en/actions/reference/security/secure-use). Verify the hosted runner, caches, browser dependencies, isolated database and expected security diagnostics on the first GitHub run. A local schema check cannot establish hosted execution.

## Local verification record

Phase 1.5 and 1.6 passed 22 backend, 23 shared, 3 orchestration, 8 public, 26 admin, 39 mobile and 42 browser tests. Backend verification passed on both the existing database and a freshly bootstrapped disposable container under Git Bash with the Windows wrapper. Count those backend tests once. Both Next builds, public smoke, Expo Doctor (20 checks), autolinking and both exports passed. GitHub workflow-parser 0.3.62 parsed and converted the workflow without schema errors. No GitHub-hosted run observed. Both audits and the peer check failed as documented.
