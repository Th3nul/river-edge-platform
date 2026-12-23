# Administrative design system

The shell supports daily operations on a shared visual foundation with the public website. Admin uses denser spacing, neutral surfaces and Geist throughout. Keep the implementation local to `apps/admin/src` until shared tokens can be extracted without coupling deployments.

## Theme and layout

Define Tailwind 4 tokens in `app/tokens.css`. Use semantic utilities in components.

| Tokens | Values | Use |
| --- | --- | --- |
| primary, primary-hover, active | #163D35, #24564B, #32685A | Sidebar, interaction and selected destination |
| background, surface, soft | #F6F7F8, #FFFFFF, #EAF2EF | Canvas, content and subtle emphasis |
| foreground, secondary, border | #18201E, #596762, #E3E8E6 | Text, supporting text and decorative dividers |
| success, warning, error, info | #176344, #864707, #A22B34, #24558A | Textual status and feedback |
| disabled, disabled-surface | #596762, #EDF0EF | Unavailable controls |
| focus, sidebar-focus | #157263, #C1F2D9 | High-contrast outlines on light and dark surfaces |

Contrast ratios measured from the tokens include 15.49:1 for primary text and 5.53:1 for secondary text on the workspace, 6.44:1 for white on active green and 5.17:1 for disabled text on its surface. Focus colours contrast 5.41:1 with the workspace and 5.20:1 with active green. Use stronger borders for inputs and never convey status by colour alone.

Geist Sans handles labels and headings. Use the numeric utility for locally bundled Geist Mono with tabular figures. The displayed date uses the device clock in Asia/Colombo. It is informational. Business dates must come from the backend.

Use Tailwind's 4px spacing scale, 44px control targets, 8px control corners and 14px panel corners. The frame shares fluid gutters and an 86rem maximum width between the header and main content. Keep shadows subtle. Interaction feedback lasts 150ms and panels move over 220ms. Reduced motion removes transitions and animations.

## Components

Import named primitives from `components/ui`. Keep the page and its content server-rendered. Add event handlers only inside client boundaries.

- `button.tsx` exports Button and IconButton. Use native disabled state, explicit submit types and a descriptive label for every icon action. Use links for destinations.
- `input.tsx` exports Input with a required label and ID. Validation errors are associated with the field.
- `surfaces.tsx` exports Badge, Card, Separator and Skeleton. Give badges meaningful text and mark loading regions busy while decorative skeletons are visible.
- `states.tsx` exports PageHeader, EmptyState and ErrorState. Use one page h1, h2 for status headings and actionable recovery only when implemented. Use alerts for errors that need immediate attention.
- `tooltip.tsx` adds visual labels to compact navigation on hover and focus. Escape dismisses them. Preserve trigger names independently of tooltip visibility.

## Navigation

Overview contains Dashboard and Calendar. Dashboard at `/` is the only live destination. A clock marks planned features and matches the sidebar legend. Operations, Finance, Reports & Analytics, Content & alerts and Administration are disclosure buttons. Their planned items are plain list text. Keep the full hierarchy in `config/navigation.ts`. Add links only when their routes exist. Derive the active link and breadcrumb from the current route when adding a second page.

At 64rem and above the 260px sidebar collapses to 76px. A server snapshot avoids reading browser APIs during hydration. Desktop preference uses `river-edge.admin.sidebar` in local storage and falls back to memory. Store no identity or session data there. From 48rem to 64rem the rail starts compact with a separate session-only toggle. The navigation region scrolls independently.

Below 48rem a native modal dialog provides focus containment and makes the underlying document inert. Opening focuses the close control. Escape, close, backdrop and Dashboard navigation dismiss it. The opener takes focus before activation, including in WebKit. Tab and Shift+Tab wrap between the first and last drawer controls. Native close restores trigger focus. Document scrolling is locked while open. Keyboard users can skip navigation.

## Boundaries

See [admin architecture](admin-web-architecture.md) for authentication, mandatory MFA and backend authorization requirements. The illustration is decorative. The empty state indicates disconnected data and makes no claims about actual activity.

## Hardening notes

Use the existing active surface, a high-contrast inset edge, semibold label and aria-current on Dashboard. The planning legend remains outside the scrollable region. Navigation labels wrap under enlargement while icons keep their width. Calendar is explanatory text. In compact mode its icon can receive focus for a keyboard label without activating or linking anywhere. Content & alerts groups documents, website content and notifications. Keep account controls under Administration.

The regression suite scans expanded and compact navigation, the mobile dashboard and an open drawer with axe. It checks reduced motion, enlarged text, small screens and the position of the last planned item relative to the legend. See [test instructions](../../apps/admin/README.md).
