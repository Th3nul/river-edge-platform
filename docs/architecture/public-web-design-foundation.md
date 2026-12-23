# Public website design foundation

## Colour and contrast

Use the semantic Tailwind utilities defined in `apps/web/src/app/tokens.css`. Keep raw palette values out of components.

| Palette | Value | Role |
| --- | --- | --- |
| Deep Forest | #163D35 | Primary action, heading, focus |
| River Green | #32685A | Secondary action, link, success |
| Sage | #A7B9A5 | Decorative divider |
| Warm Ivory | #FAF8F3 | Page background |
| Sandstone | #E8DFD0 | Muted surface |
| Muted Gold | #B08B55 | Decorative accent only |
| Charcoal | #202824 | Body and active text |
| White | #FFFFFF | Surface and filled action labels |

On ivory, charcoal measures 14.23:1, forest 11.29:1 and river 6.06:1. White labels measure 11.98:1 on forest and 6.44:1 on river. On sandstone, the darkest background intended for body copy, success, warning (#784509) and error (#982F2B) measure 4.87:1, 5.99:1 and 5.73:1 respectively. Pair state colours with explanatory text. Gold on ivory measures 2.97:1. Avoid gold and sage for text or essential control boundaries.

## Type and rhythm

Fontsource supplies Cormorant Garamond Latin 600 for headings and variable Manrope for body and navigation. Use regular and semibold for most text. Geist Sans remains a fallback and Geist Mono supports code. Check glyph coverage before adding languages.

Use one h1 and nest headings in order. Display type scales from 3 to 6.5rem. Body text scales from 1 to 1.125rem with 1.7 line height. Use the Tailwind spacing scale for local gaps. The site container caps at 76rem including 1.25 to 5rem gutters. Limit reading blocks to 42rem. Section padding scales from 3.5 to 8rem. Prefer flat surfaces and reserve the raised shadow for elevated content.

## Components and interaction

Import named components from `@/components/ui/<file>`. They require no client boundary of their own.

- Container aligns content with the header. Section includes a Container and supplies vertical padding. Connect its aria-labelledby to a visible heading ID.
- SectionHeading defaults to h2. Choose h1 or h3 with the as prop according to document structure.
- TextLink uses Next Link for destinations. Keep links underlined and omit unavailable destinations.
- Button defaults to a non-submitting native button. Use secondary for a lower-priority action, type="submit" for form submission and disabled for unavailable actions. Attach interactive handlers inside a client boundary.

Keep keyboard outlines visible and preserve 44px minimum control heights for buttons and navigation. Use 160ms feedback and reserve 280ms for larger transitions with natural easing. Reduced motion removes transitions and minimizes animations. Avoid motion-dependent information.

## Sharing tokens

Keep primitive values, semantic aliases and Tailwind bindings separate. When a second app needs the scale, move shared values into `packages/design-tokens` and keep web-specific font loading, responsive CSS and Tailwind bindings in the web app. Verify contrast and rendering in each consumer.
