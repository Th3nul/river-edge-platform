# Authentication architecture

## Status

Proposed implementation architecture.

This document defines security requirements for the next
implementation phase. It does not establish that authentication
or authorization controls are operational.

## Scope

River Edge Bungalow uses a private administrative system
for three authorized administrators.

The public website remains independent of administrator
authentication.

Public customer registration, public booking accounts and
staff account management are outside the initial scope.

## Technology responsibilities

| Component | Responsibility |
| --- | --- |
| Supabase Auth | Identity verification and MFA |
| Spring Boot | Business authorization and access enforcement |
| PostgreSQL | Application account mapping and audit records |
| Next.js admin | Administrative web interface and session handling |
| Expo mobile | Private administrative mobile interface |
| SecureStore | Protected mobile credential persistence |
| Shared API client | Typed transport and normalized failures |

## Trust boundaries

The browser and mobile application are untrusted clients.

Every protected backend operation must independently verify
identity, administrator membership, account state and required
authentication assurance.

Client-side route protection improves navigation but cannot
grant business permissions.

The application database remains separate from the external
identity provider.

## Identity ownership

Supabase Auth owns passwords, password verification and
authenticator factor management.

The application must never store administrator passwords,
authenticator shared secrets or one-time verification codes
in application database tables.

The backend maps the validated identity subject to a local
administrator account.

Account mapping must use a stable provider identity identifier.

Email alone must not grant administrator access.

## Administrator access

The initial deployment supports three approved administrators.

Public self-registration must be disabled.

An authenticated identity without an approved application
account must be denied access.

Inactive, suspended and revoked application accounts must
be denied protected business access.

Administrator provisioning requires an explicitly authorized
administrative process.

## Web authentication flow

1. Administrator submits credentials through the login interface.
2. The authentication provider verifies identity.
3. The application determines enrollment and assurance state.
4. Unenrolled users enter a restricted MFA enrollment flow.
5. Enrolled users complete the required MFA challenge.
6. The server verifies the resulting authenticated session.
7. The backend verifies the administrator account mapping.
8. Protected workspace access becomes available.

## Mobile authentication flow

1. Authenticate using the approved identity provider.
2. Complete mandatory MFA.
3. Persist eligible credentials through protected platform storage.
4. Validate session and account state before business operations.
5. Clear protected credentials when the session is terminated.

Mobile transport redirect behavior must be verified before
attaching administrator credentials to network requests.

## Backend validation requirements

The backend must verify:

- Trusted token issuer.
- Intended audience.
- Valid cryptographic signature.
- Explicitly supported signing algorithms.
- Token expiry.
- Applicable not-before restrictions.
- Valid identity subject.
- Required MFA assurance.
- Approved local administrator mapping.
- Active application account status.

Use maintained framework security libraries.

Never implement custom token signing or verification algorithms.

Token decoding alone is insufficient for authentication.

## API access policy

| Endpoint group | Required access |
| --- | --- |
| Public API status | Explicit public access |
| Approved health endpoints | Restricted information exposure |
| Authentication bootstrap | Narrow authentication policy |
| MFA enrollment | Restricted enrollment flow |
| Administrative workspace | Approved administrator and MFA |
| Reservation operations | Approved administrator and MFA |
| Financial operations | Approved administrator and MFA |
| Document operations | Approved administrator and MFA |
| Security management | Additional verification where required |

All unclassified protected routes must default to denial.

## Error handling

Use HTTP 401 when valid authentication is missing or expired.

Use HTTP 403 when authenticated access is insufficient.

Preserve the existing problem response format and request
correlation identifiers.

Avoid exposing token contents, account existence, stack traces,
database details or identity-provider internals.

## Configuration boundaries

Privileged provider credentials must remain server-only.

Never bundle service-role credentials in web or mobile clients.

Only explicitly approved public configuration may be included
in client bundles.

Development, staging and production must use independent
security-sensitive configuration.

## Implementation prerequisites

- Confirm the selected Supabase environment.
- Review supported signing configuration.
- Establish secure administrator provisioning.
- Define session and recovery policies.
- Implement backend enforcement.
- Complete integration and negative testing.
- Verify production configuration before activation.
