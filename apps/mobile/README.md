# River Edge mobile

Private Android and iOS application for River Edge Bungalow administrators. The workspace is disconnected. No sign-in or backend access is needed.

## Toolchain

Use the repository's Node 24 and pnpm 12.30.1. The selected [Expo SDK 58](https://docs.expo.dev/versions/latest/) requires Node 22.13.x or newer. This project uses Expo 58.1.5, React Native 0.88.2, React and React DOM 19.3.0, Expo Router 58.1.2 and TypeScript 6.0.3. Versions follow the SDK 58 template and the workspace release-age policy. Keep the Expo dependency check separate from web dependency updates.

[Expo Go](https://expo.dev/go) lists SDK 58 as the current supported SDK. Use a matching client for early checks. Native features outside Expo Go require an appropriate development build. Do not register external build services or publish this private app as part of local setup.

## Commands

Run from the monorepo root. No global CLI is needed. The development commands use the same loopback Metro port. Choose one at a time.

```sh
pnpm install --frozen-lockfile
pnpm --filter mobile run dev
pnpm --filter mobile run android
pnpm --filter mobile run ios
```

The Android and iOS shortcuts request a launch through Expo CLI. The iOS simulator shortcut requires macOS. Stop Metro with Ctrl+C. Do not expose Metro or Spring Boot through LAN mode or a public tunnel.

```sh
pnpm --filter mobile run typecheck
pnpm --filter mobile run lint
pnpm --filter mobile run test
pnpm --filter mobile run check:deps
pnpm --filter mobile run doctor
pnpm --filter mobile exec expo-modules-autolinking verify
pnpm --filter mobile exec expo export --platform android --output-dir dist/android --max-workers 2
pnpm --filter mobile exec expo export --platform ios --output-dir dist/ios --max-workers 2
```

Doctor uses a pinned CLI via pnpm dlx. Diagnostics require registry and Expo connectivity. The exports produce ignored Hermes bundles, not installed applications or signed binaries.

## Native testing

- **Windows** supports Metro, TypeScript, lint and both JavaScript exports. Local Android builds need the [Android toolchain](https://docs.expo.dev/workflow/android-studio-emulator/). Expo recommends JDK 17. Use a mobile-specific JDK selection and retain Java 21 for Spring Boot. Install Android Studio, Android SDK platform 37 for SDK 58 compilation, build tools and platform tools with ADB. Use an emulator with a virtual device or an authorized USB device. Verify the target with `adb devices`.
- **iOS** requires a Mac with [Xcode and the simulator](https://docs.expo.dev/workflow/ios-simulator/) for local native builds and simulator testing. SDK 58 lists Xcode 26.4+ and iOS 16.4+. Device builds require Apple signing. Windows cannot run the iOS simulator.
- On each target verify cold launch, safe areas, local Geist loading, enlarged text, screen-reader order, landscape and return from background. Verify that the disconnected screen performs no operational requests.

## Environment and local networking

Leave the API setting empty. For later integration copy `.env.example` to the ignored `.env.local`, set only `EXPO_PUBLIC_API_ORIGIN` and fully reload the app. These values are [embedded into the client](https://docs.expo.dev/guides/environment-variables/). Never store credentials in them. The setting accepts only an origin without user information, paths, query or fragment. Only explicit calls to `checkMobileStatus` in `src/lib/status.ts` use the origin. An unset origin returns null. Screens and the offline queue never call it. See [local verification](../../docs/architecture/local-environment.md).

| Target | Future API configuration |
| --- | --- |
| Android Studio emulator on the backend host | `http://10.0.2.2:8082` reaches the host loopback alias. |
| iOS simulator on the same Mac as Spring Boot | `http://127.0.0.1:8082` |
| Authorized Android USB device | Use `adb reverse tcp:8083 tcp:8083` for Metro. For future local API testing, use `adb reverse tcp:8082 tcp:8082` and `http://127.0.0.1:8082`. Remove only mappings you created with `adb reverse --remove tcp:8083` and `adb reverse --remove tcp:8082`. |
| Physical iPhone or remote simulator | Leave blank until an approved private HTTPS endpoint and a device-accessible development build are available. |
| Production | Explicit approved HTTPS origin. There is no automatic fallback. |

A phone's localhost refers to the phone. Scanning a loopback Metro URL on another device does not connect it to this computer. Keep the backend bound to 127.0.0.1. Native platform transport policy can further restrict HTTP. Do not relax production transport security.

See [mobile architecture](../../docs/architecture/mobile-architecture.md) for security, storage, synchronization and distribution boundaries.

## Testing and current limits

Run the test command above with Node 24. It runs the original API-origin regressions and local calendar, currency and navigation checks using Node, then Jest in non-watch mode with React Native Testing Library. Renderer tests replace native surfaces, fonts, animation and the clock. They verify component interactions without a simulator.

Physical testing is deferred. When scheduled, use the [native acceptance checklist](../../docs/architecture/mobile-design-system.md#deferred-native-acceptance) on Android and iOS. Include the home illustration, tab labels, modal backdrop and close action, disabled actions, dates around leap day, Today, finance disclosure and all four More groups. Verify that no workspace interaction sends operational requests.

## Storage and offline verification

The mobile foundation uses expo-secure-store 58.0.4 and expo-sqlite 58.0.20. Both factories remain disconnected from screens. Leave public API configuration blank. No account, credentials or database setup is needed. Keep the native backup exclusions in app.json. Native package or config plugin changes require a rebuilt native client for acceptance testing.

Run the commands above plus the following from the root.

```sh
pnpm peers check
pnpm audit
pnpm audit --prod
git diff --check
git status --short --untracked-files=all
```

Phase 1.3.5H passed 31 Node checks and 6 renderer checks. Node uses an injected memory driver for SecureStore and real in-memory SQLite with a Node transaction adapter. Neither exercises Expo on a device. Check migration and rollback behavior, interruption recovery, account switching, key invalidation and cleanup on both platforms when native testing resumes.

Read the [offline lifecycle](../../docs/architecture/mobile-offline-architecture.md), [storage release gates](../../docs/security/mobile-storage-security.md) and [open audit findings](../../docs/security/mobile-dependency-review.md) before adding any data or transport.

## Consolidated checkpoint, 24 December 2026

Frozen installation, mobile TypeScript and ESLint, all 37 mobile tests, Expo dependency validation, Doctor (20/20), native autolinking and both production JavaScript exports passed. Metro returned a running status on 127.0.0.1 port 8083 and released the port after shutdown. Web and admin typechecks and lint passed, as did all 25 admin component tests. Git whitespace validation passed.

Release remains blocked by unresolved security review (13 full audit findings, 11 production findings including 2 high), deferred native acceptance, missing authentication, mandatory MFA and backend authorization, and the storage and synchronization gates linked above. The frontend remains disconnected. Never use operational records for this checkpoint.
