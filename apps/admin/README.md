# River Edge administration

Use Node.js 24.15 or later in the 24.x line, with pnpm 12.30.1. Run commands from the monorepo root. The scripts bind to http://127.0.0.1:3101. Keep the application isolated until authentication and backend authorization are implemented.

```sh
pnpm install --frozen-lockfile
pnpm --filter admin run dev
```

No credentials or backend process are required. See [.env.example](.env.example) for the optional server-only API origin. Keep local overrides in the ignored `.env.local`. Never store secrets in public variables.

## Verification

```sh
pnpm --filter admin run lint
pnpm --filter admin run typecheck
pnpm --filter admin run test
pnpm --filter admin run build
```

Vitest runs once. Testing Library and jsdom exercise synchronous controls, status messaging and planned navigation. Node tests isolate environment settings and reset imported configuration between cases. The public URL validation cases import the existing web configuration directly for testing only. The admin production bundle does not import web code.

## Production browser tests

Leave port 3101 free. Playwright starts the built admin app and stops its own process. It refuses to reuse an existing server. For manual checks after the suite, run `pnpm --filter admin run start`.

```sh
pnpm --filter admin exec playwright install chromium firefox webkit
pnpm --filter admin run test:e2e
```

Run an individual project with `pnpm --filter admin run test:e2e --project=firefox`. For an installed Chrome browser, set `PW_CHROME_CHANNEL=chrome` in the test shell and select `--project=chromium`. Use the same PLAYWRIGHT_BROWSERS_PATH for installation and execution if using a custom cache.

The browser suite covers the production document, responsive navigation, persistence, keyboard interaction, drawer dismissal, reflow and axe scans. It checks for page errors and unexpected network requests. Reports and test results are ignored. Do not commit browser caches or screenshots.

Before release, manually test keyboard and screen-reader interaction, including the skip link, disclosure names, announced planned items, focus order, enlarged text and dialog dismissal. Automated checks cannot verify the full assistive technology experience.

See [architecture](../../docs/architecture/admin-web-architecture.md) and [design system](../../docs/architecture/admin-design-system.md).
