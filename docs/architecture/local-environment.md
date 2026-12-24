# Environment ownership and local verification

## Windows development

Use Node 24, pnpm 12.30.1, Java 21 and the repository Maven wrapper. The API requires the existing Docker Desktop installation, provisioned river-edge-db container and encrypted credentials for the current Windows user.

```powershell
Set-Location C:\river-edge-platform
pnpm install --frozen-lockfile
docker desktop start --timeout 120
.\scripts\dev.ps1 db
.\scripts\dev.ps1 check
.\scripts\backend-local.ps1 verify
.\scripts\dev.ps1 verify-api
.\scripts\dev.ps1 verify-metro
```

Skip Docker startup when it is running. The db action starts only the existing container, waits up to 90 seconds for health and runs pg_isready. It never provisions a replacement. Investigate missing containers and volumes before proceeding. Check reports listeners and container health. Verification uses the local profile, restricted application and migration roles, Maven clean verify and the existing Flyway history. The Maven clean phase removes build output only.

The verify commands require their target port free, launch a temporary process tree, wait up to 360 seconds for a listener, run bounded HTTP checks and stop that tree in finally. A listener on another process is never a shutdown target. Use the foreground actions below to see startup errors. Run each long-lived command in its own terminal from the repository root.

```powershell
.\scripts\dev.ps1 api
.\scripts\dev.ps1 web
.\scripts\dev.ps1 admin
.\scripts\dev.ps1 mobile
```

Stop only your own foreground services with Ctrl+C in their original terminals. If you started the container and no one else needs it, use `docker stop river-edge-db`. Leave already-running services alone. Never delete the data volume.

With an API already listening, run `.\scripts\dev.ps1 smoke` for the full HTTP check or `pnpm --filter @river-edge/api-client run check:local` for just the live shared-client request. Neither starts or stops the existing API. These are distinct from the mocked transport tests in `pnpm --filter @river-edge/api-client run test`.

## Configuration matrix

| Owner | Local | Automated tests | Staging | Production |
| --- | --- | --- | --- | --- |
| Spring Boot | local profile, 127.0.0.1:8082 | test selects random port. Existing database suite explicitly runs local | staging profile, external database settings | prod profile, external database settings |
| PostgreSQL | Compose publishes 127.0.0.1:5434 | Restricted role checks against existing local database | Dedicated provisioned database | Separate provisioned database |
| Web | 127.0.0.1:3100, no API setting | Isolated public URL inputs | SITE_ENV=preview, ALLOW_INDEXING=false | Explicit HTTPS NEXT_PUBLIC_SITE_URL plus SITE_ENV=production and ALLOW_INDEXING=true to opt into indexing |
| Admin | 127.0.0.1:3101, development fallback to local API | Stubbed server-only ADMIN_API_ORIGIN | Production build, explicit HTTPS or disconnected | Explicit HTTPS or disconnected, permanent noindex |
| Mobile | Metro 127.0.0.1:8083, EXPO_PUBLIC_API_ORIGIN blank | Mock transports and release/development parser cases | Release build, explicit HTTPS or disconnected | Release build, explicit HTTPS or disconnected |
| Shared packages | Explicit arguments only | Synthetic response fixtures | No environment reads | No environment reads |

Never combine local and deployed Spring profiles. Select SPRING_PROFILES_ACTIVE explicitly in deployment. Staging and prod do not inherit the local datasource. Provision Spring datasource and separate Flyway URL and role credentials via the deployment secret provider. Require encrypted transport, restricted roles and a private listener behind the approved gateway before use. Do not use workstation credentials or expose the API listener over LAN. No staging or production deployment is performed here.

Only explicitly public client settings belong in NEXT_PUBLIC_ or EXPO_PUBLIC_ values. These are bundled at build time. Leave optional origins empty until approved. Origin values exclude credentials, paths, query strings and fragments. The mobile development parser permits 10.0.2.2 for the Android emulator, and 127.0.0.1 for a same-host iOS simulator or USB reverse mapping. A physical phone's loopback is the phone. See the [mobile guide](../../apps/mobile/README.md) for networking and deferred acceptance. Do not enable tunnels.

## Secrets and boundaries

Use each app's tracked .env.example as a guide and ignored .env.local for private local overrides. Never write real secrets into examples or browser/native bundles. Local PostgreSQL uses the existing Compose secret file infrastructure/docker/.env.pg-admin. The Windows helper reads user-bound encrypted CLIXML under %LOCALAPPDATA%\RiverEdge\credentials, verifies role identities, temporarily supplies RIVER_EDGE_DB_PASSWORD and RIVER_EDGE_MIGRATOR_PASSWORD only to its Maven process environment and restores previous values in finally. Keep role files outside the repository. Do not print environment dumps or put passwords on command lines.

See the [API contract](api-foundation.md) for health, correlation, CORS and authorization boundaries. These diagnostics grant no operational access. Backend-independent builds and disconnected screens are intentional.
