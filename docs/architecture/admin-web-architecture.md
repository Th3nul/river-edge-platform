# Administrative website architecture

The private `admin` workspace in `apps/admin` builds and starts independently of the public site. Both apps use the root pnpm workspace and lockfile. Deploy admin as a separate process and origin. Keep this development environment isolated. See the development authentication section below.

## Development

Run from the repository root with Node.js 24 and pnpm 12.30.1.

```sh
pnpm install
pnpm --filter admin run dev
```

Open http://127.0.0.1:3101. Both scripts bind to loopback until access controls are implemented. Stop the development server before starting production on the same port.

```sh
pnpm --filter admin run lint
pnpm --filter admin run typecheck
pnpm --filter admin run build
pnpm --filter admin run start
```

## Source and routing

Paths are relative to `apps/admin/src`. Use the `@/` alias across directories, kebab-case filenames and PascalCase components. Add directories as their first implementations arrive.

- `app/layout.tsx` sets language, local Geist fonts and noindex, nofollow metadata. Keep admin routes out of all public sitemaps.
- `app/(workspace)/` owns the operations layout and the current root page. Future workspace pages share its navigation and main landmark. Put future sign-in and MFA screens under `app/(auth)/` outside this layout. Group names do not appear in URLs or enforce permissions.
- `components/layout/` holds navigation and layout elements. Keep reusable accessible controls in `components/ui/` and domain components under `features/<feature>/`. Use Server Components by default. Limit client boundaries to interactive controls with minimal serializable props.
- `config/admin.ts` contains display identity and the live Dashboard destination. `config/navigation.ts` defines planned sections without URLs. Keep server configuration in `config/environment.ts`.
- `lib/status.ts` provides an opt-in server-only [Spring diagnostic](api-foundation.md). Keep future REST clients server-only. Keep utilities in `lib/`, shared input and response validation in `lib/validation/` and cross-feature contracts in `types/`. Colocate single-feature types and validation with their owner.

## Environment and API

No environment file is required. Copy `apps/admin/.env.example` to `apps/admin/.env.local` for local overrides. The server-only `ADMIN_API_ORIGIN` defaults to http://127.0.0.1:8082 in development. HTTP is accepted only for local development loopback hosts. Supply an HTTPS origin without credentials, path, query or fragment for production integration. Missing production configuration leaves the API disconnected. Future API calls must fail closed when the origin is absent.

Never expose secrets through `NEXT_PUBLIC_`, browser props, logs or committed environment files. Keep API credentials and session handling on the server. Use versioned REST endpoints, validate responses and avoid shared caching of user-specific data. Keep business rules and sensitive audit records in Spring Boot.

## Future access and operations

Indexing directives provide no access control. Before connecting sensitive data, integrate Supabase authentication for the three authorized administrators with mandatory authenticator-based MFA. Verify the session and MFA state on the server. Spring Boot must independently verify identity, MFA assurance and authorization on every protected operation. Navigation visibility is only a presentation concern.

Keep notification delivery, document access and financial reporting behind authorized backend endpoints. Require administrator verification before posting OCR results. Preserve precise decimal amounts in financial contracts. No authentication, provider SDKs, data access or operational features are included in this batch.

## Phase 1.3.4A-B verification

Installation, admin lint, type generation, strict typechecking, production build, public web typechecking and Git whitespace checks passed. Eight environment cases passed. Production Chrome checks on port 3101 returned HTTP 200 with the expected title, crawler directives, local fonts, keyboard focus and no horizontal overflow at 375, 768 and 1440px. The existing ESLint 10 peer mismatch remains visible in pnpm peers check.

## Workspace shell

The workspace layout passes server-rendered page content through the interactive WorkspaceShell.
The sidebar, header and device-based local date are confined to this client boundary.
The page uses one disconnected state until real data and verified access exist.
See the [admin design system](admin-design-system.md) for tokens, primitives, responsive
thresholds, sidebar preferences and keyboard behavior. Disclosure state and stored layout
preferences never determine permission to view a feature.

## Phase 1.3.4C-E verification

Install, admin lint, admin typecheck, production build and web typecheck passed.
Production Chrome checks at 375, 390, 768, 1024, 1440 and 1920px showed aligned
content without horizontal overflow. Verified desktop persistence, group disclosures,
keyboard and hover tooltips, short-screen scrolling, compact tablet navigation,
mobile dismissal and focus restoration, reduced motion and local font requests.
The existing ESLint peer warning remains. Cross-browser results follow in Phase 1.3.4F-G.

## Planned authentication contract

These are the target controls. The development flow implements only the subset documented below.

