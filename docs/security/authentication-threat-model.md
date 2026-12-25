# Authentication threat model

## Status

Initial design assessment. Controls require implementation
and independent verification.

## Protected assets

- Administrator identities.
- Authentication sessions.
- Guest personal information.
- Reservation records.
- Payment and refund records.
- Financial summaries.
- Invoices and receipts.
- Uploaded documents.
- Security audit history.
- Application and infrastructure credentials.
- Database backups.

## Trust boundaries

- Public internet to application services.
- Browser to administrative web server.
- Administrative web server to application API.
- Mobile device to application API.
- Application API to identity provider.
- Application API to PostgreSQL.
- Application API to document storage.
- Local device storage to synchronized services.

## Initial risk register

| ID | Threat | Initial priority | Required controls |
| --- | --- | --- | --- |
| AUTH-01 | Password compromise | High | MFA and authentication monitoring |
| AUTH-02 | Unauthorized registration | High | Disable signup and enforce account mapping |
| AUTH-03 | Session theft | High | Protected storage and session lifecycle controls |
| AUTH-04 | Missing backend authorization | Critical | Server-enforced deny-by-default policies |
| AUTH-05 | MFA enforcement gaps | Critical | Verified assurance checks on protected APIs |
| AUTH-06 | Unauthorized account recovery | Critical | Controlled recovery and security auditing |
| AUTH-07 | Account enumeration | Medium | Generic authentication responses |
| AUTH-08 | Excessive authentication attempts | High | Rate controls and monitoring |
| AUTH-09 | Sensitive data in logs | High | Structured redaction and logging review |
| AUTH-10 | Disabled account retaining access | High | Active account checks and revocation |
| AUTH-11 | Lost mobile device | High | Protected storage and remote session termination |
| AUTH-12 | Cross-account offline data exposure | High | Account isolation and cleanup |
| AUTH-13 | Browser script injection | High | Safe rendering and browser security policies |
| AUTH-14 | Cross-site request forgery | High | Appropriate origin and CSRF protections |
| AUTH-15 | Unauthorized document access | High | Backend ownership and access checks |
| AUTH-16 | Secret exposure | Critical | Server-only secrets and repository exclusions |
| AUTH-17 | Insecure transport | Critical | HTTPS and trusted destination enforcement |
| AUTH-18 | Identity-provider outage | High | Fail-closed behavior and recovery procedures |
| AUTH-19 | Audit record tampering | High | Restricted append-oriented audit access |
| AUTH-20 | Dependency vulnerabilities | High | Dependency review and compatible remediation |

## Security principles

- Least privilege.
- Explicit authorization.
- Defense in depth.
- Default denial.
- Data minimization.
- Secure configuration.
- Separation of responsibilities.
- Auditable administrative actions.
- Fail-closed authentication decisions.

## Risk treatment

Critical findings must be resolved before operational release.

High-priority findings require documented remediation or
explicitly reviewed compensating controls.

Risk acceptance requires a recorded rationale, responsible
owner and review date.

## Existing unresolved findings

The existing mobile dependency security review remains
applicable.

The most recent reported audit identified two high and
eleven moderate findings.

These historical counts must be rechecked before release.

Native storage and physical-device verification remain pending.

## Review triggers

Review this model when introducing:

- Authentication provider changes.
- New administrative roles.
- Payment processing changes.
- External document storage.
- OCR processing.
- Offline synchronization.
- New external integrations.
- Production infrastructure changes.
- Security incidents.
