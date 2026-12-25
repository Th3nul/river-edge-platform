# Administrative API verification

GET /api/v1/admin/me is a read-only access probe. Only a valid hosted Supabase
ES256 bearer token for the configured issuer, authenticated audience and role,
non-anonymous UUID subject, aal2 and a totp AMR entry can reach the registry.
The registry checks the issuer and subject on each request. A committed
suspension affects the next check. In-flight work is outside that guarantee.
Absent configuration rejects bearer tokens. Set RIVER_AUTH_ISSUER separately
for each environment to the exact HTTPS project origin followed by /auth/v1.
Do not use a development issuer in production. The local batch sets this
only for its verification process. No API secret or private signing key is needed.

Only GET status, HEAD status and the three GET health paths are public.
Unclassified routes are denied. Missing or invalid credentials on the probe
return 401. Insufficient assurance or a denied registry lookup returns 403.
The API accepts bearer headers only. Reassess CSRF before accepting cookies.
The web session layer must implement its own CSRF controls.

Flyway V2 creates three numbered slots, initially empty. The runtime role
cannot provision or change accounts. Do not manually seed real identities.
Audited provisioning, lifecycle operations, factor enrollment, recovery,
session termination and revocation windows remain pending. Provider logout
alone may leave an issued token valid until expiry. Verify real project signups,
signing keys, token claims, refresh behavior and MFA before production use.

Run scripts/backend-local.ps1 verify and scripts/dev.ps1 verify-api locally.
The test-only MVC fixture has a separate narrow security chain. Synthetic
signed tokens use an in-memory public key response and a mocked registry.
Database tests check runtime privileges and registry behavior separately.
The migrator test needs a vacant slot in an isolated local database and always
rolls back its synthetic row. Do not run it against a live deployment.
These checks cover only part of the planned authentication suite.
