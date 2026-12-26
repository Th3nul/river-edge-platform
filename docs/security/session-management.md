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

## Local development controls (Phase 2.3B-D)

These provisional values apply only to the loopback admin development server.
Production login remains disabled. The local process owns all session handles.
Restarting it clears the session map and rate limits.

- Five minutes idle and fifteen minutes absolute from MFA. Pending MFA lasts
  five minutes with at most five attempts. Activity cannot extend the hard cap.
- The dashboard polls every thirty seconds or sooner near expiry. A visible
  keyboard or pointer action is reported at the next poll. Background polling
  does not extend idle time. Late activity can miss the idle deadline.
- The activity signal is advisory. A caller with an authorized cookie can
  simulate activity. Server deadlines and Spring checks remain authoritative.
- Each access check requires Spring /me. Registry suspension applies at the
  next check. An open page can remain visible between checks, or longer
  when the browser is suspended. Guard every future business request.
- If the token ends before the hard cap, the server requests renewal in its
  last minute. Concurrent checks share one renewal per handle. A provider
  failure, changed subject or failed Spring check ends local access.
- Logout detaches the local handle before provider sign-out. Provider cleanup
  is best effort. Local logout does not invalidate a previously issued JWT.
  A copied bearer can remain valid through token expiry subject to Spring
  authorization. Do not claim global revocation or production readiness.
- Rolling minute limits count all requests, including successful logins.
  Eight password attempts per process, five per normalized email and five
  TOTP attempts per subject. Shared process limits can impact other admins.
  Distributed limits, durable audit, recovery and provider revocation
  verification remain release work.

### Verification to record after execution

Run admin typecheck, lint, unit tests, production build and browser suite.
Use a development identity for real login, warning, idle expiry, logout and
hard-cap tests. Never retain QR images, OTPs, cookies or credentials in logs.
Mocked provider tests cannot establish live renewal or global revocation.

## Timeout decisions pending

- Access token lifetime.
- Absolute session lifetime.
- Inactivity timeout.
- MFA challenge validity.
- Recent authentication threshold.
- Mobile offline access duration.

These values must be selected and tested before release.
