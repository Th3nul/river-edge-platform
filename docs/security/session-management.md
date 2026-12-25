# Session management

## Status

Proposed session architecture.
Final timeout values require implementation review.

## Session lifecycle

An administrative session progresses through explicit states.

| State | Permitted behavior |
| --- | --- |
| Anonymous | Login and approved recovery |
| Password verified | Restricted authentication operations |
| Enrollment required | Approved factor enrollment |
| Challenge required | Approved MFA verification |
| Authenticated | Authorized workspace access |
| Expired | Reauthentication |
| Revoked | Access denied and cleanup |
| Suspended | Access denied and cleanup |

## Web sessions

Use a server-managed authentication architecture.

Where browser session cookies are used, apply appropriate:

- HttpOnly protection.
- Secure transport requirements.
- SameSite settings.
- Restricted cookie scope.
- Expiration policy.
- Session rotation.
- CSRF protection for state changes.
- Logout and revocation behavior.

Do not place privileged credentials in browser local storage.

Sensitive authenticated responses must not enter shared caches.

## Mobile sessions

Use the existing SecureStore adapter for approved credentials.

Do not store session credentials in plaintext SQLite,
AsyncStorage or ordinary application configuration.

Require explicit handling for unavailable secure storage.

Never silently downgrade credential protection.

Verify platform-specific persistence, backup and reinstall
behavior before production distribution.

## Session renewal

Use provider-supported refresh behavior.

Prevent concurrent refresh operations from creating
inconsistent session state.

Reject expired or invalid credentials.

Handle refresh failures through controlled reauthentication.

Avoid automatic retries of non-idempotent business operations.

## Revocation

Revocation must address both provider sessions and local
application account access.

Account suspension must prevent further protected operations
even when previously issued credentials have not yet expired.

Document the effective revocation window.

## Logout

Logout must:

1. Terminate the applicable authentication session.
2. Clear browser or mobile credentials.
3. Clear account-scoped application state.
4. Prevent access through stale navigation history.
5. Apply approved offline draft retention rules.
6. Record an appropriate security event.

Offline drafts must not become available to another account.

## Sensitive actions

Evaluate recent authentication requirements for:

- Changing credentials.
- Replacing authentication factors.
- Account recovery.
- Changing administrator permissions.
- High-impact financial operations.
- Exporting sensitive information.

## Timeout decisions pending

- Access token lifetime.
- Absolute session lifetime.
- Inactivity timeout.
- MFA challenge validity.
- Recent authentication threshold.
- Mobile offline access duration.

These values must be selected and tested before release.
