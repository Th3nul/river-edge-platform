# Architecture decision - Identity and access management

## Status

Selected architecture. Implementation pending.

## Context

River Edge Bungalow requires secure administrative access
across a web dashboard and private mobile application.

Three administrators manage reservations, guest information
and operational financial records.

The public website has no customer authentication requirement.

## Decision

Use Supabase Auth as the external identity provider.

Require authenticator-based MFA for all administrators.

Retain Spring Boot as the authoritative business authorization
boundary.

Retain the existing application PostgreSQL database for
administrator mapping and operational records.

Use stable identity-provider identifiers for account mapping.

Use server-managed web session handling and protected
mobile credential storage.

## Consequences

- Authentication provider availability becomes an operational dependency.
- Application authorization remains independently enforceable.
- Identity and business data remain logically separated.
- Administrative provisioning requires explicit controls.
- Mandatory MFA introduces enrollment and recovery requirements.
- Provider-specific configuration requires integration testing.
- Native application security requires device-level verification.

## Alternatives considered

### Custom password and MFA implementation

Rejected because of additional credential-handling,
maintenance and security responsibilities.

### Password-only authentication

Rejected because administrator MFA is mandatory.

### Client-only authorization

Rejected because protected business operations require
independent backend enforcement.

### Public customer account system

Outside the approved initial project scope.

## Related documents

- ../architecture/authentication-architecture.md
- ../security/authentication-threat-model.md
- ../security/mfa-policy.md
- ../security/session-management.md
- ../testing/authentication-security-tests.md
