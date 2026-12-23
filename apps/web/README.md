# River Edge public website

Use Node.js 24 and the root pnpm version. Run from the repository root.

## Local development

```sh
pnpm install --frozen-lockfile
pnpm --filter web run dev
```

Open [localhost:3100](http://localhost:3100). No environment file is required.
Copy `apps/web/.env.example` to `apps/web/.env.local` for local overrides.
Keep credentials out of public values and version control.

## Production checks and startup

Stop your development server before starting production on the same port.

```sh
pnpm --filter web run lint
pnpm --filter web run typecheck
pnpm --filter web run build
pnpm --filter web run start
```

Typechecking runs Next.js route type generation before strict TypeScript validation.

## Search visibility

Leave previews on the example defaults. They emit noindex and nofollow, disallow crawling in
`/robots.txt` and return an empty URL set at `/sitemap.xml`. Crawler directives do not
restrict access. Protect private previews separately.

After content and domain approval, set these **before building** in production only.

- `NEXT_PUBLIC_SITE_URL` must be the verified public HTTPS origin without credentials, path, query or fragment. Confirm ownership and reachability separately.
- Set `SITE_ENV=production` and `ALLOW_INDEXING=true` only for the public deployment.
- Build a separate artifact for each environment. Restarting cannot change prerendered directives.

Check the deployed homepage canonical and Open Graph URL, robots rules and sitemap before submission.
Only the homepage is listed. Keep social imagery and accommodation schema deferred until verified.
The optional Booking.com URL has no effect on search visibility.

See [architecture](../../docs/architecture/public-web-architecture.md) and
[design foundation](../../docs/architecture/public-web-design-foundation.md).

## Known limitations

The scaffold favicon awaits an approved replacement. The homepage is intentionally minimal.
The existing ESLint 10 peer warning concerns eslint-plugin-import 2.32.0,
eslint-plugin-jsx-a11y 6.10.2 and eslint-plugin-react 7.37.5. Their declared ranges stop
at ESLint 9. Keep lint checks enabled and revisit when compatible releases are available.

## Phase 1.3.3E-F verification

Frozen install, lint, typecheck, production build and Git whitespace checks passed.
The production build on port 3100 returned 200 for Home, 404 for an unknown route,
a disallow-all robots file and an empty sitemap under preview defaults. Chrome checks
at 375, 768 and 1440px confirmed aligned headings, local fonts, keyboard focus,
working navigation and no horizontal overflow on both pages. No unexpected console
errors appeared. Separate configuration checks covered five indexing combinations
and seven invalid origins. Live production indexing remains untested.

One local Lighthouse run scored 77 performance, 100 accessibility, 100 best practices,
63 SEO and 100 agentic browsing. The preview deliberately failed crawlability.
Repeat the audit on the approved production build.
