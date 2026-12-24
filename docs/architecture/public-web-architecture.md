# Public web architecture

The public site lives in `apps/web`. Run pnpm from the repository root. Development and production use port 3100.

## Structure and naming

Paths below are relative to `apps/web/src`. Create folders when their first implementation is needed.

- `app/` owns App Router segments, route metadata and composition. The root layout owns the document, local Fontsource and Geist fonts and shared header. Each page provides one main landmark and a descriptive heading.
- `components/layout/` holds shared site elements such as `site-header.tsx`. Keep route-specific sections in the route's private `_sections/` folder. Move sections shared across routes into `components/sections/`.
- `components/ui/` holds reusable controls with semantic HTML, keyboard access and visible focus. Pass content through props. Keep domain behavior in `features/<feature>/`, alongside its components, types and helpers.
- `config/site.ts` defines the brand, real navigation destinations, optional contact and social details, external listing link and metadata. Omit missing details and their controls. Use only approved public information.
- `config/public-env.ts` reads and validates the public environment. Keep validation local unless another module needs it.
- `lib/` holds shared utilities. Colocate types with their owners and use `types/` for contracts shared across features.

Use lowercase kebab-case for files and routes, PascalCase for components and types, and camelCase for values and functions. Use named exports outside Next.js conventions and `@/` for cross-directory imports.

## Rendering and data

Use Server Components by default. Add `"use client"` at the smallest interactive boundary requiring state, events or browser APIs. Pass only serializable public data across that boundary.

For future data access, call the Spring backend's versioned REST endpoints from server-only modules. Validate responses, map them to public view models and choose caching per endpoint. Keep authorization and business rules in the backend. Booking.com remains an external link. Public booking, registration and automatic availability synchronization are outside scope.

## Environment

No values are required for the current page. Copy `apps/web/.env.example` to `apps/web/.env.local` when confirmed values are available.

- `NEXT_PUBLIC_SITE_URL` sets the validated public HTTPS origin for the metadata base, homepage canonical and Open Graph URL.
- `NEXT_PUBLIC_BOOKING_URL` accepts an HTTPS listing URL on booking.com or a subdomain.

Blank values are omitted. Invalid URLs or embedded credentials fail configuration loading. Treat all public variables as visible to visitors. Never put secrets in them or forward the environment wholesale. Rebuild after changing public values.

## Styling

Keep global defaults and Tailwind theme mappings in `app/globals.css` and `app/tokens.css`. Use semantic utilities such as `text-foreground`, `bg-background`, `font-sans` and `font-mono`. Map future shared design tokens through the existing CSS variables. Keep responsive layout and focus styles close to their components.

## Search and fallback routes

Keep shared title defaults, description and robots policy in the root layout through
`site.metadata`. The homepage owns its canonical and social fields through
`site.homeMetadata` so the 404 cannot inherit a homepage canonical. Next.js supplies
noindex for missing routes. Static pages need no custom loading or client error boundary.

The server reads SITE_ENV and ALLOW_INDEXING at build time. Only a production build with
a validated public origin, SITE_ENV=production and ALLOW_INDEXING=true opens indexing.
The sitemap explicitly includes only the homepage in that case. Review each future public
route before adding it. See the [startup and activation guide](../../apps/web/README.md).

## Homepage navigation and preview photography

The server derives navigation from the active property content. Desktop uses the
primary destinations. Mobile and footer links also expose amenities when present
and the stay section. The home brand links to the start. Components in
`apps/web/src/components/home` compose this homepage. Only serializable link
data passes into the mobile menu. The gallery and the room selector own their
local interaction state. Sample photos and times are for development only.
Verified content currently omits gallery entries, exact directions and contact
actions until confirmed. Files under `public` can still be requested directly.
Exclude preview assets from deployment and verify the hero before launch.

For review, scroll each photo into view and wait for decoding. Never change
image loading attributes during hydration. Verify mobile menu dismissal,
gallery keyboard navigation and focus return, room switching, anchor targets,
reduced motion, and production omission of sample content.
