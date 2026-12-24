# Mobile offline architecture

## Lifecycle and boundaries

The disconnected screens have no persistence side effects. The future authenticated coordinator opens one `openWorkspaceQueue` handle for an opaque account UUID after session and MFA validation. Inject a clock in epoch milliseconds, a trusted unique UUID generator and a random sample in [0,1) for jitter. Close the handle before switching accounts. A namespace alone cannot authorize access.

`storage/sqlite.ts` implements the repository interface from `offline/queue.ts`. The database factory opens workspace.db on demand. Transactions run serially on each handle using [Expo exclusive transactions](https://docs.expo.dev/versions/latest/sdk/sqlite/). SQL uses the callback connection, which has independent settings. Bind all record values. Only static migrations and an internal migration number use direct execution. Close waits for queued work and rejects subsequent transactions. Transaction errors are sanitized. Reload state before deciding whether to retry an unsuccessful command.

Local PRAGMA user_version migrations are append-only and independent of PostgreSQL and Flyway. Initialization applies missing versions in order in one transaction and refuses newer schemas. Version 1 creates draft metadata and operations. Version 2 adds a processing index and per-account last acknowledgement timestamp. No payload, path, document, customer, amount, secret or server response body is stored. Schema migration and acknowledgement rollback are exercised against real in-memory SQLite through Node 24. Native Expo driver behavior remains to be verified.

## Operation rules

Only reservation drafts, expense drafts, unposted payment drafts and pending attachment references are eligible. Unknown actions fail closed. Spring Boot must confirm reservations, room allocations, invoice numbers, checkout, payment and refund posting, financial corrections and availability. An acknowledged draft is still a draft for business purposes.

| Current state | Allowed next step |
| --- | --- |
| draft | Enqueue explicitly or cancel |
| pending | Claim atomically for processing or cancel |
| processing | Match a verified response or recover an abandoned attempt at startup |
| failed | Explicit due retry for transient or interrupted attempts, or cancel |
| conflict | Review the base and server versions, then cancel the superseded operation before creating a separate reviewed draft |
| succeeded, cancelled | Terminal |

One operation per account and draft ID. Unique operation IDs and idempotency keys prevent duplicate insertion. A revision guards stale responses and updates. Responses are copied before transaction scheduling. An accepted numeric version cannot precede the draft base version. Per-account acknowledgement time cannot move backwards when the device clock changes. It is a local observation, never a server synchronization cursor. The transport must validate authenticated response identity, outcome, version and token before calling respond. No network client or success simulator is wired. Acceptance and sync metadata commit together. Cancellation stops local replay and cannot undo a server write.

For transient failure or interruption, schedule at most four retries with delays of 2, 4, 8 and 16 seconds plus up to 50 percent jitter. Reuse the idempotency key. Permanent rejection and exhaustion stop retries. Only recover at startup with no live worker. Reconcile ambiguous outcomes with the server before resubmission. Keep conflicts out of automatic retry and never overwrite the remote version blindly.

## Future synchronization

`offline/policy.ts` evaluates device connectivity, separately observed backend reachability, authenticated authorization and unresolved conflict. Network availability means the backend state is unknown until independently established. Refresh stale evidence after network, account or lifecycle changes. Readiness requires explicit online, reachable and authorized signals with conflicts explicitly cleared. Require readiness before dispatch. There are no requests, reachability probes, schedules or automatic replays.

Spring Boot must verify authorization and MFA on every operation, scope idempotency to the account and request, reject mismatched reuse, atomically persist effects and outcomes, and support reconciliation and version checks. Client keys alone cannot guarantee exactly-once execution. Keep server audit history authoritative. Resolve [storage release gates](../security/mobile-storage-security.md) before adding payloads or real account information.
