# Shared workspace packages

The root pnpm workspace owns `apps/*` and `packages/*`. Keep one lockfile and use explicit `workspace:*` references. All four packages are private. Use only declared package exports. The libraries ship TypeScript source to workspace consumers and require no separate JavaScript build. Tests and the CSS generator run under Node 24. Runtime modules do not import Node, React, Next.js or Expo.

| Package | Responsibility | Consumers |
| --- | --- | --- |
| @river-edge/types | Decimal text, ApiStatus and normalized client failures | Mobile formatter and API client |
| @river-edge/api-client | Injected JSON transport and per-request cancellation | Admin server, mobile and [local diagnostic](api-foundation.md) |
| @river-edge/design-tokens | Typed palette and generated CSS custom properties | All three apps |
| @river-edge/config | Strict compiler presets and tools for checking packages | All applications and TypeScript libraries |

Config has no workspace dependencies. Types and tokens extend the library preset. The API client imports types only. No package imports application code. Keep application environment validation, font loading, routing and UI composition with each application.

## Type and API boundaries

```ts
import type { DecimalString } from "@river-edge/types";
import { createClient } from "@river-edge/api-client";
import { palette } from "@river-edge/design-tokens";
```

DecimalString names an exact string representation and excludes numbers. It does not validate syntax or scale. Mobile validates LKR display input and preserves digits. Spring Boot owns arithmetic, rounding, authorization and domain validation. ApiFailure describes local outcomes. No backend DTO, paging, currency catalog, calendar or connectivity contract is finalized here.

Construct a client with an application-approved origin, a version such as v1 and an injected Fetch implementation. The API prefix is `/api/{version}/`. No business route is defined. An illustrative call inside a future adapter would be:

```ts
const api = createClient({ origin: approvedOrigin, version: "v1", fetch: transport });
const result = await api.request({ path: relativePath, query, signal, decode });
```

- Pass a path of slash-separated letters, digits, underscores or hyphens with no leading slash. Use separate string query parameters. Absolute URLs, traversal, encoded separators, user information and base paths are rejected. The client permits HTTPS and limited development HTTP hosts. Applications must first enforce their stricter environment policies. Never use a caller-supplied origin for a privileged request.
- GET has no body. Mutations accept JSON values. Headers are fixed. Each call has its own abort controller and timeout (15 seconds by default, overridable per client or request). Timeouts cover the provider, transport and response handling. Cancellation cannot reverse a server write. There are no retries.
- A synchronous decoder validates unknown JSON and throws on incompatible data. Success carries status and data, with undefined for 204 or 205. Invalid content and schema errors return invalid-response. HTTP errors expose status. For 400 and 422 a provisional nonempty errors array yields only an issue count. Network, timeout, cancellation, credential and invalid-request failures omit raw exceptions and bodies.
- Redirects are forbidden. A surfaced redirect is classified separately. A Fetch rejection under redirect error mode can appear as a network error. Supply only a trusted transport that actually enforces redirect rejection and omission of ambient credentials. Do not use a native implementation that follows redirects silently. Confirm native behavior before integration. Node mocks cannot establish transport compliance.
- Future authentication may inject an HTTPS-only bearer provider for one request at a time. It must enforce session and MFA boundaries. Do not persist, refresh or log tokens here. Keep admin settings server-only. Mobile bundle settings are public. No app currently dispatches business requests.

## Tokens and configuration

Edit `packages/design-tokens/index.ts` and run `pnpm --filter @river-edge/design-tokens run generate`. Review and commit the resulting palette.css alongside the source. Its deterministic comparison is part of the tests. Web and admin use `@import "@river-edge/design-tokens/palette.css";` and map `var(--re-forest)` and related values in their local Tailwind themes. Mobile uses `palette.forest` directly. Keep status colors, type scales, spacing, motion and touch targets local where designs differ.

The base preset enables strict checking without emission. Next.js projects inherit next.json and retain local plugins, aliases and generated type includes. Mobile extends the Expo preset then base.json, preserving native conditions and JSX. Libraries use library.json for bundler resolution and Fetch type declarations. Web and admin retain TypeScript 5.9 and mobile retains 6.0. The config package's lint command checks all shared sources. Each app retains its framework lint rules.

## Verification

Run from the repository root.

```sh
pnpm install --frozen-lockfile
pnpm --filter '@river-edge/*' run typecheck
pnpm --filter @river-edge/config run lint
pnpm --filter '@river-edge/*' run test
pnpm --filter web run test
pnpm --filter admin run test
pnpm --filter mobile run test
```

Compile-time contract assertions run with typechecking. Runtime checks use Node test and isolated transports. The public URL cases live in web, administrative origin checks in admin, and emulator and release origin tests in mobile. Repeat both Next.js builds, production browser checks, Expo diagnostics and both exports after changing shared exports. See the [mobile security review](../security/mobile-dependency-review.md) for outstanding dependency findings. Physical mobile acceptance remains deferred.

## Phase 1.3.6 verification

Normal and frozen installation, shared lint and typechecks, 17 shared tests, 7 web tests, 19 admin tests and 37 mobile tests passed. Six public environment cases moved from admin to web to remove a cross-app source import. Both Next.js production builds passed. Chrome comparisons at 375, 768 and 1440 pixels matched the baseline for sampled geometry, typography and colors. Local fonts and indexing protections were verified.

A WebKit resize case exposed an open mobile drawer after widening. After adding a window resize check and asserting that the drawer opens before resize, all 14 dashboard cases passed in each of Chrome, Firefox and WebKit. Expo Doctor passed 20 checks. Autolinking, both production JavaScript exports and loopback Metro startup and shutdown passed. Native acceptance remains deferred.

The full and production audits retained 13 and 11 findings respectively, including two high findings in each. Existing ESLint peer warnings remain open. No new external package versions were resolved.
