# Public website verification

## Scope

River Edge Bungalow public website development milestone.

The implementation includes the cinematic homepage, responsive
navigation, property introduction, room showcase, amenities,
photograph gallery, location information, reservation guidance
and footer.

Public booking and customer registration remain outside scope.

## Architecture

- Next.js App Router.
- Server Components by default.
- Client Components for interactive navigation and galleries.
- Strict TypeScript.
- Shared design tokens.
- Locally bundled typography.
- Responsive layouts.
- Configuration-driven property information.
- Environment-controlled search indexing.

## Browser verification

The following checks were performed during development.

| Browser | Test executions | Automated accessibility scans |
| --- | ---: | ---: |
| Chromium | 5 | 11 |
| Firefox | 5 | 11 |
| WebKit | 5 | 11 |
| Total | 15 | 33 |

All 15 browser test executions passed.

All 33 automated accessibility scans completed without
reported automated violations.

Additional checks covered:

- Responsive layout and horizontal overflow.
- Mobile navigation.
- Keyboard navigation.
- Gallery controls.
- Focus restoration.
- Simulated touch interaction.
- Reduced-motion preferences.
- Increased text sizing.
- Production sample-content exclusion.

Automated accessibility testing does not establish complete
WCAG conformance. Manual assistive-technology testing remains
outstanding.

## Performance measurements

Local Lighthouse measurements used three mobile runs and
three desktop runs.

| Category | Mobile median | Desktop median |
| --- | ---: | ---: |
| Performance | 80 | 100 |
| Accessibility | 100 | 100 |
| Best practices | 100 | 100 |
| SEO | 63 | 63 |

Search indexing was intentionally disabled during verification.

Mobile measurements reported slower-than-expected host CPU
performance. Mobile performance requires reassessment using
production hosting and final property assets.

## Typography optimization

Geist Sans and Geist Mono remain available on demand.

Initial font transfer decreased from approximately 214 KB
to 72 KB during the measured optimization experiment.

Cormorant Garamond and Manrope remain the primary typography.

The font optimization reduced transfer size. A consistent
mobile performance score improvement was not demonstrated.

## Contrast review

All 71 sampled pixel-based contrast measurements passed
their configured thresholds.

Repeat contrast verification after replacing photography.

## Development content

Sample photography and property details support local
development and visual review.

Sample property content must not be treated as verified
business information.

Files under the public directory may be directly accessible
even when omitted from rendered production pages.

Exclude unapproved preview assets from deployment.

## Production activation requirements

- Confirm authentic property photography and usage rights.
- Verify room categories, capacity and amenities.
- Confirm telephone and contact information.
- Verify the Booking.com listing URL.
- Confirm the property address and map directions.
- Verify check-in and checkout policies.
- Configure the canonical HTTPS origin.
- Verify production deployment and caching.
- Repeat performance and accessibility testing.
- Complete physical-device and screen-reader testing.
- Review outstanding dependency security findings.
- Explicitly approve public search indexing.

## Verification commands

Run from the repository root.

```text
pnpm install --frozen-lockfile
pnpm --filter web run typecheck
pnpm --filter web run lint
pnpm --filter web run test
pnpm run check:shared
pnpm --filter web run build
pnpm run check:public
git diff --check
```

The cross-browser, contrast and Lighthouse measurements
were performed using separate local verification scripts.

## Release status

Development checkpoint only. Public production activation
remains pending.
