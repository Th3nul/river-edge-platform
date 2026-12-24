# Mobile design system

The admin and mobile apps share the River Edge palette and bungalow drawing. Mobile owns its logical units, font aliases, safe areas and interaction rules. If a shared token package becomes useful, extract plain values and map them to native styles and web CSS independently.

## Visual language

Use `src/theme/tokens.ts` for semantic roles.

| Role | Value and use |
| --- | --- |
| Primary, pressed, active | #163D35, #24564B, #32685A for actions, selected dates and navigation |
| Soft, background, surface | #EAF2EF for emphasis, #F6F7F8 canvas, #FFFFFF panels |
| Foreground, secondary | #18201E text, #596762 supporting and unavailable labels |
| Border, disabled surface | #E3E8E6 for separators and inactive control backgrounds |
| Focus | #006861 for focus outlines |
| Success, warning, error, information | #146442, #854B08, #AA2828, #245D89 on white with explicit text |
| Overlay | Translucent dark forest behind a modal |

Use the 4, 8, 12, 16, 24 and 32 unit scale. Controls, panels and sheets use radii of 10, 16 and 22. Reserve shallow shadows for cards. Screens center content up to 640 units and navigation up to 720. Use 22-unit outline tab icons. Aim for 48-unit targets. Calendar cells retain 48 units of height and share seven columns on compact screens.

## Components

- `Screen` owns the top and side safe areas, scrolling and keyboard avoidance. The bar owns the bottom inset. Sheets handle their own insets and scroll independently.
- `AppText` uses local Geist regular, medium and semibold with system fallback. Use title 30/38, section 19/26, body 16/24, label 15/22 and caption 12/17. Use the number variant for local Geist Mono with tabular digits. Preserve system scaling except for the decorative monogram.
- Use `ScreenHeader` and `SectionHeader` for reading order. Group related content with `Card` or `Separator`. Give a `Badge` meaningful status text.
- Give `Button` and `IconButton` actionable labels. Loading and disabled states block invocation. Keep `Input` labels visible and announce validation errors.
- Use `EmptyState` for explanations, `ErrorState` for failures and `LoadingState` for progress messages. Unavailable data must never imply a zero balance or open room.
- `ActionSheet` uses a native modal with a labelled close button, Android back handling, backdrop dismissal and accessibility focus transfer. Restore focus on iOS dismissal and after Android fade completion using a timed fallback. Verify timing with TalkBack before release.
- Tab highlights transition briefly and screens and sheets fade. Respect system reduced motion, including changes while running. Keep action feedback and selected states visible without movement.

## Deferred native acceptance

Check narrow phones, landscape, tablets, large text, screen readers and keyboard input on both platforms. Confirm the calendar switches to a full-date list when needed, the current day remains distinct when selected, navigation respects gesture insets and the sheet closes and restores focus. Check Android back history, Colombo midnight rollover and resume from background. Renderer tests cannot certify native layout or assistive technology behavior.
