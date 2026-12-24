# River Edge mobile architecture

## Scope and runtime

The private `mobile` package targets Android and iOS for the three authorized River Edge Bungalow administrators. It currently displays a disconnected workspace. No sign-in, privileged operations, backend calls, local business records or device permissions are required.

This is a minimal manual Expo Router setup. It uses the stable [Expo SDK 58 matrix](https://docs.expo.dev/versions/latest/) and [Router installation guide](https://docs.expo.dev/router/installation/). React Native 0.88.2 uses React 19.3.0 here. The web applications retain their own React 19.3.1. Mobile React DOM matches mobile React for peer resolution. The project has no web target.

Use the root pnpm 12 workspace and Node 24. Expo supports isolated pnpm installs and automatic Metro monorepo detection. Keep the default resolver, a single root lockfile and one React Native version. The React Native Metro package aligns the native peer with 0.88.2. It does not replace Expo's bundler configuration. Check native module duplication and each app's resolved React on every SDK change.

## Modules and navigation

Paths are relative to `apps/mobile/src`. Add future folders only when they contain implementations.

- `app/_layout.tsx` loads three bundled Geist Sans weights and Geist Mono, validates public configuration and renders the Expo Router slot. Asset failure falls back to native text. Use the Router safe-area provider and scrollable content for small screens and larger text.
- `app/(workspace)/index.tsx` owns the current root screen. Parenthesized groups organize screens without changing their URL. The name of a route group grants no protection.
- Reserve `app/(auth)/` for sign-in, authenticator enrollment and TOTP challenge screens. Add a protected workspace boundary before adding sensitive screens. Deep links and restored navigation state must pass the same checks.
- `theme/tokens.ts` holds mobile colours and font aliases aligned with admin. Use React Native logical units, system font scaling, visible focus and comfortable native targets. Keep future shared controls in `components/ui/` and shell controls in `components/navigation/`.
- Put business-specific views, validation and types under `features/<feature>/`. Keep cross-feature schemas and types in `validation/` and `types/` only when shared. Use `lib/` for pure helpers, `api/` for transport and `storage/` for platform adapters.
- Start with component state. Separate session state, remote data and durable drafts. Introduce shared state or query tooling only when real use cases require it.
- Keep deterministic tests in `tests/`. Exercise transport validation and queue policies independently of devices. Run the React Native interaction suite alongside the pure helper tests. Native acceptance covers Android and iOS accessibility, backgrounding, lifecycle and connectivity changes.

## Identity and API boundary

`config/environment.ts` reads only EXPO_PUBLIC_API_ORIGIN. Every mobile setting must be treated as extractable from the shipped bundle. Never embed service-role keys, database credentials or private signing material. Keep the API disconnected when unset. See the [setup guide](../../apps/mobile/README.md) for device-specific origins.

In a future phase, use Supabase Auth for identity and require verified authenticator-based MFA before workspace access. Keep session material behind a SecureStore adapter. Expired sessions must reauthenticate if refresh fails. Prevent access while identity or MFA is unresolved. Clear sensitive cached views on sign-out or account change. Avoid replaying writes when refreshing a session.

Call versioned Spring Boot REST endpoints through a typed client. Spring must verify identity, MFA assurance, administrator status, authorization, validation and audit history on every sensitive operation. Handle 401 and 403 distinctly. Preserve monetary precision across transport and storage. Never contact Booking.com automatically.

## Local storage and future device services

The [offline foundation](mobile-offline-architecture.md) supplies an account-scoped metadata queue. The [storage security guide](../security/mobile-storage-security.md) covers the SecureStore adapter, device-specific behavior and encryption gates. Neither adapter runs on launch. Persist a stable operation ID, base record version and retry state atomically with a queued draft. Revalidate authorization at replay, require backend idempotency and use version checks. Preserve both versions for administrator review on conflicting edits. Retry transient failures with bounded backoff. Separate pending changes from confirmed server records. Resolve device encryption, retention and secure deletion before persisting personal or financial information.

Request camera access only during receipt capture. Keep originals private and require administrator verification of OCR results before posting. Push notifications should carry minimal identifiers. Resolve current authorization before displaying details. No camera, OCR, authentication or notification packages are added for those future features.

## Distribution

Use Expo Go only for compatible early checks. Plan signed development builds for native capabilities, then restricted, approved Android and iOS distribution with device revocation and updates. Distribution restrictions complement mandatory backend authorization. The slug and URL scheme are provisional. No permanent Android package, iOS bundle identifier, Expo project registration, signing credentials or distribution channel has been assigned.

## Workspace navigation

The [mobile design system](mobile-design-system.md) covers native components and safe areas. The workspace layout uses [Expo Router JavaScript tabs](https://docs.expo.dev/router/advanced/tabs/) with history-based back navigation. The screen definitions and custom bar share the four entries in `config/navigation.ts`. Home shows the property and local date. Calendar supports local browsing. Finance explains the unavailable summary and history. More lists planned tools by department without links. The central action opens a modal outside routing. All five planned operations remain noninteractive.

`hooks/useToday.ts` reads Asia/Colombo on minute boundaries and app state changes. `lib/calendar.ts` converts instants to Colombo dates, then uses ISO civil keys and UTC arithmetic for Monday-first weeks. Month changes clamp the day to the last valid date. Today resumes tracking the local date. Explicit selections remain fixed. Availability is unknown throughout.

`lib/currency.ts` formats canonical decimal strings as LKR with two fractional digits. It rejects excess precision and avoids floating-point conversion. Spring Boot owns calculations and rounding.

## Dependency review

See the [mobile dependency review](../security/mobile-dependency-review.md) for production and development findings. Preserve the root release-age rules and build restrictions, including the optional Parcel watcher build denial.
