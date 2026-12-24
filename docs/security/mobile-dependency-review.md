# Mobile dependency review, 24 December 2026

Compared the workspace lockfile before and after adding expo-secure-store 58.0.4 and expo-sqlite 58.0.20. Both pnpm audit and pnpm audit --prod returned exit code 1 on both runs. Advisory metadata comes from the registry audit responses linked below. Production scope describes the dependency graph. It does not establish that a function executes on a phone.

| Check | Before | After |
| --- | --- | --- |
| Full | 2 high, 11 moderate | 2 high, 11 moderate |
| Production | 2 high, 9 moderate | 2 high, 9 moderate |

## Paths and residual exposure

The letters map each finding to its installed version, parent ranges, exposure and follow-up. Paths start at apps/mobile. Equivalent peer paths are grouped.

- **A, minimatch**. Production graph through expo 58.1.5 > @expo/fingerprint 0.22.0 > minimatch 10.2.6 (^10.2.6). Also development through B > minimatch 9.0.9 (^9.0.4), C > minimatch 10.2.6 (^10.2.2) and test-exclude 7.0.2 directly (^10.2.2). Fingerprinting is build tooling. The installed fingerprint source documents optimization level 1. Keep file patterns trusted, avoid relying on escaped globs for access control and track fingerprint and Jest upgrades.
- **B, glob 10.5.0**. Development only through Jest > @jest/core > jest-runtime > @jest/transform > babel-plugin-istanbul > test-exclude 7.0.2 > glob (^10.4.1). Test coverage traversal may outlive a timeout. Restrict CI workspaces. Even test-exclude 8 currently depends on glob 13.
- **C, glob 13.0.7**. Development only through Jest > @jest/core > jest-runtime, jest-config or @jest/reporters 30.5.2 > glob (^13.0.6). Avoid externally supplied ignore patterns. Wait for compatible Jest support for glob 14.0.6 or newer.
- **D, css-what 6.2.2**. Production through react-native-svg 15.16.0 (also used by lucide-react-native 1.95.0) > css-select 5.2.2 (^5.1.0) > css-what (^6.1.0). The app uses local native shapes and icons. No externally supplied CSS or selector serialization was found in the screen code. Imported markup could change exposure.
- **E, domutils 3.2.2**. Same production SVG chain through css-select > domutils (^3.0.1). There is no feed import or external document ingestion in the current UI. Malformed documents could affect processing time and memory if those paths are introduced. Keep external XML, HTML, feed and SVG parsing out of this client pending remediation. No claim of unreachability is made.

| Advisory | Path | Severity | Potential effect | First reported fix |
| --- | --- | --- | --- | --- |
| [GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249) | A | moderate | Pattern expansion can exhaust resources at optimization level 2 or higher | 11.0.1 |
| [GHSA-c859-jr93-m5j4](https://github.com/advisories/GHSA-c859-jr93-m5j4) | A | moderate | Literal escape errors can overmatch or miss files | 11.0.8 |
| [GHSA-3g3m-2fjr-6pw4](https://github.com/advisories/GHSA-3g3m-2fjr-6pw4) | B | moderate | Traversal may continue after cancellation | 14.0.0 |
| [GHSA-qxr8-q827-836c](https://github.com/advisories/GHSA-qxr8-q827-836c) | C | moderate | Ignore patterns can cause excessive expansion | 14.0.6 |
| [GHSA-4x64-245j-54h4](https://github.com/advisories/GHSA-4x64-245j-54h4) | D | moderate | Selector serialization may inject CSS delimiters | 8.1.0 |
| [GHSA-2xp8-p559-r942](https://github.com/advisories/GHSA-2xp8-p559-r942) | D | moderate | Nested selector parsing can overflow the stack | 8.1.0 |
| [GHSA-9j36-46c5-8qff](https://github.com/advisories/GHSA-9j36-46c5-8qff) | D | moderate | Serializing nested selector trees can overflow the stack | 8.1.0 |
| [GHSA-42h4-gpjh-8xhf](https://github.com/advisories/GHSA-42h4-gpjh-8xhf) | E | high | removeSubsets can consume excessive CPU on large trees | 4.1.0 |
| [GHSA-qx47-vpjg-465w](https://github.com/advisories/GHSA-qx47-vpjg-465w) | E | moderate | find and findAll can take quadratic time | 4.1.0 |
| [GHSA-f3vc-4w2g-4762](https://github.com/advisories/GHSA-f3vc-4w2g-4762) | E | moderate | Text extraction can exhaust the stack | 4.1.0 |
| [GHSA-5pwf-qwq7-cwxj](https://github.com/advisories/GHSA-5pwf-qwq7-cwxj) | E | moderate | Deep lookup traversal can exhaust the stack | 4.1.0 |
| [GHSA-pvqx-4ghw-x6gp](https://github.com/advisories/GHSA-pvqx-4ghw-x6gp) | E | moderate | Node position comparison can take quadratic time | 4.1.0 |
| [GHSA-67qx-9g9r-35qr](https://github.com/advisories/GHSA-67qx-9g9r-35qr) | E | high | Nested feed processing can multiply media objects | 4.1.0 |

## Decision

No listed fix satisfies the relevant parent ranges. Registry checks found that react-native-svg 15.16.2 still requests css-select ^5.1.0. Track an [Expo-compatible SVG release](https://docs.expo.dev/versions/latest/sdk/svg/) supporting updated selector dependencies. The latest fingerprint and Jest runtime ranges checked still require the older major lines. Re-run both audits and review the high findings before distribution or accepting documents. Apply supported upgrades after release-age eligibility and repeat native verification. No overrides, warning exclusions or pnpm policy changes were applied.

The earlier [plist advisory](https://github.com/advisories/GHSA-rwwr-mcmf-whxp) is absent in these audits. The installed 3.1.1 falls outside the revised 5.0.0 range.

pnpm peers check reports ESLint 10.17.0 against eslint-plugin-import 2.32.0 in mobile and admin, plus eslint-plugin-jsx-a11y 6.10.2 and eslint-plugin-react 7.37.5 in admin. Their published peer ranges still end at 9.x. Keep the existing mobile compatibility adapter and all rules active until supported releases are available. pnpm also lists expo-sqlite package skills awaiting approval. No skill installation was approved or needed for the library.

## Phase 1.3.5H recheck

On 24 December 2026 both audits again exited 1 with the same identifiers, installed versions and counts above. Current upstream dependency ranges still exclude every listed patched major. No compatible security upgrade was identified, even before the workspace release-age filter. No dependency changes were made in this review. Frozen installation passed supply-chain checks. Expo Doctor passed all 20 checks and native autolinking reported no issues. These compatibility checks do not resolve the audit findings.

Before distribution, recheck the supported parent ranges, remediate or formally assess all residual risk, and repeat the two audits, regression suites and native acceptance checks. The two high domutils findings remain open.

## Phase 1.5 registry review

The new full and production audits match the advisory table and scopes above (13 and 11 respectively). Both high findings remain in domutils. react-native-svg 15.16.2 still requires css-select ^5.1.0, which selects domutils ^3.0.1 and css-what ^6.1.0. The available minimatch 10 and glob 13 releases still precede the patched majors. No compatible fix identified. ESLint 10.17.0 remains outside import 2.32.0, react 7.37.5 and jsx-a11y 6.10.2 peer support. Recheck on each PR. CI reports these as failures and grants no exemptions.
