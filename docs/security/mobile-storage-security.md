# Mobile storage security

## Current boundary

The disconnected application does not open a vault or database, authenticate, persist operational information or run a background worker. The native factories in `src/storage/native.ts` are opt-in. Do not connect them to business screens before identity, mandatory MFA, account separation and data protection have been reviewed.

## Session material

`openVault` uses [Expo SecureStore](https://docs.expo.dev/versions/latest/sdk/securestore/) 58.0.4. Supply an opaque account namespace with no personally identifying information. The adapter restricts names to riveredge.v1 plus scope and either session or refresh. Only future session material belongs here. Never store administrator passwords, TOTP seeds, service keys, database credentials, records, receipts or attachment contents.

A missing item returns null. An unavailable driver or failed operation throws a sanitized SecureStorageError. Treat unreadable, expired or invalidated sessions as requiring authentication. Never log values, include them in crash reports or fall back to ordinary files, SQLite or public environment settings. Availability alone does not prove a key can be read or written. Keep values small and handle native size limits. Use one vault instance per active namespace. Each instance serializes operations so an earlier write cannot finish after cleanup. Targeted clear attempts both keys and reports any failure. Cleanup is not atomic across keys or instances. Stop producers before clearing the vault.

- Android uses encrypted preferences backed by Android Keystore. Uninstall removes keys. Restored encrypted preferences cannot be decrypted. Keep the configured backup exclusion and verify both backup rule formats after native generation, especially with custom backup settings.
- iOS uses Keychain with WHEN_UNLOCKED_THIS_DEVICE_ONLY. Values can survive reinstall with the same bundle identifier. Never infer a valid session from installation state. Revalidate identity and session freshness before use. Device-only accessibility restricts migration to another device.
- Biometric prompts are disabled. If enabled later, biometric enrollment changes can invalidate protected items. Review platform prompt behavior and Face ID permission configuration in a development build. Expo Go has Face ID limitations. Biometrics cannot replace backend verification of mandatory authenticator MFA.

## Local data release gates

Default [Expo SQLite](https://docs.expo.dev/versions/latest/sdk/sqlite/) is unencrypted. The schema contains metadata only. Even identifiers, timestamps and draft categories may disclose activity. Use only synthetic inputs until the gates below are met.

1. Resolve an authenticated principal from a verified session. Scope files, keys, queries and workers to it. Block cross-account reads and writes, including after app restoration.
2. Choose reviewed encryption for database, journals, temporary files and attachments. SQLCipher needs native configuration and a new build outside Expo Go. Plan key rotation, failed unlock, device loss and disaster recovery before adoption. Exclude private files from backups.
3. Agree retention limits for abandoned drafts, acknowledgements, failures and conflicts. Minimize metadata and remove expired data including attachments and caches. SQLite row deletion alone cannot guarantee erasure.
4. On logout or revocation block access and stop workers first. Cancel or reconcile in-flight requests safely, revoke server sessions, close handles, remove account files and keys under the approved policy and clear memory. Fail closed on partial cleanup. Define how outstanding local work is disclosed and discarded before enabling it.

## Deferred native checklist

With synthetic fixtures verify locked-device failures, reinstall and backup restore, namespace cleanup, lost keys, OS invalidation, transaction rollback, interrupted writes, reopening after process death, account switching, file permissions and removal. Inspect logs for leaks. Test both platforms before enabling session persistence. The test driver in the Node suite is memory-only.