1. Keep sign-in, TOTP enrollment and challenge routes in `app/(auth)`. Do not mount the workspace shell or fetch operational data there. Use Supabase Auth for identity and factor verification. Only provisioned administrators may proceed.
2. A server-side session layer will handle cookie lifecycle, refresh, revocation and sign-out. Keep session credentials out of local storage, logs and serialized page props. Use secure, HTTP-only cookies for server-owned sessions, enforce appropriate same-site and request-origin checks, and avoid shared caching.
3. After primary sign-in, route administrators without a verified authenticator to enrollment. Show enrollment material only to that administrator during setup. Require a verified TOTP challenge for elevated assurance. An incomplete, cancelled or expired challenge cannot grant workspace access.
4. Check the verified session and assurance before serving protected workspace content and at each server-side data entry point. A layout redirect alone is insufficient. Spring Boot independently validates the token, administrator status, MFA assurance and operation-specific authorization before accessing records. Audit sensitive operations without logging secrets.
5. On an expired session, attempt a bounded server-side refresh. If unsuccessful, clear session state and sensitive UI, then return to sign-in. Preserve only validated internal return paths. Do not replay writes automatically. Treat 401 as missing or invalid authentication. For 403, show an accessible access-denied state without disclosing protected data or forcing repeated sign-in. Require an explicit MFA-required response before sending a signed-in administrator to a challenge.

See [admin setup and testing](../../apps/admin/README.md) for the verification workflow.

## Phase 1.3.4F-G verification

The frozen installation, admin and web lint, typechecks and production builds passed.
Vitest passed 25 cases. Playwright passed 14 cases each on Chromium via installed Chrome,
Firefox and WebKit. The browser suite includes four axe scans per engine. No automated
violations were reported for the tested states. A failing drawer focus test led to explicit
bidirectional keyboard wrapping. The full suite passed after the fix.

All three engines covered 375, 390, 768, 1024, 1440 and 1920px, a short 1024x420 window,
and a 320x420 screen with 200% text. Chrome at 200% browser zoom also confirmed 44px
controls, no horizontal overflow and the skip link moving focus to main. Manual screen-reader
testing and physical device testing remain outstanding.

Local Lighthouse scores were 79 performance, 100 accessibility, 100 best practices and
50 SEO. The private admin intentionally disallows indexing and has no marketing description.
Keep noindex and nofollow. Reassess performance with the future authenticated shell.

The workspace audit reported no known vulnerabilities at verification time. The existing
ESLint 10 peer mismatch remains for eslint-plugin-import 2.32.0, eslint-plugin-jsx-a11y
6.10.2 and eslint-plugin-react 7.37.5. Recheck their published peer ranges before updates.
No lint rules or dependency checks were disabled.

## Development authentication

The admin app starts at /sign-in. Live mode requires Next development on
127.0.0.1 port 3101, the project-specific RIVER_DEV_PUBLISHABLE_KEY in
the process environment, and Spring on 127.0.0.1 port 8082 with the same
project issuer. Configure the development project for ES256 and TOTP with
signups disabled. Never use production identities or privileged keys.
Production builds deliberately deny login. Keep all services local.

POST /session checks the exact local origin, JSON and an action header.
Supabase credentials remain in a server-only SDK client. A five-minute
pending opaque handle permits factor setup or challenge. A QR is delivered
only to the requesting browser, never inserted as inline markup. Do not
record enrollment screens. Use a dedicated browser profile on this trusted
machine. Loopback HTTP cookies are not isolated by port. Avoid running
untrusted services on the same host or capturing browser traces during sign-in.

GET /api/v1/admin/eligibility accepts a validated active AAL1 or AAL2
administrator and returns one boolean only. It authorizes no operations.
The API checks /api/v1/admin/me after verification and on protected reads.
Add independent checks in each future page, handler and action. Do not cache
private data. The empty workspace remains disconnected from operations.

Local sessions are process-local and may be lost on restart or hot reload.
Five attempts per pending challenge and eight sign-ins per minute per
process are provisional development limits. Active handles expire within
15 minutes or at access-token expiry. Sign-out drops the local handle and
attempts local-scope provider logout. Session expiry requires signing in
again. An outstanding JWT may still work until expiration. There is no
automatic renewal, distributed rate limit, durable revocation, lifecycle audit,
approved recovery flow, or provisioning tool yet. Require secure host-only
cookies over HTTPS, persistent session controls and complete security review
before enabling a deployed environment. Review abandoned factors with the
identity administrator. No automatic deletion of existing factors.

The production browser suite checks anonymous redirects, forged cookies,
cross-origin rejection and responsive sign-in accessibility. The pre-existing
navigation suite runs against an independent display-only Next fixture on
port 3102. That fixture is not an authenticated dashboard test. Run the real
end-to-end enrollment and login separately with a disposable approved identity.
No test results are implied by this document.
